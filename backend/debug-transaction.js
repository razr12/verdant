const fetch = require('node-fetch');

async function debugTransaction(txId) {
  try {
    console.log('🔍 Debugging transaction:', txId);
    
    const mirrorUrl = 'https://testnet.mirrornode.hedera.com';
    const url = `${mirrorUrl}/api/v1/transactions/${encodeURIComponent(txId)}`;
    
    console.log('📡 Fetching from:', url);
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Mirror API error: ${response.status}`);
    }
    
    const data = await response.json();
    
    console.log('📋 Transaction details:');
    console.log('  Status:', data.transactions?.[0]?.result);
    console.log('  Error message:', data.transactions?.[0]?.error_message);
    console.log('  Gas used:', data.transactions?.[0]?.charged_tx_fee);
    console.log('  Contract ID:', data.transactions?.[0]?.entity_id);
    
    if (data.transactions?.[0]?.logs) {
      console.log('📝 Contract logs:');
      data.transactions[0].logs.forEach((log, i) => {
        console.log(`  Log ${i}:`, log);
      });
    }
    
    return data;
  } catch (error) {
    console.error('❌ Error debugging transaction:', error);
  }
}

const txId = '0.0.6750434@1757180796.144248527';
debugTransaction(txId);

