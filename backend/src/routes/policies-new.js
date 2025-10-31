const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const { PolicyController } = require('../controllers/PolicyController');

const router = express.Router();
const policyController = new PolicyController();

router.get('/hedera/config', auth, policyController.getHederaConfig);

router.get('/', auth, policyController.getAllPolicies);
router.get('/:id', auth, policyController.getPolicyById);
router.post('/', auth, requireRole('insurance_company'), policyController.createPolicy);

router.post('/prepare', auth, requireRole('insurance_company'), policyController.preparePolicy);
router.post('/sign-and-create', auth, requireRole('insurance_company'), policyController.signAndCreatePolicy);

module.exports = router;
