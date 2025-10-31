const express = require('express');
const axios = require('axios');
const { prisma } = require('../lib/prisma');
const { auth } = require('../middleware/auth');
const hedera = require('../services/hedera');

const router = express.Router();

router.post('/ingest', auth, async (req, res, next) => {
  try {
    const { policyId, temperature, humidity, rainfall, windSpeed, condition } = req.body;
    const policy = await prisma.policy.findUnique({ where: { id: policyId } });
    if (!policy) return res.status(404).json({ success: false, error: 'Policy not found' });

    await prisma.weatherData.create({ data: { policyId, temperature, humidity, rainfall, windSpeed, condition } });

    if (policy.minRainfall != null && rainfall != null && Number(rainfall) < Number(policy.minRainfall)) {
      const existingOpen = await prisma.claim.findFirst({ where: { policyId, status: { in: ['pending', 'under_review'] }, source: 'weather_api' } });
      if (!existingOpen) {
        const claim = await prisma.claim.create({
          data: {
            claimNumber: `CLM-${Date.now()}`,
            status: 'pending',
            type: 'weather_damage',
            source: 'weather_api',
            policyId,
            userId: policy.userId,
            insuranceCompanyId: policy.insuranceCompanyId,
            description: 'Auto-claim triggered by low rainfall',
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


