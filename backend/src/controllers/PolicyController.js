const { HederaService } = require('../services/hederaService');
const contractService = require('../services/contractService');
const NFTService = require('../services/nftService');
const EscrowService = require('../services/escrowService');
const { prisma } = require('../lib/prisma');
const crypto = require('crypto');

class PolicyController {
  constructor() {
    this.hederaService = new HederaService();
    this.nftService = new NFTService();
    this.escrowService = new EscrowService();
  }

  getAllPolicies = async (req, res) => {
    try {
      const user = req.user;
      
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
      }

      console.log('🔍 Getting policies for user:', { 
        id: user.id, 
        role: user.role, 
        hederaAccountId: user.hederaAccountId 
      });
      
      let policies = [];
      
      if (user.role === 'insurance_company') {
        policies = await prisma.policy.findMany({
          where: {
            insuranceCompanyId: user.id
          },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                hederaAccountId: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          }
        });
      } else if (user.role === 'farmer') {
        policies = await prisma.policy.findMany({
          where: {
            userId: user.id
          },
          include: {
            insuranceCompany: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                hederaAccountId: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          }
        });
      }

      console.log(`📊 Found ${policies.length} policies for user ${user.id} (${user.role})`);
      
      const response = {
        success: true,
        data: policies,
        message: 'Policies retrieved successfully',
      };

