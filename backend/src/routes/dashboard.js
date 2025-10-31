const express = require('express');
const { prisma } = require('../lib/prisma');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.get('/farmer', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const [activePolicies, paidClaims, approvedClaims, pendingClaims] = await Promise.all([
      prisma.policy.count({ where: { userId, status: 'active' } }),
      prisma.claim.findMany({ where: { userId, status: 'paid' }, select: { approvedAmount: true, claimedAmount: true } }),
      prisma.claim.count({ where: { userId, status: 'approved' } }),
      prisma.claim.count({ where: { userId, status: 'pending' } })
    ]);

    const totalPayouts = paidClaims.reduce((sum, c) => sum + Number(c.approvedAmount ?? c.claimedAmount ?? 0), 0);
    const riskScore = (approvedClaims + pendingClaims) > 3 ? 'high' : (approvedClaims + pendingClaims) > 1 ? 'medium' : 'low';

    res.json({ success: true, data: { activePolicies, totalPayouts, cropRisk: riskScore } });
  } catch (e) { next(e); }
});

router.get('/insurer', auth, async (req, res, next) => {
  try {
    const insuranceCompanyId = req.user.id;
    const [activePolicies, paidClaims, pendingClaims] = await Promise.all([
      prisma.policy.count({ where: { insuranceCompanyId, status: 'active' } }),
      prisma.claim.findMany({ where: { insuranceCompanyId, status: 'paid' }, select: { approvedAmount: true, claimedAmount: true } }),
      prisma.claim.count({ where: { insuranceCompanyId, status: 'pending' } })
    ]);

    const totalPayouts = paidClaims.reduce((sum, c) => sum + Number(c.approvedAmount ?? c.claimedAmount ?? 0), 0);
    const averageRisk = pendingClaims > 5 ? 'high' : pendingClaims > 2 ? 'medium' : 'low';

    res.json({ success: true, data: { activePolicies, totalPayouts, pendingClaims, averageRisk } });
  } catch (e) { next(e); }
});

module.exports = router;




