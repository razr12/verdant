const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const { PolicyController } = require('../controllers/PolicyController');
const EscrowService = require('../services/escrowService');

const router = express.Router();
const policyController = new PolicyController();

router.get('/hedera/config', auth, policyController.getHederaConfig);

router.post('/sdk/create', auth, requireRole('insurance_company'), policyController.createPolicyWithSDK);

router.post('/test-endpoint', (req, res) => {
  console.log('🧪 TEST ENDPOINT CALLED');
  console.log('📋 Request body:', req.body);
  console.log('🔑 Authorization header:', req.headers.authorization);
  res.json({ success: true, message: 'Test endpoint works', timestamp: new Date().toISOString() });
});

router.post('/debug/reset-sold-quantity', async (req, res) => {
  try {
    const { prisma } = require('../lib/prisma');
    const result = await prisma.policy.updateMany({
      data: {
        soldQuantity: 0
      }
    });
    console.log('🔄 Reset soldQuantity for all policies:', result.count);
    res.json({ success: true, message: `Reset soldQuantity for ${result.count} policies` });
  } catch (error) {
    console.error('❌ Failed to reset soldQuantity:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});
router.post('/verify-deposit', auth, requireRole('insurance_company'), policyController.verifyDepositAndActivate);
router.post('/:id/mint-nft', auth, requireRole('farmer'), policyController.mintNFTAfterPayment);

router.get('/contract/health', auth, policyController.getContractHealth);
router.get('/contract/:id', auth, policyController.getPolicyFromContract);
router.post('/contract/create', auth, requireRole('insurance_company'), policyController.createPolicyWithContract);
router.post('/contract/purchase/:id', auth, requireRole('farmer'), policyController.purchasePolicyWithContract);
router.post('/contract/claim', auth, policyController.processClaimWithContract);

router.get('/', auth, policyController.getAllPolicies);
router.get('/available', auth, policyController.getAvailablePolicies);
router.get('/purchased', auth, requireRole('farmer'), policyController.getPurchasedPolicies);
router.get('/:id', auth, policyController.getPolicyById);
router.post('/', auth, requireRole('insurance_company'), policyController.createPolicy);

router.post('/prepare', auth, requireRole('insurance_company'), policyController.preparePolicy);
router.post('/sign-and-create', auth, requireRole('insurance_company'), policyController.signAndCreatePolicy);

router.put('/:id', auth, requireRole('farmer'), policyController.purchasePolicy);

router.get('/escrow/withdrawable', auth, requireRole('insurance_company'), async (req, res, next) => {
  try {
    const escrow = new EscrowService();
    const accountId = req.user?.hederaAccountId || process.env.HEDERA_ACCOUNT_ID;
    const result = await escrow.getWithdrawableAmounts(accountId);
    if (!result.success) {
      return res.status(500).json({ success: false, error: result.error });
    }
    res.json({ success: true, data: result.withdrawable });
  } catch (err) { next(err); }
});

module.exports = router;