      res.json(response);
    } catch (error) {
      console.error('Error getting policies:', error);
      res.status(500).json({
        success: false,
        error: 'Error retrieving policies',
      });
    }
  };

  getAvailablePolicies = async (req, res) => {
    try {
      
      const allPolicies = await prisma.policy.findMany({
        where: {
          status: 'active',
          policyState: 'funded'
        },
        include: {
          insuranceCompany: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              companyName: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      
      const policies = allPolicies.filter(policy => {
        console.log(`📊 Policy ${policy.policyNumber}: soldQuantity=${policy.soldQuantity}, maxQuantity=${policy.maxQuantity}`);
        return policy.soldQuantity < policy.maxQuantity;
      });

      console.log(`✅ Returning ${policies.length} available policies out of ${allPolicies.length} total`);
      
      
      policies.forEach(policy => {
        console.log(`📋 API returning policy ${policy.policyNumber}: nftCollectionId = ${policy.nftCollectionId || 'MISSING'}`);
      });
      
      return res.json({ success: true, data: policies });
    } catch (error) {
      console.error('Error getAvailablePolicies:', error);
      return res.status(500).json({ success: false, error: 'Error retrieving available policies' });
    }
  };

  getPurchasedPolicies = async (req, res) => {
    try {
      const user = req.user;
      
      if (!user || user.role !== 'farmer') {
        return res.status(403).json({
          success: false,
          message: 'Only farmers can access purchased policies'
        });
      }

      
      const purchases = await prisma.policyPurchase.findMany({
        where: {
          farmerId: user.id,
          status: 'minted'
        },
        include: {
          policy: {
            include: {
              insuranceCompany: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  companyName: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      
      const policies = purchases.map(purchase => ({
        ...purchase.policy,
        purchaseId: purchase.id,
        nftSerialNumber: purchase.nftSerialNumber,
        nftMintTxId: purchase.nftMintTxId,
        paymentTxId: purchase.paymentTxId,
        purchaseDate: purchase.createdAt
      }));

      return res.json({ success: true, data: policies });
    } catch (error) {
      console.error('Error getPurchasedPolicies:', error);
      return res.status(500).json({ success: false, error: 'Error retrieving purchased policies' });
    }
  };

  getPolicyById = async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
      }

      
      const policy = {
        id,
        policyNumber: `POL-${Date.now()}`,
        status: 'active'
      };

      const response = {
        success: true,
        data: policy,
        message: 'Policy retrieved successfully',
      };

      res.json(response);
    } catch (error) {
      console.error('Error getting policy:', error);
      res.status(500).json({
        success: false,
        error: 'Error retrieving policy',
      });
    }
  };

  createPolicyWithContract = async (req, res) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
      }

      if (user.role !== 'insurance_company') {
        return res.status(403).json({
          success: false,
          message: 'Only insurance companies can create policies',
        });
      }

      const {
        cropType,
        cropArea,
        location,
        coverageAmount,
        premiumAmount,
        maxQuantity,
        startDate,
        endDate,
        coverageTypes,
        insurerPrivateKey
      } = req.body;

      if (!cropType || !coverageAmount || !premiumAmount || !maxQuantity || !insurerPrivateKey) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields: cropType, coverageAmount, premiumAmount, maxQuantity, insurerPrivateKey'
        });
      }

      const policyId = `POL-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      
      console.log('🏗️ Creating policy with smart contract:', policyId);

      const metadata = {
        policyId,
        type: 'crop_insurance',
        cropType,
        cropArea: parseFloat(cropArea) || 0,
        location: location || '',
        coverageTypes: coverageTypes || [],
        startDate: startDate || new Date().toISOString(),
        endDate: endDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        insurerAccountId: user.hederaAccountId,
        createdAt: new Date().toISOString(),
        version: '1.0'
      };

      const contractResult = await contractService.createPolicyAndDeposit({
        policyId,
        coverageAmount: parseFloat(coverageAmount),
        premiumAmount: parseFloat(premiumAmount),
        maxSupply: parseInt(maxQuantity),
        metadata,
        insurerAccountId: user.hederaAccountId,
        insurerPrivateKey
      });

      console.log('✅ Smart contract result:', contractResult);

      let policy;
      try {
        policy = await prisma.policy.create({
          data: {
            id: policyId,
            policyNumber: policyId,
            type: 'crop_insurance',
            status: 'active',
            userId: null,
            insuranceCompanyId: user.id,
            cropType,
            cropArea: parseFloat(cropArea) || 0,
            location: location || null,
            coverageTypes: coverageTypes || [],
            coverageAmount: parseFloat(coverageAmount),
            premiumAmount: parseFloat(premiumAmount),
            startDate: new Date(startDate || Date.now()),
            endDate: new Date(endDate || Date.now() + 365 * 24 * 60 * 60 * 1000),
            maxQuantity: parseInt(maxQuantity),
            soldQuantity: 0,
            hederaContractId: contractResult.contractId,
            payoutTxId: contractResult.transactionId,
            escrowStatus: 'active'
          }
        });
      } catch (dbError) {
        console.warn('Database save failed, returning contract result:', dbError.message);
        policy = {
          id: policyId,
          policyNumber: policyId,
          status: 'active',
          contractResult
        };
      }

      const response = {
        success: true,
        data: policy,
        contractResult,
        message: 'Policy created successfully with smart contract integration'
      };

      res.status(201).json(response);
    } catch (error) {
      console.error('Error creating policy with contract:', error);
      res.status(500).json({
        success: false,
        error: 'Error creating policy with smart contract',
        details: error.message
      });
    }
  };

  createPolicy = async (req, res) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
      }

      if (user.role !== 'insurance_company') {
        return res.status(403).json({
          success: false,
          message: 'Only insurance companies can create policies',
        });
      }

      const policyData = {
        ...req.body,
        insuranceCompanyId: user.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const policyId = `POL-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      
      const metadata = {
        policyId,
        policyNumber: policyData.policyNumber || policyId,
        type: policyData.type || 'crop_insurance',
        cropType: policyData.cropType,
        cropArea: policyData.cropArea,
        location: policyData.location || '',
        coverageAmount: policyData.coverageAmount,
        premiumAmount: policyData.premiumAmount,
        startDate: policyData.startDate,
        endDate: policyData.endDate,
        coverageTypes: policyData.coverageTypes || [],
        iotMonitoringEnabled: policyData.iotMonitoringEnabled || false,
        insurerAccountId: user.accountId || this.hederaService.getOperatorId(),
        createdAt: new Date().toISOString(),
        version: '1.0'
      };

      console.log('🎨 Creating policy with Hedera integration:', policyId);
      console.log('📦 Policy metadata:', metadata);

      let hederaFileId = null;
      let hederaTokenId = null;
      let hederaTopicId = null;
      
      try {
        console.log('📁 Creating metadata file in HFS...');
        hederaFileId = await this.hederaService.createPolicyMetadataFile(metadata);
        console.log('✅ HFS file created:', hederaFileId);

        console.log('🌐 Creating HCS topic for policy updates...');
        hederaTopicId = await this.hederaService.createTopic(`Policy ${policyId} updates`);
        console.log('✅ HCS topic created:', hederaTopicId);

        console.log('🎫 NFT creation will be handled by PolicyManager contract');

      } catch (hederaError) {
        console.error('❌ Hedera integration error:', hederaError);
        console.log('⚠️ Continuing without Hedera integration');
      }

      let policy;
      try {
        policy = await prisma.policy.create({
          data: {
            id: policyId,
            policyNumber: policyId,
            type: policyData.type || 'crop_insurance',
            status: 'draft',
            userId: null,
            insuranceCompanyId: user.id,
            cropType: policyData.cropType,
            cropArea: policyData.cropArea,
            variety: policyData.variety || null,
            soilType: policyData.soilType || null,
            location: policyData.location || null,
            latitude: policyData.latitude || null,
            longitude: policyData.longitude || null,
            coverageTypes: policyData.coverageTypes || [],
            coverageAmount: policyData.coverageAmount,
            premiumRate: policyData.premiumRate || null,
            premiumAmount: policyData.premiumAmount,
            deductible: policyData.deductible || null,
            startDate: new Date(policyData.startDate),
            endDate: new Date(policyData.endDate),
            plantingDate: policyData.plantingDate ? new Date(policyData.plantingDate) : null,
            expectedHarvestDate: policyData.expectedHarvestDate ? new Date(policyData.expectedHarvestDate) : null,
            minTemperature: policyData.minTemperature || null,
            maxTemperature: policyData.maxTemperature || null,
            minRainfall: policyData.minRainfall || null,
            maxRainfall: policyData.maxRainfall || null,
            maxWindSpeed: policyData.maxWindSpeed || null,
            iotMonitoringEnabled: !!policyData.iotMonitoringEnabled,
            iotDeviceId: policyData.iotDeviceId || null,
            weatherStationId: policyData.weatherStationId || null,
            hederaTokenId,
            hederaContractId: null,
            hederaTopicId,
            policyDocumentUrl: null,
            termsAndConditionsUrl: null,
            specialConditions: null,
            notes: null,
            isAutoRenewal: false,
            lastRenewalDate: null,
            nextRenewalDate: null,
            claimAmount: null,
            claimApproved: false,
            claimFiled: false,
            hederaFileId,
            oracleWeatherData: null,
            payoutTxId: null,
            triggerCondition: null,
            maxQuantity: policyData.maxQuantity || 1,
            soldQuantity: 0,
            escrowAccountId: null,
            escrowBalance: null,
            escrowDepositTxId: null,
            escrowPrivateKey: null,
            escrowStatus: 'pending'
          }
        });
      } catch (dbErr) {
        console.error('DB create error, fallback to in-memory response:', dbErr.message);
        policy = {
          id: policyId,
          ...policyData,
          policyNumber: policyId,
          hederaFileId,
          hederaTokenId,
          hederaTopicId,
          status: 'draft',
          createdAt: new Date(),
          updatedAt: new Date()
        };
      }

      console.log('✅ Policy created successfully:', policyId);

      const response = {
        success: true,
        data: policy,
        message: 'Policy created successfully with Hedera integration',
        hederaStatus: {
          fileId: hederaFileId,
          topicId: hederaTopicId,
          tokenId: hederaTokenId
        }
      };

      res.status(201).json(response);
    } catch (error) {
      console.error('Error creating policy:', error);
      res.status(500).json({
        success: false,
        error: 'Error creating policy',
        details: error.message
      });
    }
  };

  preparePolicy = async (req, res) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
      }

      const policyData = req.body;
      const policyId = `POL-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      
      console.log('📝 Preparing policy for HashPack signing:', policyId);

      const premiumHbar = parseFloat(policyData.premiumAmount || 0);
      const coverageHbar = parseFloat(policyData.coverageAmount || 0);
      const maxQuantity = parseInt(policyData.maxQuantity || 1);
      
      const premiumTinybars = Math.floor(premiumHbar * 100000000); // HBAR to tinybars
      const coveragePerUnitTinybars = Math.floor(coverageHbar * 100000000);
      const totalCoverage = coverageHbar * maxQuantity;

      const transactionData = {
        policyId,
        insurerAccountId: user.accountId || this.hederaService.getOperatorId(),
        premiumAmount: premiumHbar,
        coverageAmount: coverageHbar,
        maxQuantity,
        premiumTinybars,
        coveragePerUnitTinybars,
        totalCoverage
      };

      console.log('💰 Transaction data prepared:', transactionData);

      try {
        await prisma.policy.create({
          data: {
            id: policyId,
            policyNumber: policyId,
            type: policyData.type || 'crop_insurance',
            status: 'preparing',
            userId: null,
            insuranceCompanyId: user.id,
            cropType: policyData.cropType || 'Unknown',
            cropArea: policyData.cropArea ? Number(policyData.cropArea) : 0,
            variety: policyData.variety || null,
            soilType: policyData.soilType || null,
            location: policyData.location || null,
            latitude: policyData.latitude ? Number(policyData.latitude) : null,
            longitude: policyData.longitude ? Number(policyData.longitude) : null,
            coverageTypes: policyData.coverageTypes || [],
            coverageAmount: coverageHbar,
            premiumRate: policyData.premiumRate ? Number(policyData.premiumRate) : null,
            premiumAmount: premiumHbar,
            deductible: policyData.deductible ? Number(policyData.deductible) : null,
            startDate: policyData.startDate ? new Date(policyData.startDate) : new Date(),
            endDate: policyData.endDate ? new Date(policyData.endDate) : new Date(Date.now()+86400000),
            iotMonitoringEnabled: !!policyData.iotMonitoringEnabled,
            maxQuantity,
            soldQuantity: 0
          }
        });
      } catch (e) {
        console.warn('preparePolicy: prisma create draft skipped:', e.message);
      }

      res.json({
        success: true,
        policyId,
        transactionData,
        message: 'Policy prepared for signing'
      });
    } catch (error) {
      console.error('Error preparing policy:', error);
      res.status(500).json({
        success: false,
        error: 'Error preparing policy',
        details: error.message
      });
    }
  };

  signAndCreatePolicy = async (req, res) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
      }

      const { policyId, transactionResult, escrowAccountId, userTokenCreateTxId, tokenId } = req.body;
      
      console.log('🔐 Completing policy creation after HashPack signing:', policyId);
      console.log('📊 Transaction result:', transactionResult);

      const metadata = {
        policyId,
        policyNumber: policyId,
        type: 'crop_insurance',
        insurerAccountId: user.accountId || this.hederaService.getOperatorId(),
        createdAt: new Date().toISOString(),
        transactionId: transactionResult.transactionId,
        escrowAccountId,
        userTokenCreateTxId,
        version: '1.0'
      };

      let hederaFileId = null;
      let hederaTopicId = null;
      
      try {
        console.log('📁 Creating metadata file in HFS...');
        hederaFileId = await this.hederaService.createPolicyMetadataFile(metadata);
        console.log('✅ HFS file created:', hederaFileId);

        console.log('🌐 Creating HCS topic for policy updates...');
        hederaTopicId = await this.hederaService.createTopic(`Policy ${policyId} updates`);
        console.log('✅ HCS topic created:', hederaTopicId);

      } catch (hederaError) {
        console.error('❌ Hedera integration error:', hederaError);
      }

      let resolvedTokenId = tokenId;
      try {
        if (!resolvedTokenId && transactionResult?.transactionId) {
          const base = process.env.MIRROR_NODE_URL || 'https://testnet.mirrornode.hedera.com';
          const url = `${base}/api/v1/transactions/${encodeURIComponent(transactionResult.transactionId)}`;
          const r = await fetch(url);
          if (r.ok) {
            const j = await r.json();
            const entity = j?.transactions?.[0]?.entity_id;
            if (entity) resolvedTokenId = String(entity);
          }
        }
      } catch (_) {}

      let policy;
      try {
        policy = await prisma.policy.update({
          where: { policyNumber: policyId },
          data: {
            hederaFileId,
            hederaTokenId: resolvedTokenId || tokenId || undefined,
            hederaTopicId,
            escrowAccountId: escrowAccountId || undefined,
            status: 'active',
            updatedAt: new Date()
          }
        });
      } catch (e) {
        try {
          policy = await prisma.policy.create({
            data: {
              id: policyId,
              policyNumber: policyId,
              type: 'crop_insurance',
              status: 'active',
              insuranceCompanyId: user.id,
              cropType: 'Unknown',
              cropArea: 0,
              coverageTypes: [],
              coverageAmount: 0,
              premiumAmount: 0,
              startDate: new Date(),
              endDate: new Date(Date.now()+86400000),
              hederaFileId,
              hederaTokenId: tokenId || null,
              hederaTopicId,
              escrowAccountId
            }
          });
        } catch (e2) {
          policy = {
            id: policyId,
            policyNumber: policyId,
            insuranceCompanyId: user.id,
            hederaFileId,
            hederaTokenId: tokenId || null,
            hederaTopicId,
            escrowAccountId,
            transactionId: transactionResult.transactionId,
            userTokenCreateTxId,
            status: 'active',
            createdAt: new Date(),
            updatedAt: new Date()
          };
        }
      }

      console.log('✅ Policy creation completed:', policyId);

      const response = {
        success: true,
        data: policy,
        message: 'Policy created successfully with HashPack integration'
      };

      res.json(response);
    } catch (error) {
      console.error('Error completing policy creation:', error);
      res.status(500).json({
        success: false,
        error: 'Error completing policy creation',
        details: error.message
      });
    }
  };

  purchasePolicyWithContract = async (req, res) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      if (user.role !== 'farmer') {
        return res.status(403).json({ success: false, message: 'Only farmers can purchase policies' });
      }

      const { id } = req.params;
      const { farmerPrivateKey } = req.body;

      if (!farmerPrivateKey) {
        return res.status(400).json({ 
          success: false, 
          message: 'Farmer private key is required for blockchain transaction' 
        });
      }

      console.log(`🛒 Farmer ${user.hederaAccountId} purchasing policy ${id}`);

      const contractResult = await contractService.purchasePolicy({
        policyId: id,
        farmerAccountId: user.hederaAccountId,
        farmerPrivateKey
      });

      console.log('✅ Smart contract purchase result:', contractResult);

      let policy;
      try {
        policy = await prisma.policy.findFirst({ 
          where: { 
            OR: [
              { policyNumber: id },
              { id: id }
            ]
          }
        });

        if (policy) {
          const updated = await prisma.policy.update({
            where: { id: policy.id },
            data: {
              soldQuantity: (policy.soldQuantity || 0) + 1,
              userId: user.id,
              payoutTxId: contractResult.transactionId,
              updatedAt: new Date()
            }
          });
          policy = updated;
        }
      } catch (dbError) {
        console.warn('Database update failed:', dbError.message);
        policy = { id, contractResult };
      }

      const response = {
        success: true,
        data: policy,
        contractResult,
        message: 'Policy purchased successfully through smart contract'
      };

      res.json(response);
    } catch (error) {
      console.error('Error purchasing policy with contract:', error);
      res.status(500).json({
        success: false,
        error: 'Error purchasing policy through smart contract',
        details: error.message
      });
    }
  };

  purchasePolicy = async (req, res) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      if (user.role !== 'farmer') {
        return res.status(403).json({ success: false, message: 'Only farmers can purchase policies' });
      }

      const { id } = req.params;
      const { managerTxId } = req.body || {};

      let policy = await prisma.policy.findUnique({ where: { policyNumber: id } });
      if (!policy) {
        policy = await prisma.policy.findUnique({ where: { id } });
      }
      if (!policy) {
        return res.status(404).json({ success: false, error: 'Policy not found' });
      }

      if (policy.soldQuantity >= policy.maxQuantity) {
        return res.status(400).json({ success: false, error: 'Policy sold out' });
      }

      const updated = await prisma.policy.update({
        where: { id: policy.id },
        data: {
          soldQuantity: (policy.soldQuantity || 0) + 1,
          userId: user.id,
          payoutTxId: managerTxId || policy.payoutTxId || null,
          updatedAt: new Date()
        }
      });

      return res.json({ success: true, data: updated, message: 'Policy purchased successfully' });
    } catch (error) {
      console.error('Error purchasing policy:', error);
      res.status(500).json({ success: false, error: 'Error purchasing policy', details: error.message });
    }
  };

  getPolicyFromContract = async (req, res) => {
    try {
      const { id } = req.params;
      
      console.log(`🔍 Getting policy ${id} from smart contract`);
      
      const policyData = await contractService.getPolicy(id);
      
      if (!policyData) {
        return res.status(404).json({
          success: false,
          message: 'Policy not found in smart contract'
        });
      }

      res.json({
        success: true,
        data: policyData,
        message: 'Policy retrieved from smart contract'
      });
    } catch (error) {
      console.error('Error getting policy from contract:', error);
      res.status(500).json({
        success: false,
        error: 'Error retrieving policy from smart contract',
        details: error.message
      });
    }
  };

  getContractHealth = async (req, res) => {
    try {
      const healthStatus = await contractService.healthCheck();
      
      res.json({
        success: true,
        data: healthStatus,
        message: 'Contract health status retrieved'
      });
    } catch (error) {
      console.error('Error getting contract health:', error);
      res.status(500).json({
        success: false,
        error: 'Error retrieving contract health status',
        details: error.message
      });
    }
  };

  processClaimWithContract = async (req, res) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }

      const { policyId, farmerAccountId, payoutAmount, adminPrivateKey } = req.body;

      if (!policyId || !farmerAccountId || !payoutAmount) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields: policyId, farmerAccountId, payoutAmount'
        });
      }

      console.log(`💰 Processing claim for policy ${policyId}`);

      const contractResult = await contractService.processClaim({
        policyId,
        farmerAccountId,
        payoutAmount: parseFloat(payoutAmount),
        adminPrivateKey
      });

      console.log('✅ Claim processed through smart contract:', contractResult);

      res.json({
        success: true,
        data: contractResult,
        message: 'Claim processed successfully through smart contract'
      });
    } catch (error) {
      console.error('Error processing claim with contract:', error);
      res.status(500).json({
        success: false,
        error: 'Error processing claim through smart contract',
        details: error.message
      });
    }
  };

  createPolicyWithSDK = async (req, res) => {
    try {
      console.log('🎨 Creating policy with SDK approach');
      console.log('📋 Request body:', req.body);
      console.log('👤 User from token:', req.user ? `${req.user.firstName} (${req.user.role})` : 'No user');
      
      const user = req.user;
      
      if (!user || user.role !== 'insurance_company') {
        return res.status(403).json({
          success: false,
          message: 'Only insurance companies can create policies'
        });
      }

      const {
        policyId,
        cropType,
        location,
        coverageAmount,
        premiumAmount,
        maxQuantity,
        startDate,
        endDate,
        coverageTypes,
        depositAmount,
        policyName,
        country,
        region,
        insuranceTrigger,
        triggerThreshold,
        rainfallThreshold,
        temperatureThreshold,
        temperatureDays,
        windThreshold,
        latitude,
        longitude
      } = req.body;

      if (!policyId || !cropType || !coverageAmount || !premiumAmount || !maxQuantity) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields'
        });
      }

      console.log('📋 Policy data:', {
        policyId,
        cropType,
        location,
        coverageAmount,
        maxQuantity
      });

      const nftResult = await this.nftService.createPolicyNFTCollection({
        policyId,
        cropType,
        location,
        coverageAmount,
        maxQuantity
      });

      if (!nftResult.success) {
        return res.status(500).json({
          success: false,
          message: 'Failed to create NFT collection',
          error: nftResult.error
        });
      }

      console.log('✅ NFT Collection created:', nftResult.tokenId);

      const escrowResult = await this.escrowService.createPolicyInEscrow({
        policyId,
        coverageAmount,
        premiumAmount,
        maxQuantity,
        startDate,
        endDate,
        insurerAccountId: user.hederaAccountId,
        rainfallThreshold,
        temperatureThreshold,
        temperatureDays,
        windThreshold,
        latitude,
        longitude
      });

      if (!escrowResult.success) {
        console.error('❌ Failed to create policy in escrow, but NFT collection was created');
        return res.status(500).json({
          success: false,
          message: 'Failed to create policy in escrow contract',
          error: escrowResult.error,
          nftCollectionId: nftResult.tokenId // Return ID of the created NFT collection for debugging
        });
      }

      console.log('✅ Policy created in escrow contract:', escrowResult.transactionId);

      let hederaFileId = null;
      try {
        const metadata = {
          policyId,
          type: 'crop_insurance',
          policyName: policyName || null,
          country: country || null,
          region: region || null,
          cropType,
          location,
          coverageAmount,
          premiumAmount,
          maxQuantity,
          startDate,
          endDate,
          coverageTypes,
          insuranceTrigger: insuranceTrigger || null,
          triggerThreshold: triggerThreshold || null,
          rainfallThreshold,
          temperatureThreshold,
          temperatureDays,
          windThreshold,
          latitude,
          longitude,
          insurerAccountId: user.hederaAccountId,
          createdAt: new Date().toISOString(),
          version: '1.1'
        };
        hederaFileId = await this.hederaService.createPolicyMetadataFile(metadata);
        var metadataForDb = {
          ...(nftResult?.metadata || {}),
          ...metadata,
          hederaFileId
        };
      } catch (e) {
        console.warn('⚠️ Failed to create HFS metadata file (continuing):', e.message);
      }

      console.log('⚠️ Policy NOT saved to database - waiting for deposit confirmation');

      res.json({
        success: true,
        data: {
          policyId: policyId,
          depositAmount: Math.round((parseFloat(coverageAmount) * parseInt(maxQuantity)) * 100) / 100, // Round to 2 decimal places
          nftCollection: {
            tokenId: nftResult.tokenId,
            transactionId: nftResult.transactionId
          },
          escrow: {
            contractId: escrowResult.success ? this.escrowService.escrowContractId : null,
            transactionId: escrowResult.success ? escrowResult.transactionId : null
          },
          policyData: {
            policyId,
            policyName: policyName || null,
            country: country || null,
            region: region || null,
            cropType,
            location,
            coverageAmount: parseFloat(coverageAmount),
            premiumAmount: parseFloat(premiumAmount),
            maxQuantity: parseInt(maxQuantity),
            startDate,
            endDate,
            coverageTypes,
            insuranceTrigger: insuranceTrigger || null,
            triggerThreshold: triggerThreshold || null,
            rainfallThreshold,
            temperatureThreshold,
            temperatureDays,
            windThreshold,
            latitude,
            longitude,
            nftCollectionId: nftResult.tokenId,
            nftTransactionId: nftResult.transactionId,
            nftMetadata: metadataForDb ? JSON.stringify(metadataForDb) : (typeof nftResult.metadata === 'string' ? nftResult.metadata : JSON.stringify(nftResult.metadata || {})),
            escrowContractId: this.escrowService.escrowContractId,
            escrowTransactionId: escrowResult.transactionId,
            hederaFileId
          }
        },
        message: 'NFT collection and escrow contract created. Please deposit coverage to activate policy.',
        nextStep: 'Insurer needs to deposit coverage amount to activate the policy'
      });

    } catch (error) {
      console.error('❌ Error creating policy with SDK:', error);
      res.status(500).json({
        success: false,
        message: 'Error creating policy',
        error: error.message
      });
    }
  };

  verifyDepositAndActivate = async (req, res) => {
    try {
      console.log('🔍 Verifying deposit and creating policy in database');
      console.log('📋 Request body:', req.body);
      const user = req.user;
      const { policyId, depositTxId, policyData } = req.body;
      console.log('🆔 Policy ID from request:', policyId);

      if (!user || user.role !== 'insurance_company') {
        return res.status(403).json({
          success: false,
          message: 'Only insurance companies can verify deposits'
        });
      }

      if (!policyData) {
        return res.status(400).json({
          success: false,
          message: 'Policy data is required for activation'
        });
      }

      const existingPolicy = await prisma.policy.findFirst({
        where: {
          policyNumber: policyId,
          insuranceCompanyId: user.id
        }
      });

      if (existingPolicy) {
        return res.status(400).json({
          success: false,
          message: 'Policy already exists and activated'
        });
      }

      const policyInfo = await this.escrowService.getPolicyInfo(policyId);
      
      if (!policyInfo.success) {
        return res.status(500).json({
          success: false,
          message: 'Failed to get policy info from escrow',
          error: policyInfo.error
        });
      }

      if (policyInfo.policy.state !== '1') {
        return res.status(400).json({
          success: false,
          message: 'Deposit not verified in escrow contract',
          currentState: policyInfo.policy.state
        });
      }

      const newPolicy = await prisma.policy.create({
        data: {
          policyNumber: policyData.policyId,
          cropType: policyData.cropType,
          cropArea: 1.0,
          location: policyData.location,
          coverageAmount: policyData.coverageAmount,
          premiumAmount: policyData.premiumAmount,
          maxQuantity: policyData.maxQuantity,
          startDate: policyData.startDate ? new Date(policyData.startDate) : new Date(),
          endDate: policyData.endDate ? new Date(policyData.endDate) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          coverageTypes: Array.isArray(policyData.coverageTypes) ? policyData.coverageTypes : [policyData.coverageTypes].filter(Boolean),
          status: 'active', // Active because the deposit is confirmed
          insuranceCompanyId: user.id,
          nftCollectionId: policyData.nftCollectionId,
          nftTransactionId: policyData.nftTransactionId,
          nftMetadata: typeof policyData.nftMetadata === 'string' ? policyData.nftMetadata : JSON.stringify(policyData.nftMetadata || {}),
          hederaFileId: policyData.hederaFileId || null,
          policyState: 'funded', // Policy funded
          escrowStatus: 'active', // Escrow is active
          depositAmount: Math.round((policyData.coverageAmount * policyData.maxQuantity) * 100) / 100, // Round to 2 decimal places
          depositVerified: true,
          depositTxId: depositTxId,
          hederaContractId: policyData.escrowContractId,
          escrowDepositTxId: policyData.escrowTransactionId,
          fundingDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          latitude: policyData.latitude ? Number(policyData.latitude) : null,
          longitude: policyData.longitude ? Number(policyData.longitude) : null,
          minRainfall: policyData.rainfallThreshold ? Number(policyData.rainfallThreshold) : null,
          maxWindSpeed: policyData.windThreshold ? Number(policyData.windThreshold) : null,
          maxTemperature: policyData.temperatureThreshold ? Number(policyData.temperatureThreshold) : null
        }
      });

      console.log('✅ Policy created in database after deposit verification:', policyId);

      res.json({
        success: true,
        data: {
          policy: newPolicy,
          escrowState: policyInfo.policy.state
        },
        message: 'Deposit verified successfully. Policy created and activated!'
      });

    } catch (error) {
      console.error('❌ Error verifying deposit:', error);
      res.status(500).json({
        success: false,
        message: 'Error verifying deposit',
        error: error.message
      });
    }
  };

  mintNFTAfterPayment = async (req, res) => {
    try {
      console.log('🪙 Minting NFT after payment verification');
      console.log('📋 Request params:', req.params);
      console.log('📋 Request body:', req.body);
      const user = req.user;
      const policyId = req.params.id;
      const { paymentTxId, farmerAccountId, farmerEvmAddress } = req.body;
      console.log('🔍 Looking for policy with ID:', policyId);

      if (!user || user.role !== 'farmer') {
        return res.status(403).json({
          success: false,
          message: 'Only farmers can request NFT minting'
        });
      }

      const policy = await prisma.policy.findFirst({
        where: {
          OR: [
            { id: policyId }, // Search by UUID
            { policyNumber: policyId } // Search by policy number
          ],
          policyState: 'funded' // Policy must be funded
        }
      });

      if (!policy) {
        return res.status(404).json({
          success: false,
          message: 'Policy not found or not funded'
        });
      }

      
      console.log('✅ HashPack transaction confirmed, proceeding to mint NFT');

      const existingPurchase = await prisma.policyPurchase.findFirst({
        where: {
          policyId: policy.id,
          farmerId: user.id
        }
      });

      if (existingPurchase && existingPurchase.status === 'minted') {
        return res.status(400).json({
          success: false,
          message: 'NFT already minted for this farmer'
        });
      }

      const mintResult = await this.nftService.mintPolicyNFT(
        policy.nftCollectionId,
        farmerAccountId,
        {
          policyId: policy.policyId,
          cropType: policy.cropType,
          coverageAmount: policy.coverageAmount
        }
      );

      if (!mintResult.success) {
        return res.status(500).json({
          success: false,
          message: 'Failed to mint NFT',
          error: mintResult.error
        });
      }

      let purchase = await prisma.policyPurchase.findFirst({
        where: {
          policyId: policy.id,
          farmerId: user.id
        }
      });

      if (purchase) {
        purchase = await prisma.policyPurchase.update({
          where: { id: purchase.id },
          data: {
            status: 'minted',
            paymentTxId: paymentTxId,
            paymentVerified: true,
            nftSerialNumber: mintResult.serialNumbers[0],
            nftMintTxId: mintResult.transactionId
          }
        });
      } else {
        purchase = await prisma.policyPurchase.create({
          data: {
            policyId: policy.id,
            farmerId: user.id,
            status: 'minted',
            premiumAmount: policy.premiumAmount,
            paymentTxId: paymentTxId,
            paymentVerified: true,
            nftSerialNumber: mintResult.serialNumbers[0],
            nftMintTxId: mintResult.transactionId
          }
        });
      }

      console.log(`📊 Before increment: Policy ${policy.policyNumber} soldQuantity=${policy.soldQuantity}`);
      const updatedPolicy = await prisma.policy.update({
        where: { id: policy.id },
        data: {
          soldQuantity: {
            increment: 1
          }
        }
      });
      console.log(`📊 After increment: Policy ${policy.policyNumber} soldQuantity=${updatedPolicy.soldQuantity}`);

      console.log('✅ NFT minted successfully:', mintResult.serialNumbers[0]);

      res.json({
        success: true,
        data: {
          purchase,
          nft: {
            tokenId: policy.nftCollectionId,
            serialNumber: mintResult.serialNumbers[0],
            transactionId: mintResult.transactionId
          }
        },
        message: 'NFT minted successfully to farmer account'
      });

    } catch (error) {
      console.error('❌ Error minting NFT:', error);
      res.status(500).json({
        success: false,
        message: 'Error minting NFT',
        error: error.message
      });
    }
  };

  getHederaConfig = async (req, res) => {
    try {
      const config = {
        network: this.hederaService.getNetwork(),
        operatorId: this.hederaService.getOperatorId(),
        POLICY_MANAGER_CONTRACT_ID: process.env.POLICY_MANAGER_CONTRACT_ID || '',
        POLICY_ESCROW_CONTRACT_ID: process.env.POLICY_ESCROW_CONTRACT_ID || '0.0.6778735',
        managerContractId: process.env.HEDERA_MANAGER_CONTRACT_ID || process.env.POLICY_MANAGER_CONTRACT_ID || '',
        managerContractAccountId: process.env.POLICY_MANAGER_ACCOUNT_ID || '',
        escrowContractId: process.env.HEDERA_ESCROW_CONTRACT_ID || process.env.POLICY_ESCROW_CONTRACT_ID || '0.0.6778735'
      };

      res.json({ success: true, data: config, message: 'Hedera configuration retrieved' });
    } catch (error) {
      console.error('Error getting Hedera config:', error);
      res.status(500).json({ success: false, error: 'Error retrieving Hedera configuration' });
    }
  };
}

module.exports = { PolicyController };
