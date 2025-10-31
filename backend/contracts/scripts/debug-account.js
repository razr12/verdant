const path = require('path');
require('dotenv').config();

const {
  Client,
  AccountId,
  PrivateKey,
  AccountBalanceQuery,
  AccountInfoQuery,
  Hbar
} = require('@hashgraph/sdk');

async function debugAccount() {
  try {
    const network = process.env.HEDERA_NETWORK || 'testnet';
    const operatorId = process.env.HEDERA_OPERATOR_ID || process.env.HEDERA_ACCOUNT_ID;
    const operatorKey = process.env.HEDERA_OPERATOR_KEY || process.env.HEDERA_PRIVATE_KEY || process.env.HEX_PRIVATE_KEY;

    console.log('🔍 Debugging account:', operatorId);
    console.log('🌐 Network:', network);

    
    const client = network === 'mainnet' 
      ? Client.forMainnet() 
      : network === 'previewnet' 
        ? Client.forPreviewnet() 
        : Client.forTestnet();

    client.setOperator(
      AccountId.fromString(operatorId),
      PrivateKey.fromString(operatorKey)
    );

    
    console.log('\n💰 Checking account balance...');
    const balance = await new AccountBalanceQuery()
      .setAccountId(operatorId)
      .execute(client);

    console.log(`Account balance: ${balance.hbars.toString()}`);
    console.log(`Balance in tinybars: ${balance.hbars.toTinybars()}`);

    
    console.log('\n📋 Checking account info...');
    try {
      const accountInfo = await new AccountInfoQuery()
        .setAccountId(operatorId)
        .execute(client);

      console.log(`Account ID: ${accountInfo.accountId}`);
      console.log(`Account deleted: ${accountInfo.isDeleted}`);
      console.log(`Account key: ${accountInfo.key ? 'Present' : 'Missing'}`);
      console.log(`Account memo: ${accountInfo.accountMemo || 'None'}`);
      console.log(`Auto renew period: ${accountInfo.autoRenewPeriod ? accountInfo.autoRenewPeriod.seconds : 'N/A'} seconds`);
      console.log(`Expiration time: ${accountInfo.expirationTime}`);
      
      if (accountInfo.proxyAccountId) {
        console.log(`Proxy account: ${accountInfo.proxyAccountId}`);
      }

    } catch (infoError) {
      console.log('❌ Could not get account info:', infoError.message);
    }

    const minBalanceForFile = new Hbar(1); // Approximately 1 HBAR should be enough
    if (balance.hbars.toTinybars() < minBalanceForFile.toTinybars()) {
      console.log(`⚠️  Warning: Balance might be too low for file operations. Minimum recommended: ${minBalanceForFile}`);
    } else {
      console.log('✅ Balance sufficient for file operations');
    }

    console.log('\n🔑 Checking private key format...');
    try {
      const keyFromString = PrivateKey.fromString(operatorKey);
      const publicKey = keyFromString.publicKey;
      console.log('✅ Private key format is valid');
      console.log(`Public key: ${publicKey.toString()}`);
      
      
      const derivedAccountId = publicKey.toAccountId(0, 0);
      console.log(`Derived account ID: ${derivedAccountId} (this might not match due to account creation process)`);
      
    } catch (keyError) {
      console.log('❌ Private key format error:', keyError.message);
    }

    console.log('\n🎯 Recommendations:');
    console.log('1. Ensure account has sufficient HBAR (at least 1-2 HBAR)');
    console.log('2. Verify the private key corresponds to the account ID');
    console.log('3. Check that the account is not deleted or frozen');
    console.log('4. Make sure you have the correct network (testnet/mainnet)');

  } catch (error) {
    console.error('❌ Debug failed:', error);
  }
}

debugAccount();

