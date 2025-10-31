const express = require('express');
const { prisma } = require('../lib/prisma');
const { auth } = require('../middleware/auth');
const hedera = require('../services/hedera');

const router = express.Router();

router.post('/ingest', auth, async (req, res, next) => {
  try {
    const { policyId, soilMoisture, phLevel, soilTemperature } = req.body;
    const policy = await prisma.policy.findUnique({ where: { id: policyId } });
    if (!policy) return res.status(404).json({ success: false, error: 'Policy not found' });
    if (req.user.role === 'farmer' && policy.userId !== req.user.id) return res.status(403).json({ success: false, error: 'Forbidden' });

    await prisma.cropData.create({ data: { policyId, soilMoisture, phLevel, soilTemperature } });

    if (soilMoisture != null && Number(soilMoisture) < 20) {
      const existingOpen = await prisma.claim.findFirst({ where: { policyId, status: { in: ['pending', 'under_review'] }, source: 'iot_triggered' } });
      if (!existingOpen) {
        const claim = await prisma.claim.create({
          data: {
            claimNumber: `CLM-${Date.now()}`,
            status: 'pending',
            type: 'weather_damage',
            source: 'iot_triggered',
            policyId,
            userId: policy.userId,
            insuranceCompanyId: policy.insuranceCompanyId,
            description: 'Auto-claim triggered by low soil moisture',
            incidentDate: new Date(),
            estimatedDamage: policy.coverageAmount,
            claimedAmount: policy.coverageAmount
          }
        });
        if (process.env.HEDERA_TOPIC_ID) {
          await hedera.submitTopicMessage(process.env.HEDERA_TOPIC_ID, { type: 'claim_auto_triggered', claimId: claim.id, policyId, at: new Date().toISOString() });
        }
      }
    }

    res.status(201).json({ success: true });
  } catch (e) { next(e); }
});

module.exports = router;


