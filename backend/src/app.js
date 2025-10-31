const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
require('dotenv').config();

const errorHandler = require('./middleware/errorHandler');

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
const allowedOriginList = (process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);
const allowedOriginRegexes = [
  /^http:\/\/localhost:3000$/,
  /^http:\/\/127\.0\.0\.1:3000$/,
  /^http:\/\/192\.168\.[0-9]{1,3}\.[0-9]{1,3}:3000$/
];
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true); // allow non-browser clients
    if (allowedOriginList.includes(origin)) return callback(null, true);
    if (allowedOriginRegexes.some(rx => rx.test(origin))) return callback(null, true);
    return callback(null, false);
  },
  credentials: true
}));
app.options('*', cors());
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined'));


app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString(), service: 'Smart Crop Insurance Backend' });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/policies', require('./routes/policies'));
app.use('/api/claims', require('./routes/claims'));
app.use('/api/users', require('./routes/users'));
app.use('/api/iot', require('./routes/iot'));
app.use('/api/weather', require('./routes/weather'));
app.use('/api/dashboard', require('./routes/dashboard'));

app.get('/api/hedera/status', (req, res) => {
  res.json({ success: true, data: { network: 'testnet', status: 'connected', lastBlock: 12345678, gasPrice: '0.00000001' } });
});

app.get('/api/dashboard/stats', (req, res) => {
  res.json({ success: true, data: { activePolicies: 15, totalPayouts: 25000, pendingClaims: 3, averageRisk: 'medium' } });
});

app.use(errorHandler);

app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

module.exports = app;


