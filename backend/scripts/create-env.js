#!/usr/bin/env node

/**
 * Create .env file helper
 * Creates a base .env file for Hedera testnet
 */

const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env');
const envExamplePath = path.join(__dirname, '..', 'HEDERA_SETUP.md');

console.log('🚀 Creating .env file for Hedera testnet...\n');

if (fs.existsSync(envPath)) {
  console.log('⚠️  .env file already exists!');
  console.log('   To recreate it, delete the existing file and run the script again.');
  console.log(`   File path: ${envPath}`);
  process.exit(0);
}

const envContent = `# Database Configuration
DATABASE_URL="postgresql://postgres:password@localhost:5432/verdant"

# JWT Configuration
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
JWT_EXPIRES_IN="24h"

# Hedera Testnet Configuration
# Get credentials from https://portal.hedera.com/
HEDERA_OPERATOR_ID=0.0.YOUR_ACCOUNT_ID_HERE
HEDERA_OPERATOR_KEY=YOUR_PRIVATE_KEY_HERE
HEDERA_NETWORK=testnet

# CORS Configuration
CORS_ORIGIN="http://localhost:3000"

# Optional: OpenWeather API
OPENWEATHER_API_KEY=your-openweather-api-key-here
`;

try {
  fs.writeFileSync(envPath, envContent);
  console.log('✅ .env file created successfully!');
  console.log(`   Path: ${envPath}`);

  console.log('\n📝 Next steps:');
  console.log('1. Open the .env file and replace the placeholder values:');
  console.log('   - YOUR_ACCOUNT_ID_HERE → Your Hedera Account ID');
  console.log('   - YOUR_PRIVATE_KEY_HERE → Your Hedera Private Key');
  console.log('2. Fund your HBAR account via the faucet:');
  console.log('   https://portal.hedera.com/faucet');
  console.log('3. Run the configuration check:');
  console.log('   npm run check-hedera');
  console.log('4. Restart the backend:');
  console.log('   npm run dev');

  console.log('\n📚 Detailed instructions: HEDERA_SETUP.md');

} catch (error) {
  console.error('❌ Error creating .env file:', error.message);
  process.exit(1);
}

console.log('\n🎉 Done! Now configure your Hedera credentials in the .env file.');
