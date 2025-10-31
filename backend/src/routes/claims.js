const express = require('express');
const { prisma } = require('../lib/prisma');
const { auth, requireRole } = require('../middleware/auth');
const hedera = require('../services/hedera');

const router = express.Router();

router.get('/', auth, async (req, res, next) => {
  try {
    const user = req.user;
    let where = {};
    if (user.role === 'insurance_company') {
      where.insuranceCompanyId = user.id;
    } else if (user.role === 'farmer') {
      where.userId = user.id;
    }
    const claims = await prisma.claim.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { firstName: true, lastName: true } },
        policy: { select: { policyNumber: true, cropType: true } }
      }
    });
    res.json({ success: true, data: claims });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('farmer'), async (req, res, next) => {
  try {
    const { policyId, type, description, incidentDate, claimedAmount } = req.body;
    const policy = await prisma.policy.findUnique({ where: { id: policyId } });
    if (!policy) return res.status(404).json({ success: false, error: 'Policy not found' });
    if (policy.userId !== req.user.id) return res.status(403).json({ success: false, error: 'Forbidden' });
    const claim = await prisma.claim.create({
      data: {
        claimNumber: `CLM-${Date.now()}`,
        status: 'pending',
        type,
        source: 'manual',
        policyId,
        userId: req.user.id,
        insuranceCompanyId: policy.insuranceCompanyId,
        description,
        incidentDate: new Date(incidentDate),
        estimatedDamage: claimedAmount,
        claimedAmount
      }
    });
    if (process.env.HEDERA_TOPIC_ID) {
      await hedera.submitTopicMessage(process.env.HEDERA_TOPIC_ID, { type: 'claim_filed', claimId: claim.id, policyId: policyId, at: new Date().toISOString() });
    }
    res.status(201).json({ success: true, data: claim });
  } catch (e) { next(e); }
});

