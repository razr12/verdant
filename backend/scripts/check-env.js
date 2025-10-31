#!/usr/bin/env node

/**
 * Script to check Hedera environment variables
 */

require('dotenv').config();

console.log('🔍 Checking Hedera environment variables...\n');

const network = process.env.HEDERA_NETWORK || 'testnet';
console.log(`🌐 Network: ${network}`);

const operatorId = process.env.HEDERA_OPERATOR_ID || process.env.HEDERA_ACCOUNT_ID;
if (operatorId) {
  console.log(`✅ Account ID found: ${operatorId}`);
  
  const accountPattern = /^0\.0\.\d+$/;
  if (accountPattern.test(operatorId)) {
    console.log('✅ Account ID format is valid');
  } else {
    console.log('❌ Invalid Account ID format. Should be: 0.0.123456');
  }
} else {
  console.log('❌ Account ID not found. Set HEDERA_OPERATOR_ID or HEDERA_ACCOUNT_ID');
}

const operatorKey = process.env.HEDERA_OPERATOR_KEY || process.env.HEDERA_PRIVATE_KEY || process.env.HEX_PRIVATE_KEY;
if (operatorKey) {
  console.log(`✅ Private Key found: ${operatorKey.substring(0, 10)}...`);
  
  const cleanKey = operatorKey.replace(/^0x/, '');
  if (cleanKey.length >= 64) {
    console.log('✅ Private Key length is valid');
  } else {
    console.log('❌ Private Key is too short');
  }
  
  const hexPattern = /^[0-9a-fA-F]+$/;
  if (hexPattern.test(cleanKey)) {
    console.log('✅ Private Key format is valid (hex)');
  } else {
    console.log('❌ Private Key must be in hex format');
  }
} else {
  console.log('❌ Private Key not found. Set HEDERA_OPERATOR_KEY, HEDERA_PRIVATE_KEY or HEX_PRIVATE_KEY');
}

const contractId = process.env.POLICY_MANAGER_CONTRACT_ID;
if (contractId) {
  console.log(`✅ Contract ID found: ${contractId}`);
} else {
  console.log('⚠️  Contract ID not found. Set POLICY_MANAGER_CONTRACT_ID after deploying the contract');
}

console.log('\n📋 Environment variables summary:');
console.log('┌─────────────────────────────┬─────────────────────────────────────┐');
console.log('│ Variable                    │ Value                               │');
console.log('├─────────────────────────────┼─────────────────────────────────────┤');
console.log(`│ HEDERA_NETWORK              │ ${(process.env.HEDERA_NETWORK || 'testnet').padEnd(35)} │`);
console.log(`│ HEDERA_OPERATOR_ID          │ ${(process.env.HEDERA_OPERATOR_ID || 'not set').padEnd(35)} │`);
console.log(`│ HEDERA_ACCOUNT_ID           │ ${(process.env.HEDERA_ACCOUNT_ID || 'not set').padEnd(35)} │`);
console.log(`│ HEDERA_OPERATOR_KEY         │ ${(process.env.HEDERA_OPERATOR_KEY ? 'set' : 'not set').padEnd(35)} │`);
console.log(`│ HEDERA_PRIVATE_KEY          │ ${(process.env.HEDERA_PRIVATE_KEY ? 'set' : 'not set').padEnd(35)} │`);
console.log(`│ HEX_PRIVATE_KEY             │ ${(process.env.HEX_PRIVATE_KEY ? 'set' : 'not set').padEnd(35)} │`);
console.log(`│ POLICY_MANAGER_CONTRACT_ID  │ ${(process.env.POLICY_MANAGER_CONTRACT_ID || 'not set').padEnd(35)} │`);
console.log('└─────────────────────────────┴─────────────────────────────────────┘');

const isReady = operatorId && operatorKey;
console.log(`\n${isReady ? '✅' : '❌'} Readiness: ${isReady ? 'YES' : 'NO'}`);

if (!isReady) {
  console.log('\n🔧 To fix, add to the .env file:');
  console.log('HEDERA_NETWORK=testnet');
  console.log('HEDERA_ACCOUNT_ID=0.0.YOUR_ACCOUNT_ID');
  console.log('HEDERA_PRIVATE_KEY=YOUR_PRIVATE_KEY');
}

console.log('\n🚀 To deploy contracts, run:');
console.log('cd backend/contracts && npm run deploy');
