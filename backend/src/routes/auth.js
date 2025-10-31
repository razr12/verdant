const express = require('express');
const jwt = require('jsonwebtoken');
const { prisma } = require('../lib/prisma');
const { randomUUID } = require('crypto');
const hedera = require('../services/hedera');
const { auth } = require('../middleware/auth');

const router = express.Router();

function signToken(user) {
  const payload = { userId: user.id, role: user.role, accountId: user.hederaAccountId };
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '24h' });
}

function signTempRegistrationToken(accountId, publicKey) {
  const payload = { pendingRegistration: true, accountId, publicKey };
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '10m' });
}

router.post('/nonce', async (req, res, next) => {
  try {
    const { accountId, publicKey } = req.body;
    if (!accountId) return res.status(400).json({ success: false, error: 'accountId required' });

    const now = new Date();
    const existing = await prisma.authNonce.findFirst({
      where: { accountId, used: false, expiresAt: { gt: now } },
      orderBy: { createdAt: 'desc' }
    });

    if (existing) {
      return res.json({ success: true, nonce: existing.nonce, message: `Sign this nonce to authenticate: ${existing.nonce}` });
    }

    const nonce = randomUUID();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    await prisma.authNonce.create({ data: { accountId, publicKey: publicKey || '', nonce, expiresAt } });

    res.json({ success: true, nonce, message: `Sign this nonce to authenticate: ${nonce}` });
  } catch (err) { next(err); }
});

router.post('/verify', async (req, res, next) => {
  try {
    const { accountId, publicKey, nonce, signature } = req.body;
    if (!accountId || !nonce || !signature) return res.status(400).json({ success: false, error: 'Missing fields' });

    const stored = await prisma.authNonce.findUnique({ where: { nonce } });
    if (!stored || stored.used || stored.expiresAt < new Date() || stored.accountId !== accountId) {
      return res.status(400).json({ success: false, error: 'Invalid or expired nonce' });
    }
    if (stored.publicKey && publicKey && stored.publicKey !== publicKey) {
      return res.status(400).json({ success: false, error: 'Public key mismatch' });
    }


    await prisma.authNonce.update({ where: { nonce }, data: { used: true } });

    console.log('🔍 Looking for user with accountId:', accountId);
    const user = await prisma.user.findUnique({ where: { hederaAccountId: accountId } });
    console.log('👤 User found:', user ? `Yes (${user.role})` : 'No');
    
    if (!user) {
      console.log('❌ User not found, requiring registration for:', accountId);
      const tempToken = signTempRegistrationToken(accountId, publicKey || '');
      return res.json({ success: false, requiresRegistration: true, tempToken, accountId });
    }

    const token = signToken(user);
    res.json({ success: true, token, user: {
      id: user.id,
      role: user.role,
      hederaAccountId: user.hederaAccountId,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      address: user.address,
      city: user.city,
      country: user.country,
      farmName: user.farmName,
      farmSize: user.farmSize,
      cropType: user.cropType,
      soilType: user.soilType,
      companyName: user.companyName,
      createdAt: user.createdAt
    } });
  } catch (err) { next(err); }
});

router.post('/register-wallet', async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    let tempToken = '';
    if (authHeader.startsWith('Bearer ')) {
      tempToken = authHeader.slice(7);
    } else if (req.body && typeof req.body.tempToken === 'string' && req.body.tempToken.length > 0) {
      tempToken = req.body.tempToken;
    } else {
      return res.status(401).json({ success: false, error: 'Unauthorized: missing temp token' });
    }
    let payload;
    try {
      payload = jwt.verify(tempToken, process.env.JWT_SECRET);
    } catch (e) {
      return res.status(401).json({ success: false, error: 'Invalid or expired token' });
    }

    if (!payload?.pendingRegistration || !payload?.accountId) {
      return res.status(400).json({ success: false, error: 'Invalid registration context' });
    }

    let { role, firstName = '', lastName = '', phone = '', address = '', city = '', country = '', farmName, farmSize, cropType, soilType } = req.body;
    if (role === 'insurer' || role === 'insurance') role = 'insurance_company';
    if (role !== 'farmer' && role !== 'insurance_company') {
      role = 'farmer';
    }

    console.log('🔍 Registration: Checking for existing user with accountId:', payload.accountId);
    const existing = await prisma.user.findUnique({ where: { hederaAccountId: payload.accountId } });
    if (existing) {
      console.log('👤 Existing user found during registration, logging them in');
      const token = signToken(existing);
      return res.json({ success: true, token, user: {
        id: existing.id,
        role: existing.role,
        hederaAccountId: existing.hederaAccountId,
        firstName: existing.firstName,
        lastName: existing.lastName,
        phone: existing.phone,
        address: existing.address,
        city: existing.city,
        country: existing.country,
        farmName: existing.farmName,
        farmSize: existing.farmSize,
        cropType: existing.cropType,
        soilType: existing.soilType,
        companyName: existing.companyName,
        createdAt: existing.createdAt
      } });
    }

    console.log('✨ Creating new user with data:', {
      accountId: payload.accountId,
      role,
      firstName,
      lastName
    });
    
    const user = await prisma.user.create({
      data: {
        firstName,
        lastName,
        role,
        hederaAccountId: payload.accountId,
        hederaPublicKey: payload.publicKey || null,
        isHederaWalletConnected: true,
        phone: phone || null,
        address: address || null,
        city: city || null,
        country: country || null,
        farmName: req.body.farmName || null,
        farmSize: req.body.farmSize ? parseInt(req.body.farmSize) : null,
        cropType: req.body.cropType || null,
        soilType: req.body.soilType || null,
        companyName: req.body.companyName || null
      }
    });

    if (process.env.HEDERA_TOPIC_ID) {
      await hedera.submitTopicMessage(process.env.HEDERA_TOPIC_ID, { type: 'user_registered', accountId: payload.accountId, role, at: new Date().toISOString() });
    }

    const token = signToken(user);
    const userResponse = {
      id: user.id,
      role: user.role,
      hederaAccountId: user.hederaAccountId,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      address: user.address,
      city: user.city,
      country: user.country,
      farmName: user.farmName,
      farmSize: user.farmSize,
      cropType: user.cropType,
      soilType: user.soilType,
      companyName: user.companyName,
      createdAt: user.createdAt
    };
    res.status(201).json({ success: true, token, user: userResponse });
  } catch (err) { next(err); }
});

router.get('/debug/users', async (req, res, next) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ success: false, error: 'Not available in production' });
    }
    
    const users = await prisma.user.findMany({
      select: {
        id: true,
        hederaAccountId: true,
        role: true,
        firstName: true,
        lastName: true,
        createdAt: true
      }
    });
    
    console.log('📋 All users in database:', users);
    res.json({ success: true, users, count: users.length });
  } catch (err) { next(err); }
});

module.exports = router;