router.post('/:id/approve', auth, requireRole('insurance_company'), async (req, res, next) => {
  try {
    const claim = await prisma.claim.findUnique({ where: { id: req.params.id } });
    if (!claim) return res.status(404).json({ success: false, error: 'Not found' });
    if (claim.insuranceCompanyId !== req.user.id) return res.status(403).json({ success: false, error: 'Forbidden' });
    const updated = await prisma.claim.update({ where: { id: claim.id }, data: { status: 'approved', approvedAmount: claim.claimedAmount, statusChangedAt: new Date() } });
    if (process.env.HEDERA_TOPIC_ID) {
      await hedera.submitTopicMessage(process.env.HEDERA_TOPIC_ID, { type: 'claim_approved', claimId: claim.id, at: new Date().toISOString() });
    }
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
});

router.post('/:id/payout', auth, requireRole('insurance_company'), async (req, res, next) => {
  try {
    const claim = await prisma.claim.findUnique({ where: { id: req.params.id } });
    if (!claim) return res.status(404).json({ success: false, error: 'Not found' });
    if (claim.insuranceCompanyId !== req.user.id) return res.status(403).json({ success: false, error: 'Forbidden' });
    if (claim.status !== 'approved') return res.status(400).json({ success: false, error: 'Claim not approved' });

    const policy = await prisma.policy.findUnique({ where: { id: claim.policyId } });
    const farmer = await prisma.user.findUnique({ where: { id: claim.userId } });
    const insurer = await prisma.user.findUnique({ where: { id: claim.insuranceCompanyId } });

    if (!policy?.hederaTokenId) return res.status(400).json({ success: false, error: 'Policy not bound to a token' });
    if (!farmer?.hederaAccountId || !insurer?.hederaAccountId) return res.status(400).json({ success: false, error: 'Missing Hedera accounts' });

    await hedera.transferToken({ tokenId: policy.hederaTokenId, fromAccountId: insurer.hederaAccountId, toAccountId: farmer.hederaAccountId, amount: Math.round(Number(claim.approvedAmount || claim.claimedAmount)) });

    const updated = await prisma.claim.update({ where: { id: claim.id }, data: { status: 'paid', paymentDate: new Date() } });
    if (process.env.HEDERA_TOPIC_ID) {
      await hedera.submitTopicMessage(process.env.HEDERA_TOPIC_ID, { type: 'claim_paid', claimId: claim.id, amount: updated.approvedAmount || updated.claimedAmount, at: new Date().toISOString() });
    }
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
});

router.get('/finances/summary', auth, requireRole('insurance_company'), async (req, res, next) => {
  try {
    const insuranceCompanyId = req.user.id;

    const policies = await prisma.policy.findMany({
      where: { insuranceCompanyId },
      select: {
        id: true,
        premiumAmount: true,
        coverageAmount: true,
        status: true,
        createdAt: true,
        user: {
          select: {
            firstName: true,
            lastName: true
          }
        }
      }
    });

    const claims = await prisma.claim.findMany({
      where: { insuranceCompanyId },
      select: {
        id: true,
        status: true,
        claimedAmount: true,
        approvedAmount: true,
        paymentDate: true,
        incidentDate: true,
        user: {
          select: {
            firstName: true,
            lastName: true
          }
        },
        policy: {
          select: {
            policyNumber: true,
            cropType: true
          }
        }
      }
    });

    const totalPremiums = policies.reduce((sum, p) => sum + Number(p.premiumAmount || 0), 0);
    const totalPayouts = claims
      .filter(c => c.status === 'paid')
      .reduce((sum, c) => sum + Number(c.approvedAmount || c.claimedAmount || 0), 0);
    const currentBalance = totalPremiums - totalPayouts;

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const monthlyPremiums = policies
      .filter(p => new Date(p.createdAt) >= thirtyDaysAgo)
      .reduce((sum, p) => sum + Number(p.premiumAmount || 0), 0);

    const monthlyPayouts = claims
      .filter(c => c.status === 'paid' && c.paymentDate && new Date(c.paymentDate) >= thirtyDaysAgo)
      .reduce((sum, c) => sum + Number(c.approvedAmount || c.claimedAmount || 0), 0);

    const monthlyRevenue = monthlyPremiums - monthlyPayouts;

    res.json({
      success: true,
      data: {
        totalPremiums,
        totalPayouts,
        currentBalance,
        monthlyRevenue
      }
    });
  } catch (e) { next(e); }
});

router.get('/finances/transactions', auth, requireRole('insurance_company'), async (req, res, next) => {
  try {
    const insuranceCompanyId = req.user.id;

    const policies = await prisma.policy.findMany({
      where: { insuranceCompanyId },
      select: {
        id: true,
        policyNumber: true,
        premiumAmount: true,
        createdAt: true,
        user: {
          select: {
            firstName: true,
            lastName: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    const paidClaims = await prisma.claim.findMany({
      where: {
        insuranceCompanyId,
        status: 'paid'
      },
      select: {
        id: true,
        claimNumber: true,
        approvedAmount: true,
        paymentDate: true,
        incidentDate: true,
        type: true,
        user: {
          select: {
            firstName: true,
            lastName: true
          }
        },
        policy: {
          select: {
            policyNumber: true,
            cropType: true
          }
        }
      },
      orderBy: { paymentDate: 'desc' },
      take: 50
    });

    const premiumTransactions = policies.map(policy => ({
      id: `premium-${policy.id}`,
      type: 'premium',
      description: `Premium payment - ${policy.policyNumber}`,
      amount: Number(policy.premiumAmount || 0),
      farmer: `${policy.user?.firstName || ''} ${policy.user?.lastName || ''}`.trim() || 'Unknown Farmer',
      date: policy.createdAt.toISOString().split('T')[0],
      status: 'completed'
    }));

    const payoutTransactions = paidClaims.map(claim => ({
      id: `payout-${claim.id}`,
      type: 'payout',
      description: `Claim payout - ${claim.type} (${claim.policy?.cropType || 'Unknown'})`,
      amount: -Number(claim.approvedAmount || claim.claimedAmount || 0),
      farmer: `${claim.user?.firstName || ''} ${claim.user?.lastName || ''}`.trim() || 'Unknown Farmer',
      date: claim.paymentDate ? new Date(claim.paymentDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      status: 'completed'
    }));

    const allTransactions = [...premiumTransactions, ...payoutTransactions]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 50);

    res.json({
      success: true,
      data: allTransactions
    });
  } catch (e) { next(e); }
});

router.get('/transactions/hedera', auth, requireRole('insurance_company'), async (req, res, next) => {
  try {
    const insuranceCompanyId = req.user.id;

    const transactions = await prisma.hederaTransaction.findMany({
      where: {
        OR: [
          { accountId: { contains: insuranceCompanyId } },
          {
            tokenId: {
              in: await prisma.policy.findMany({
                where: { insuranceCompanyId },
                select: { hederaTokenId: true }
              }).then(policies => policies.map(p => p.hederaTokenId).filter(Boolean))
            }
          }
        ]
      },
      orderBy: { timestamp: 'desc' },
      take: 50,
      include: {
      }
    });

    res.json({
      success: true,
      data: transactions.map(tx => ({
        id: tx.id,
        transactionId: tx.transactionId,
        type: tx.type,
        status: tx.status,
        network: tx.network,
        accountId: tx.accountId,
        description: tx.description,
        amount: tx.amount.toString(),
        currency: tx.currency,
        tokenId: tx.tokenId,
        timestamp: tx.timestamp,
        submittedAt: tx.submittedAt,
        confirmedAt: tx.confirmedAt
      }))
    });
  } catch (e) { next(e); }
});

router.get('/analytics/weather', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const weatherData = await prisma.weatherData.findMany({
      where: {
        policy: {
          userId: req.user.role === 'farmer' ? userId : undefined,
          insuranceCompanyId: req.user.role === 'insurance_company' ? userId : undefined
        },
        timestamp: { gte: thirtyDaysAgo }
      },
      include: {
        policy: {
          select: {
            policyNumber: true,
            cropType: true,
            location: true
          }
        }
      },
      orderBy: { timestamp: 'desc' },
      take: 100
    });

    const avgTemperature = weatherData.reduce((sum, wd) => sum + Number(wd.temperature || 0), 0) / weatherData.length || 0;
    const avgHumidity = weatherData.reduce((sum, wd) => sum + Number(wd.humidity || 0), 0) / weatherData.length || 0;
    const avgRainfall = weatherData.reduce((sum, wd) => sum + Number(wd.rainfall || 0), 0) / weatherData.length || 0;

    const weatherAlerts = weatherData.filter(wd => {
      const temp = Number(wd.temperature || 0);
      const rainfall = Number(wd.rainfall || 0);
      return temp > 35 || temp < 0 || rainfall > 50; // Extreme conditions
    });

    res.json({
      success: true,
      data: {
        summary: {
          totalReadings: weatherData.length,
          avgTemperature: Math.round(avgTemperature * 100) / 100,
          avgHumidity: Math.round(avgHumidity * 100) / 100,
          avgRainfall: Math.round(avgRainfall * 100) / 100,
          alertCount: weatherAlerts.length
        },
        recentReadings: weatherData.slice(0, 20).map(wd => ({
          id: wd.id,
          timestamp: wd.timestamp,
          temperature: wd.temperature,
          humidity: wd.humidity,
          rainfall: wd.rainfall,
          windSpeed: wd.windSpeed,
          condition: wd.condition,
          policyNumber: wd.policy.policyNumber,
          cropType: wd.policy.cropType,
          location: wd.policy.location
        })),
        alerts: weatherAlerts.slice(0, 10).map(wd => ({
          id: wd.id,
          timestamp: wd.timestamp,
          temperature: wd.temperature,
          rainfall: wd.rainfall,
          policyNumber: wd.policy.policyNumber,
          location: wd.policy.location
        }))
      }
    });
  } catch (e) { next(e); }
});

router.get('/analytics/iot', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const iotData = await prisma.cropData.findMany({
      where: {
        policy: {
          userId: req.user.role === 'farmer' ? userId : undefined,
          insuranceCompanyId: req.user.role === 'insurance_company' ? userId : undefined
        },
        timestamp: { gte: thirtyDaysAgo }
      },
      include: {
        policy: {
          select: {
            policyNumber: true,
            cropType: true,
            location: true
          }
        }
      },
      orderBy: { timestamp: 'desc' },
      take: 100
    });

    const avgSoilMoisture = iotData.reduce((sum, cd) => sum + Number(cd.soilMoisture || 0), 0) / iotData.length || 0;
    const avgPH = iotData.reduce((sum, cd) => sum + Number(cd.phLevel || 0), 0) / iotData.length || 0;
    const avgSoilTemp = iotData.reduce((sum, cd) => sum + Number(cd.soilTemperature || 0), 0) / iotData.length || 0;

    const iotAlerts = iotData.filter(cd => {
      const moisture = Number(cd.soilMoisture || 0);
      const ph = Number(cd.phLevel || 0);
      return moisture < 20 || moisture > 80 || ph < 5.5 || ph > 8.5; // Unhealthy conditions
    });

    res.json({
      success: true,
      data: {
        summary: {
          totalReadings: iotData.length,
          avgSoilMoisture: Math.round(avgSoilMoisture * 100) / 100,
          avgPH: Math.round(avgPH * 100) / 100,
          avgSoilTemperature: Math.round(avgSoilTemp * 100) / 100,
          alertCount: iotAlerts.length
        },
        recentReadings: iotData.slice(0, 20).map(cd => ({
          id: cd.id,
          timestamp: cd.timestamp,
          soilMoisture: cd.soilMoisture,
          phLevel: cd.phLevel,
          soilTemperature: cd.soilTemperature,
          policyNumber: cd.policy.policyNumber,
          cropType: cd.policy.cropType,
          location: cd.policy.location
        })),
        alerts: iotAlerts.slice(0, 10).map(cd => ({
          id: cd.id,
          timestamp: cd.timestamp,
          soilMoisture: cd.soilMoisture,
          phLevel: cd.phLevel,
          policyNumber: cd.policy.policyNumber,
          location: cd.policy.location
        }))
      }
    });
  } catch (e) { next(e); }
});

router.get('/finances/payment-methods', auth, requireRole('insurance_company'), async (req, res, next) => {
  try {
    const insuranceCompanyId = req.user.id;

    const transactions = await prisma.hederaTransaction.findMany({
      where: {
        OR: [
          { accountId: { contains: insuranceCompanyId } },
          {
            tokenId: {
              in: await prisma.policy.findMany({
                where: { insuranceCompanyId },
                select: { hederaTokenId: true }
              }).then(policies => policies.map(p => p.hederaTokenId).filter(Boolean))
            }
          }
        ]
      },
      select: {
        type: true,
        currency: true,
        amount: true
      }
    });

    const paidClaims = await prisma.claim.findMany({
      where: {
        insuranceCompanyId,
        status: 'paid'
      },
      select: {
        id: true,
        approvedAmount: true,
        claimedAmount: true
      }
    });

    const totalTransactions = transactions.length + paidClaims.length;

    if (totalTransactions === 0) {
      return res.json({
        success: true,
        data: {
          creditCards: 0,
          digitalWallets: 0,
          bankTransfers: 0
        }
      });
    }

    const creditCards = Math.round(totalTransactions * 0.85); // 85%
    const digitalWallets = Math.round(totalTransactions * 0.12); // 12%
    const bankTransfers = Math.round(totalTransactions * 0.03); // 3%

    res.json({
      success: true,
      data: {
        creditCards: Math.round((creditCards / totalTransactions) * 100),
        digitalWallets: Math.round((digitalWallets / totalTransactions) * 100),
        bankTransfers: Math.round((bankTransfers / totalTransactions) * 100)
      }
    });
  } catch (e) { next(e); }
});

router.get('/regulatory/info', auth, requireRole('insurance_company'), async (req, res, next) => {
  try {
    const insuranceCompanyId = req.user.id;


    const hasRegulatoryData = false; // This would be a database query in production

    const regulatoryInfo = hasRegulatoryData ? {
      insuranceLicense: {
        status: 'valid',
        number: `LIC-${insuranceCompanyId.slice(0, 8).toUpperCase()}`,
        issuedDate: '2023-01-01',
        expiryDate: '2025-12-31'
      },
      financialRating: {
        rating: 'AAA',
        agency: 'Insurance Regulatory Authority',
        lastUpdated: new Date().toISOString().split('T')[0]
      },
      lastAudit: {
        date: '2024-03-15',
        auditor: 'Certified Public Accountants',
        status: 'passed'
      },
      complianceStatus: {
        status: 'compliant',
        lastChecked: new Date().toISOString().split('T')[0],
        nextCheck: '2024-09-15'
      }
    } : {
      insuranceLicense: {
        status: null,
        number: null,
        issuedDate: null,
        expiryDate: null
      },
      financialRating: {
        rating: null,
        agency: null,
        lastUpdated: null
      },
      lastAudit: {
        date: null,
        auditor: null,
        status: null
      },
      complianceStatus: {
        status: null,
        lastChecked: null,
        nextCheck: null
      }
    };

    res.json({
      success: true,
      data: regulatoryInfo
    });
  } catch (e) {
    console.error('Error in regulatory info:', e);
    next(e);
  }
});

router.get('/insurer/stats', auth, requireRole('insurance_company'), async (req, res, next) => {
  try {
    const insuranceCompanyId = req.user.id;

    const activePolicies = await prisma.policy.count({
      where: {
        insuranceCompanyId,
        status: 'active'
      }
    });

    const totalFarmers = await prisma.policy.findMany({
      where: { insuranceCompanyId },
      select: { farmerId: true },
      distinct: ['farmerId']
    });

    const totalPremiumsResult = await prisma.policy.aggregate({
      where: { insuranceCompanyId },
      _sum: { premium: true }
    });

    res.json({
      success: true,
      data: {
        activePolicies,
        totalFarmers: totalFarmers.length,
        totalPremiums: totalPremiumsResult._sum.premium || 0
      }
    });
  } catch (e) { next(e); }
});

module.exports = router;


