const path = require('path');
require('dotenv').config();

const {
  Client,
  AccountId,
  PrivateKey,
  FileCreateTransaction,
  Hbar
} = require('@hashgraph/sdk');

async function testFileCreation() {
  try {
    const network = process.env.HEDERA_NETWORK || 'testnet';
    const operatorId = process.env.HEDERA_OPERATOR_ID || process.env.HEDERA_ACCOUNT_ID;
    const operatorKey = process.env.HEDERA_OPERATOR_KEY || process.env.HEDERA_PRIVATE_KEY || process.env.HEX_PRIVATE_KEY;

    console.log('🧪 Testing file creation on', network);
    console.log('👤 Account:', operatorId);

    
    const client = network === 'mainnet' 
      ? Client.forMainnet() 
      : network === 'previewnet' 
        ? Client.forPreviewnet() 
        : Client.forTestnet();

    client.setOperator(
      AccountId.fromString(operatorId),
      PrivateKey.fromString(operatorKey)
    );

    
    console.log('\n📝 Creating test file...');
    
    const testContent = 'Hello Hedera! This is a test file.';
    const fileCreateTx = new FileCreateTransaction()
      .setContents(testContent)
      .setMaxTransactionFee(new Hbar(2))
      .setFileMemo('Test file for contract deployment');

    console.log('💰 Transaction fee limit: 2 HBAR');
    console.log('📄 File content length:', testContent.length, 'bytes');

    const response = await fileCreateTx.execute(client);
    console.log('📡 Transaction submitted:', response.transactionId.toString());
    
    const receipt = await response.getReceipt(client);
    console.log('📋 Transaction status:', receipt.status.toString());
    
    if (receipt.fileId) {
      console.log('✅ File created successfully!');
      console.log('🆔 File ID:', receipt.fileId.toString());
      console.log('💸 Actual fee:', response.transactionFee ? response.transactionFee.toString() : 'Unknown');
    } else {
      console.log('❌ File creation failed - no file ID returned');
    }

  } catch (error) {
    console.error('❌ File creation test failed:');
    console.error('Error type:', error.constructor.name);
    console.error('Error message:', error.message);
    
    if (error.status) {
      console.error('Hedera status code:', error.status._code);
      console.error('Hedera status name:', error.status.toString());
    }
    
    if (error.transactionId) {
      console.error('Transaction ID:', error.transactionId.toString());
    }

    
    console.log('\n🔍 Possible causes:');
    if (error.message.includes('UNAUTHORIZED')) {
      console.log('- Account does not have permission to create files');
      console.log('- Private key does not match the account');
      console.log('- Account might be frozen or restricted');
    }
    if (error.message.includes('INSUFFICIENT')) {
      console.log('- Insufficient HBAR balance for transaction');
      console.log('- Transaction fee too low');
    }
    if (error.message.includes('INVALID')) {
      console.log('- Invalid transaction parameters');
      console.log('- Malformed account ID or private key');
    }
  }
}

testFileCreation();