router.get('/financial-transactions', auth, async (req, res, next) => {
  try {
    const user = req.user;
    if (!user || user.role !== 'insurance_company') {
      return res.status(403).json({ success: false, error: 'Insurer only' });
    }

    const purchases = await prisma.policyPurchase.findMany({
      where: {
        policy: { insuranceCompanyId: user.id },
      },
      include: {
        policy: {
          select: { policyName: true, policyNumber: true, premiumAmount: true }
        },
        user: {
          select: { firstName: true, lastName: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const claims = await prisma.claim.findMany({
      where: { insuranceCompanyId: user.id, status: 'paid' },
      select: { id: true, approvedAmount: true, claimedAmount: true, createdAt: true, userId: true },
      orderBy: { createdAt: 'desc' }
    });

    const purchaseTx = purchases.map(p => {
      const farmerName = [p.user?.firstName, p.user?.lastName].filter(Boolean).join(' ') || 'Farmer';
      const desc = `Premium for ${p.policy?.policyName || p.policy?.policyNumber || 'Policy'}`;
      const amount = Number(p.policy?.premiumAmount || 0);
      return {
        id: `purchase-${p.id}`,
        type: 'premium',
        description: desc,
        farmer: farmerName,
        amount,
        date: p.createdAt ? new Date(p.createdAt).toISOString().slice(0, 10) : null,
        status: 'completed'
      };
    });

    const userIds = Array.from(new Set(claims.map(c => c.userId).filter(Boolean)));
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, firstName: true, lastName: true }
    });
    const idToUser = new Map(users.map(u => [u.id, u]));

    const claimTx = claims.map(c => {
      const u = c.userId ? idToUser.get(c.userId) : null;
      const farmerName = u ? [u.firstName, u.lastName].filter(Boolean).join(' ') : 'Farmer';
      const amt = Number(c.approvedAmount ?? c.claimedAmount ?? 0);
      return {
        id: `claim-${c.id}`,
        type: 'payout',
        description: 'Claim Payout',
        farmer: farmerName,
        amount: -Math.abs(amt),
        date: c.createdAt ? new Date(c.createdAt).toISOString().slice(0, 10) : null,
        status: 'completed'
      };
    });

    const all = [...purchaseTx, ...claimTx]
      .filter(t => t.date)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 100);

    res.json({ success: true, data: all });
  } catch (e) { next(e); }
});

router.get('/financial-summary', auth, async (req, res, next) => {
  try {
    const user = req.user;
    if (!user || user.role !== 'insurance_company') {
      return res.status(403).json({ success: false, error: 'Insurer only' });
    }

    const [purchases, paidClaims] = await Promise.all([
      prisma.policyPurchase.findMany({
        where: { policy: { insuranceCompanyId: user.id }, paymentVerified: true },
        select: { premiumAmount: true, createdAt: true }
      }),
      prisma.claim.findMany({
        where: { insuranceCompanyId: user.id, status: 'paid' },
        select: { approvedAmount: true, claimedAmount: true, createdAt: true }
      })
    ]);

    const totalPremiums = purchases.reduce((sum, p) => sum + Number(p.premiumAmount || 0), 0);
    const totalPayouts = paidClaims.reduce((sum, c) => sum + Number(c.approvedAmount ?? c.claimedAmount ?? 0), 0);

    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const sumByMonth = (arr, getAmount, getDate) => arr.reduce((sum, item) => {
      const d = getDate(item);
      if (!d) return sum;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return sum + (key === ym ? getAmount(item) : 0);
    }, 0);
    const monthPremiums = sumByMonth(purchases, p => Number(p.premiumAmount || 0), p => p.createdAt ? new Date(p.createdAt) : null);
    const monthPayouts = sumByMonth(paidClaims, c => Number(c.approvedAmount ?? c.claimedAmount ?? 0), c => c.createdAt ? new Date(c.createdAt) : null);
    const monthlyRevenue = monthPremiums - monthPayouts;

    const currentBalance = totalPremiums - totalPayouts;

    res.json({ success: true, data: { totalPremiums, totalPayouts, currentBalance, monthlyRevenue } });
  } catch (e) { next(e); }
});

router.get('/notifications', auth, async (req, res, next) => {
  try {
    const user = req.user;
    if (!user || user.role !== 'insurance_company') {
      return res.status(403).json({ success: false, error: 'Insurer only' });
    }

    const policies = await prisma.policy.findMany({
      where: { insuranceCompanyId: user.id },
      select: { id: true, policyName: true, policyNumber: true, createdAt: true }
    });

    const purchases = await prisma.policyPurchase.findMany({
      where: { policy: { insuranceCompanyId: user.id } },
      include: {
        policy: { select: { policyName: true, policyNumber: true } },
        farmer: { select: { firstName: true, lastName: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    const claims = await prisma.claim.findMany({
      where: { insuranceCompanyId: user.id },
      select: { id: true, status: true, createdAt: true, userId: true },
      orderBy: { createdAt: 'desc' }
    });
    const userIds = Array.from(new Set(claims.map(c => c.userId).filter(Boolean)));
    const users = await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, firstName: true, lastName: true } });
    const idToUser = new Map(users.map(u => [u.id, u]));

    const items = [];

    for (const p of policies) {
      items.push({
        id: `policy-${p.id}`,
        type: 'policy_created',
        title: `Policy created: ${p.policyName || p.policyNumber || 'Policy'}`,
        date: p.createdAt
      });
    }

    for (const pp of purchases) {
      const name = [pp.farmer?.firstName, pp.farmer?.lastName].filter(Boolean).join(' ') || 'Farmer';
      items.push({
        id: `purchase-${pp.id}`,
        type: 'policy_purchased',
        title: `${name} purchased ${pp.policy?.policyName || pp.policy?.policyNumber || 'Policy'}`,
        date: pp.createdAt
      });
    }

    const soldPolicies = await prisma.policy.findMany({
      where: { insuranceCompanyId: user.id, soldQuantity: { gt: 0 } },
      select: { id: true, policyName: true, policyNumber: true, soldQuantity: true, updatedAt: true }
    });
    for (const sp of soldPolicies) {
      items.push({
        id: `policy-sold-${sp.id}`,
        type: 'policy_purchased_generic',
        title: `Policy purchased x${sp.soldQuantity} — ${sp.policyName || sp.policyNumber || 'Policy'}`,
        date: sp.updatedAt
      });
    }

    for (const c of claims) {
      const u = c.userId ? idToUser.get(c.userId) : null;
      const name = u ? [u.firstName, u.lastName].filter(Boolean).join(' ') : 'Farmer';
      const label = c.status === 'paid' ? 'Claim paid to' : c.status === 'approved' ? 'Claim approved for' : c.status === 'pending' ? 'Claim submitted by' : 'Claim updated for';
      items.push({ id: `claim-${c.id}`, type: `claim_${c.status}`, title: `${label} ${name}`, date: c.createdAt });
    }

    const feed = items
      .filter(i => !!i.date)
      .sort((a, b) => (new Date(b.date)) - (new Date(a.date)))
      .slice(0, 20)
      .map(i => ({ ...i, date: new Date(i.date).toISOString() }));

    res.json({ success: true, data: feed });
  } catch (e) { next(e); }
});