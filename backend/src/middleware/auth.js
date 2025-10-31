const jwt = require('jsonwebtoken');
const { prisma } = require('../lib/prisma');

async function auth(req, res, next) {
  try {
    console.log('Auth middleware - checking authorization header');
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('No authorization header or invalid format');
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }
    const token = authHeader.slice(7);
    console.log('Verifying JWT token...');
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    console.log('JWT payload:', { userId: payload.userId });

    console.log('Finding user in database...');
    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || user.status !== 'active') {
      console.log('User not found or not active:', { userId: payload.userId, userStatus: user?.status });
      return res.status(403).json({ success: false, error: 'Forbidden' });
    }

    console.log('User authenticated successfully:', { id: user.id, role: user.role });
    req.user = user;
    next();
  } catch (err) {
    console.error('Auth error:', err.message);
    return res.status(401).json({ success: false, error: 'Invalid token' });
  }
}

function requireRole(roles) {
  const list = Array.isArray(roles) ? roles : [roles];
  return (req, res, next) => {
    console.log('Require role middleware - checking user role');
    if (!req.user) {
      console.log('No user in request');
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    console.log('User role:', req.user.role, 'Required roles:', list);
    if (!list.includes(req.user.role)) {
      console.log('User role not in required list');
      return res.status(403).json({ success: false, error: 'Insufficient permissions' });
    }

    console.log('Role check passed');
    next();
  };
}

module.exports = { auth, requireRole };


