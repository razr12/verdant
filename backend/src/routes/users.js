const express = require('express');
const { prisma } = require('../lib/prisma');
const { Prisma } = require('@prisma/client');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.get('/me', auth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
});

router.put('/me', auth, async (req, res, next) => {
  try {
    const allowedFields = [
      'firstName','lastName','phone','address','city','country','postalCode',
      'farmName','farmSize','cropType','soilType',
      'companyName','companyRegistrationNumber','companyDescription'
    ];

    const data = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) data[key] = req.body[key];
    }

    if (data.farmSize !== undefined) {
      if (data.farmSize === null || data.farmSize === '') {
        data.farmSize = null;
      } else {
        const raw = typeof data.farmSize === 'string' ? data.farmSize.trim() : String(data.farmSize);
        const cleaned = raw.replace(/,/g, '');
        const n = Number(cleaned);
        if (!isNaN(n)) {
          data.farmSize = new Prisma.Decimal(cleaned);
        } else {
          data.farmSize = null;
        }
      }
    }

    const updated = await prisma.user.update({ where: { id: req.user.id }, data });
    res.json({ success: true, data: updated, message: 'Profile updated' });
  } catch (err) { next(err); }
});

module.exports = router;


