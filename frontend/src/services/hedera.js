 
import { isConnected, getCurrentAccountId, signAndExecuteTransaction, connectHashpack, restoreHashpack } from './hashpack';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

 
export const createPolicyNFT = async (policyData) => {
  console.log('🎨 Creating NFT collection for policy:', policyData.policyNumber || 'New Policy');

  try {
    const token = localStorage.getItem('token');
    console.log('🔐 Auth token exists:', !!token);

    if (!token) {
      throw new Error('No authentication token found. Please log in again.');
    }

    const response = await fetch(`${API_BASE}/policies`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(policyData)
    });

    console.log('📡 API Response status:', response.status);
    console.log('📡 API Response ok:', response.ok);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ API Error response:', errorText);
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }

    const result = await response.json();

    if (result.success) {
      console.log('✅ NFT collection created via HTS:', result.data.hederaTokenId);
      console.log('📊 Hedera status:', result.hederaStatus);
      console.log('💬 Message:', result.message);

      return {
        success: true,
        tokenId: result.data.hederaTokenId,
        fileId: result.data.hederaFileId,
        topicId: result.data.hederaTopicId,
        policy: result.data,
        hederaStatus: result.hederaStatus,
        message: result.message
      };
    } else {
      throw new Error(result.error || 'Failed to create NFT collection');
    }
  } catch (error) {
    console.error('❌ Failed to create NFT collection:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

export const purchasePolicyNFT = async (policyId, farmerData) => {
  console.log('🛒 Purchasing policy NFT:', policyId);

  try {
    const response = await fetch(`${API_BASE}/policies/${policyId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({
        userId: farmerData.id,
        status: 'active'
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    if (result.success) {
      console.log('✅ Policy NFT purchased via HTS:', result.data.hederaTokenId);
      return {
        success: true,
        policy: result.data,
        transactionId: result.data.payoutTxId
      };
    } else {
      throw new Error(result.error || 'Failed to purchase policy NFT');
    }
  } catch (error) {
    console.error('❌ Failed to purchase policy NFT:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

export const purchasePolicyWithManager = async (policy) => {
  try {
    
    if (!isConnected()) {
      const connectRes = await (await import('./hashpack')).connectHashpack();
      if (!connectRes?.accountId) throw new Error('Wallet not connected');
    }
    const accountId = getCurrentAccountId();

    
    const { policiesAPI } = await import('./api');
    const cfg = await policiesAPI.getHederaConfig();
    const escrowContractId = cfg?.data?.escrowContractId;
    if (!escrowContractId) throw new Error('Escrow contract not configured');
    
    console.log('🏦 Escrow contract ID:', escrowContractId);
    console.log('💰 Premium amount:', policy.premiumAmount, 'HBAR');
    console.log('🆔 Policy ID for contract:', policy.policyNumber || policy.id);
    console.log('📋 Full policy object:', policy);

    
    const { ContractExecuteTransaction, ContractId, Hbar, ContractFunctionParameters } = await import('@hashgraph/sdk');
    
    const premiumAmountHbar = Number(policy.premiumAmount || 0);
    const premiumAmountTinybar = Math.round(premiumAmountHbar * 100000000); // Convert to tinybars
    
    console.log('💰 Premium amount details:', {
      fromPolicy: policy.premiumAmount,
      asNumber: premiumAmountHbar,
      inTinybars: premiumAmountTinybar,
      hbarObject: new Hbar(premiumAmountHbar).toString(),
      hbarTinybars: new Hbar(premiumAmountHbar).toTinybars().toString()
    });

    const tx = new ContractExecuteTransaction()
      .setContractId(ContractId.fromString(escrowContractId))
      .setGas(300000)
      .setFunction('payPremium', new ContractFunctionParameters().addString(policy.policyNumber || policy.id))
      .setPayableAmount(new Hbar(premiumAmountHbar))
      .setTransactionMemo(`Policy ${policy.id} premium payment`);

    console.log('📝 Contract transaction details:', {
      contractId: escrowContractId,
      function: 'payPremium',
      policyId: policy.policyNumber || policy.id,
      amount: policy.premiumAmount + ' HBAR',
      gas: 300000
    });

    
    console.log('⏭️ Skipping escrow contract state check - relying on HashPack confirmation');

    console.log('🚀 Executing payPremium transaction...');
    const result = await signAndExecuteTransaction(tx, accountId);
    const paymentTxId = result.transactionId;
    
    console.log('✅ Payment transaction submitted:', paymentTxId);
    console.log('⏳ Waiting for transaction to be processed...');
    
    
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    
    
    
    console.log('🎨 Requesting NFT mint after HashPack confirmation...');
    console.log('📋 Mint request details:', {
      policyId: policy.id,
      farmerAccountId: accountId,
      paymentTxId: paymentTxId
    });
    
    const mintRes = await fetch(`http://localhost:3001/api/policies/${policy.id}/mint-nft`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json', 
        'Authorization': `Bearer ${localStorage.getItem('token')}` 
      },
      body: JSON.stringify({ 
        paymentTxId: paymentTxId,
        farmerAccountId: accountId
      })
    });
    
    if (!mintRes.ok) {
      const errorData = await mintRes.json();
      throw new Error(errorData.message || 'NFT minting failed');
    }
    
    const mintJson = await mintRes.json();
    console.log('✅ NFT minted successfully:', mintJson);

    
    return { 
      success: true, 
      transactionId: paymentTxId,
      mintTxId: mintJson.data?.mintTxId,
      policy: mintJson.data?.policy || policy,
      shouldRedirect: true
    };
  } catch (e) {
    console.error('purchasePolicyWithManager error:', e);
    return { success: false, error: e.message };
  }
};

export const fileInsuranceClaim = async (policyId) => {
  console.log('📝 Filing insurance claim:', policyId);

  try {
    const response = await fetch(`${API_BASE}/policies/${policyId}/claim`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    if (result.success) {
      console.log('✅ Claim filed successfully');
      return {
        success: true,
        policy: result.data
      };
    } else {
      throw new Error(result.error || 'Failed to file claim');
    }
  } catch (error) {
    console.error('❌ Failed to file claim:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

export const processInsuranceClaim = async (policyId) => {
  console.log('⚖️ Processing insurance claim:', policyId);

  try {
    const response = await fetch(`${API_BASE}/policies/${policyId}/process-claim`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    if (result.success) {
      console.log('✅ Claim processed:', result.payout);
      return {
        success: true,
        policy: result.data,
        payout: result.payout
      };
    } else {
      throw new Error(result.error || 'Failed to process claim');
    }
  } catch (error) {
    console.error('❌ Failed to process claim:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

export const submitWeatherData = async (policyId, weatherData) => {
  console.log('🌧️ Submitting weather data for policy:', policyId);

  try {
    const response = await fetch(`${API_BASE}/policies/${policyId}/weather-data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(weatherData)
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    if (result.success) {
      console.log('✅ Weather data submitted:', result.transactionId);
      return {
        success: true,
        policy: result.data,
        transactionId: result.transactionId
      };
    } else {
      throw new Error(result.error || 'Failed to submit weather data');
    }
  } catch (error) {
    console.error('❌ Failed to submit weather data:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

 
export const createPolicyWithHashPack = async (policyData) => {
  console.log('🎨 Creating policy with HashPack signer (PROPER WAY):', policyData.policyNumber || 'New Policy');

  try {
    
    console.log('🔗 Checking HashPack connection...');
    let accountId = getCurrentAccountId();
    if (!isConnected() || !accountId) {
      console.log('❌ Not connected – trying silent restore...');
      const restored = await restoreHashpack();
      accountId = restored?.accountId || getCurrentAccountId();
      if (!accountId) {
        console.log('❌ Silent restore failed – prompting connect...');
        const res = await connectHashpack();
        accountId = res?.accountId || getCurrentAccountId();
      }
    }

    console.log('✅ HashPack connected with account:', accountId);

    
    console.log('📝 Step 2: Preparing policy in database...');
    const { policiesAPI } = await import('./api');
    const prepareResult = await policiesAPI.prepare(policyData);

    console.log('📝 Prepare result:', prepareResult);

    if (!prepareResult.success) {
      throw new Error(prepareResult.error || 'Failed to prepare policy');
    }

    console.log('✅ Policy prepared successfully');
    console.log('🆔 Policy ID:', prepareResult.policyId);
    console.log('👤 Insurer Account:', prepareResult.transactionData.insurerAccountId);
    console.log('💰 Coverage Amount:', prepareResult.transactionData.coverageAmount, 'HBAR');
    console.log('💵 Premium (HBAR):', prepareResult.transactionData.premiumAmount);
    console.log('🧮 premiumTinybars:', prepareResult.transactionData.premiumTinybars);
    console.log('🧮 coveragePerUnitTinybars:', prepareResult.transactionData.coveragePerUnitTinybars);

    
    console.log('🏦 Step 3: Contract call createTokenAndDeposit (single transaction)...');
    console.log('🪪 Wallet accountId:', accountId);
    console.log('🧮 Prepared tx data:', {
      policyId: prepareResult.policyId,
      premiumTinybars: prepareResult.transactionData.premiumTinybars,
      coveragePerUnitTinybars: prepareResult.transactionData.coveragePerUnitTinybars,
      maxQuantity: Number(prepareResult.transactionData.maxQuantity),
      coverageHBAR: prepareResult.transactionData.coverageAmount,
      totalCoverageHBAR: prepareResult.transactionData.totalCoverage
    });
    const { Hbar, ContractExecuteTransaction, ContractId, ContractFunctionParameters } = await import('@hashgraph/sdk');
    const cfgJson0 = await policiesAPI.getHederaConfig();
    const managerContractId = cfgJson0?.data?.managerContractId; // 0x... or 0.0.x
    if (!managerContractId) throw new Error('Manager contract not configured');
    const managerCid = managerContractId.startsWith('0x')
      ? ContractId.fromEvmAddress(0, 0, managerContractId)
      : ContractId.fromString(managerContractId);

    const totalCoverageHbar = Number(prepareResult.transactionData.totalCoverage);
    const totalCoverageTinybars = Number(prepareResult.transactionData.coveragePerUnitTinybars) * Number(prepareResult.transactionData.maxQuantity);
    console.log('⚙️ Using managerContractId:', managerContractId);
    const createAndDepositTx = new ContractExecuteTransaction()
      .setContractId(managerCid)
      .setGas(2000000)
      .setFunction('createTokenAndDeposit', new ContractFunctionParameters()
        .addString(prepareResult.policyId)
        .addString(`Policy ${prepareResult.policyId}`)
        .addString('POLICY')
        .addUint256(prepareResult.transactionData.premiumTinybars)
        .addUint256(prepareResult.transactionData.coveragePerUnitTinybars)
        .addUint256(Number(prepareResult.transactionData.maxQuantity))
      )
      .setPayableAmount(Hbar.fromTinybars(totalCoverageTinybars))
      .setTransactionMemo(`Create token & deposit for ${prepareResult.policyId}`)
      .setMaxTransactionFee(new Hbar(50));

    console.log('🔎 About to submit contract tx with params:', {
      gas: 2000000,
      payableHBAR: totalCoverageHbar,
      memo: `Create token & deposit for ${prepareResult.policyId}`
    });

    let createAndDepositRes;
    try {
      createAndDepositRes = await signAndExecuteTransaction(createAndDepositTx, accountId);
    } catch (e) {
      console.error('❌ signAndExecuteTransaction error:', e);
      try {
        console.error('❌ error details:', {
          name: e?.name,
          status: e?.status,
          message: e?.message,
          transactionId: e?.transactionId
        });
      } catch {}
      throw e;
    }

    const depositTxId = createAndDepositRes?.transactionId;
    const execStatus = createAndDepositRes?.status;
    console.log('📥 contract execution result:', { transactionId: depositTxId, status: execStatus });
    if (!depositTxId) {
      console.error('❌ No transactionId returned by wallet. Aborting.');
      return { success: false, error: 'Wallet did not return transactionId' };
    }
    console.log('✅ createTokenAndDeposit submitted:', depositTxId);

    
    let mirror, tries = 0;
    while (tries < 10) {
      mirror = await fetchMirrorTransaction(depositTxId);
      const status = mirror?.transactions?.[0]?.result;
      if (status === 'SUCCESS') break;
      if (status && status !== 'PENDING' && status !== 'BUSY') break;
      await new Promise(r => setTimeout(r, 1500));
      tries += 1;
    }
    const mirrorStatus = mirror?.transactions?.[0]?.result || 'UNKNOWN';
    const createdEntity = mirror?.transactions?.[0]?.entity_id || null;
    if (mirrorStatus !== 'SUCCESS') {
      console.error('❌ Contract execution failed:', mirrorStatus);
      return { success: false, error: `Contract failed: ${mirrorStatus}`, transactionId: depositTxId };
    }

    try {
      
      console.log('📤 Step 5: Completing policy creation on backend...');

      const completionData = {
        policyId: prepareResult.policyId,
        transactionResult: {
          transactionId: depositTxId || 'unknown',
          status: createAndDepositRes.status || 'submitted',
          executedAt: new Date().toISOString()
        },
        escrowAccountId: null,
        userTokenCreateTxId: undefined,
        tokenId: createdEntity || undefined
      };

      console.log('📦 Completion data:', completionData);

      const submitResult = await policiesAPI.signAndCreate(completionData);
      console.log('📥 Completion result:', submitResult);

      if (submitResult.success) {
        console.log('🎉 Policy created and HBAR transferred successfully!');
        console.log('🎫 NFT Token ID:', submitResult.data.hederaTokenId);
        console.log('🏦 Escrow Account:', submitResult.data.escrowAccountId);
        console.log('💰 Transaction ID:', depositTxId);

        return {
          success: true,
          tokenId: submitResult.data.hederaTokenId,
          fileId: submitResult.data.hederaFileId,
          topicId: submitResult.data.hederaTopicId,
          escrowAccountId: submitResult.data.escrowAccountId,
          transactionId: depositTxId,
          policy: submitResult.data,
          message: 'Policy created successfully! HBAR transferred via HashPack signer to escrow.'
        };
      } else {
        throw new Error(submitResult.error || 'Failed to create policy');
      }

    } catch (signError) {
      console.error('❌ HashPack signer failed:', signError);
      throw new Error(`HashPack transaction failed: ${signError.message}`);
    }

  } catch (error) {
    console.error('❌ Failed to create policy with HashPack:', error);
    console.error('❌ Error details:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
};

 
async function fetchMirrorTransaction(txId) {
  try {
    const base = process.env.REACT_APP_MIRROR_URL || 'https://testnet.mirrornode.hedera.com';
    const url = `${base}/api/v1/transactions/${encodeURIComponent(txId)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Mirror error: ${res.status}`);
    const json = await res.json();
    return json;
  } catch (e) {
    console.error('fetchMirrorTransaction error:', e);
    return null;
  }
}

async function fetchMirrorAccount(accountId) {
  try {
    const base = process.env.REACT_APP_MIRROR_URL || 'https://testnet.mirrornode.hedera.com';
    const url = `${base}/api/v1/accounts/${encodeURIComponent(accountId)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Mirror error: ${res.status}`);
    const json = await res.json();
    return json;
  } catch (e) {
    console.error('fetchMirrorAccount error:', e);
    return null;
  }
}

 
export const insurerCreateNFTAndDelegate = async (policyData) => {
  try {
    console.log('🏗️ Creating policy via smart contract:', policyData);
    
    if (!isConnected()) {
      const connectRes = await (await import('./hashpack')).connectHashpack();
      if (!connectRes?.accountId) throw new Error('Wallet not connected');
    }
    const accountId = getCurrentAccountId();

    const { policiesAPI } = await import('./api');
    const cfg = await policiesAPI.getHederaConfig();
    const contractId = cfg?.data?.POLICY_MANAGER_CONTRACT_ID;
    if (!contractId) throw new Error('PolicyManager contract not configured');

    console.log('📋 Using PolicyManager contract:', contractId);

    const { ContractExecuteTransaction, ContractId, ContractFunctionParameters, Hbar } = await import('@hashgraph/sdk');

    
    const policyId = policyData.policyId || `POL-${Date.now()}`;
    const coverageAmount = Math.floor(Number(policyData.coverageAmount || 0) * 1e8); // Convert to tinybars
    const premiumAmount = Math.floor(Number(policyData.premiumAmount || 0) * 1e8); // Convert to tinybars
    const maxSupply = Number(policyData.maxQuantity || 1);
    
    
    let duration = 365; // Default 1 year
    if (policyData.startDate && policyData.endDate) {
      const startDate = new Date(policyData.startDate);
      const endDate = new Date(policyData.endDate);
      const diffTime = Math.abs(endDate - startDate);
      duration = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); // Convert to days
    }
    
    
    const metadata = JSON.stringify({
      policyId,
      cropType: policyData.cropType,
      cropArea: policyData.cropArea,
      location: policyData.location,
      coverageAmount: policyData.coverageAmount,
      premiumAmount: policyData.premiumAmount,
      maxQuantity: policyData.maxQuantity,
      startDate: policyData.startDate,
      endDate: policyData.endDate,
      coverageTypes: policyData.coverageTypes,
      createdAt: new Date().toISOString()
    });

    console.log('📊 Contract parameters:');
    console.log('  Policy ID:', policyId);
    console.log('  Raw coverageAmount from form:', policyData.coverageAmount);
    console.log('  Coverage Amount (tinybars):', coverageAmount);
    console.log('  Premium Amount (tinybars):', premiumAmount);
    console.log('  Max Supply:', maxSupply);
    console.log('  Duration (days):', duration);
    console.log('  Total deposit (HBAR):', (policyData.coverageAmount || 1) * maxSupply, '=', (policyData.coverageAmount || 1), '×', maxSupply);
    console.log('  Metadata length:', metadata.length);
    
    
    if (coverageAmount <= 0) {
      throw new Error('Coverage amount must be positive');
    }
    if (premiumAmount <= 0) {
      throw new Error('Premium amount must be positive');
    }
    if (maxSupply <= 0) {
      throw new Error('Max supply must be positive');
    }
    
    console.log('  ✅ All parameters valid, proceeding with contract call...');

    
    const contractExecuteTx = new ContractExecuteTransaction()
      .setContractId(ContractId.fromString(contractId))
      .setFunction('createPolicyAndDeposit', new ContractFunctionParameters()
        .addString(policyId)
        .addUint256(coverageAmount)
        .addUint256(premiumAmount)
        .addUint256(maxSupply)
        .addString(JSON.stringify(policyData))
      )
      .setPayableAmount(new Hbar((policyData.coverageAmount || 1) * maxSupply)) // Total deposit = coverage × quantity
      .setGas(1500000) // Increased gas for HTS operations
      .setMaxTransactionFee(new Hbar(50));

    console.log('🚀 Executing createPolicyAndDeposit on smart contract with fixed HTS precompile...');
    
    
    const executeRes = await signAndExecuteTransaction(contractExecuteTx, accountId);
    const txId = executeRes?.transactionId;
    if (!txId) throw new Error('Contract execution did not return transactionId');

    console.log('✅ Smart contract transaction executed:', txId);

    
    await new Promise(resolve => setTimeout(resolve, 3000));

    
    const mirror = await fetchMirrorTransaction(txId);
    const createdTokenId = mirror?.transactions?.[0]?.entity_id;

    console.log('🎨 Created NFT collection:', createdTokenId);

    return {
      success: true,
      tokenId: createdTokenId,
      contractTxId: txId,
      policyId,
      contractId
    };
  } catch (error) {
    console.error('❌ insurerCreateNFTAndDelegate failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

 
export const formatHederaAccount = (accountId) => {
  if (!accountId) return 'N/A';
  return accountId.replace('0.0.', '');
};

export const formatHederaAmount = (amount, decimals = 8) => {
  if (!amount) return '0';
  
  return (Number(amount) / Math.pow(10, decimals)).toFixed(2);
};

export const isValidHederaAccount = (accountId) => {
  
  const pattern = /^0\.0\.\d+$/;
  return pattern.test(accountId);
};

 
export const associateToken = async (tokenId) => {
  let resolvedTokenId;
  
  try {
    if (!isConnected()) {
      const res = await connectHashpack();
      if (!res?.accountId) throw new Error('Wallet not connected');
    }
    const accountId = getCurrentAccountId();
    const raw = String(tokenId || '').split(':')[0];
    if (!raw) throw new Error('Invalid tokenId');

    const { TokenAssociateTransaction, TokenId, ContractId } = await import('@hashgraph/sdk');
    
    resolvedTokenId = raw.startsWith('0x')
      ? TokenId.fromSolidityAddress(raw)
      : TokenId.fromString(raw);

    console.log('🔍 Checking if token is already associated:', resolvedTokenId.toString());
    
    
    try {
      const mirrorUrl = `https://testnet.mirrornode.hedera.com/api/v1/accounts/${accountId}/tokens?token.id=${resolvedTokenId.toString()}`;
      console.log('🔍 Mirror Node URL:', mirrorUrl);
      
      const mirrorResponse = await fetch(mirrorUrl);
      console.log('🔍 Mirror Node response status:', mirrorResponse.status);
      
      if (mirrorResponse.ok) {
        const mirrorData = await mirrorResponse.json();
        console.log('🔍 Mirror Node response data:', mirrorData);
        
        if (mirrorData.tokens && mirrorData.tokens.length > 0) {
          console.log('✅ Token already associated (found via Mirror Node)');
          return { success: true, alreadyAssociated: true, tokenId: resolvedTokenId.toString() };
        } else {
          console.log('❌ Token not found in Mirror Node, proceeding with association');
        }
      } else {
        console.log('⚠️ Mirror Node request failed with status:', mirrorResponse.status);
      }
    } catch (mirrorError) {
      console.log('⚠️ Mirror Node check failed, proceeding with association:', mirrorError.message);
    }
    const tx = new TokenAssociateTransaction()
      .setAccountId(accountId)
      .setTokenIds([resolvedTokenId])
      .setTransactionMemo(`Associate ${resolvedTokenId.toString()}`);

    const res = await signAndExecuteTransaction(tx, accountId);
    return { success: true, transactionId: res.transactionId, tokenId: resolvedTokenId.toString() };
  } catch (e) {
    console.error('associateToken error:', e);
    console.log('Full error object:', JSON.stringify(e, null, 2));
    
    
    const errorMessage = e.message || '';
    const errorString = JSON.stringify(e);
    
    if (errorMessage.includes('TOKEN_ALREADY_ASSOCIATED_TO_ACCOUNT') ||
        errorMessage.includes('EXISTING_AUTOMATIC_ASSOCIATIONS_EXCEED_GIVEN_LIMIT') ||
        errorString.includes('TOKEN_ALREADY_ASSOCIATED_TO_ACCOUNT') ||
        errorString.includes('EXISTING_AUTOMATIC_ASSOCIATIONS_EXCEED_GIVEN_LIMIT') ||
        (e.status && e.status.toString().includes('TOKEN_ALREADY_ASSOCIATED_TO_ACCOUNT'))) {
      console.log('✅ Token already associated, continuing...');
      return { success: true, alreadyAssociated: true, tokenId: resolvedTokenId ? resolvedTokenId.toString() : tokenId };
    }
    
    return { success: false, error: e.message };
  }
};

 
export const createPolicyWithSDK = async (policyData) => {
  try {
    console.log('🎨 Creating policy with SDK approach via backend...');
    console.log('Policy data:', policyData);

    
    const { isConnected, getCurrentAccountId } = await import('./hashpack');
    
    if (!isConnected()) {
      throw new Error('HashPack wallet not connected');
    }
    
    const accountId = getCurrentAccountId();
    let insurerEvmAddress = null;
    
    
    try {
      const { hashPack } = await import('./hashpack');
      
      if (hashPack && hashPack.connectedAccountIds && hashPack.connectedAccountIds.length > 0) {
        const accountInfo = hashPack.connectedAccountIds[0];
        if (accountInfo.evmAddress) {
          insurerEvmAddress = accountInfo.evmAddress;
          console.log('✅ Got insurer EVM address from HashPack:', insurerEvmAddress);
        }
      }
      
      
      if (!insurerEvmAddress && accountId === '0.0.6685701') {
        insurerEvmAddress = '0xaada5b79437e104e02682ceebff626350d2b5474';
        console.log('✅ Using known EVM address for insurer:', insurerEvmAddress);
      }
    } catch (error) {
      console.error('❌ Error getting insurer EVM address:', error);
    }
    
    
    const policyDataWithEvm = {
      ...policyData,
      insurerEvmAddress: insurerEvmAddress
    };
    
    console.log('📋 Policy data with EVM address:', policyDataWithEvm);

    
    const response = await fetch('/api/policies/sdk/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(policyDataWithEvm)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || 'Failed to create policy');
    }

    console.log('✅ Policy created successfully via SDK:', result);

    return {
      success: true,
      data: result.data,
      message: result.message,
      nextStep: result.nextStep
    };

  } catch (error) {
    console.error('❌ createPolicyWithSDK failed:', error);
    throw error;
  }
};

 
export const depositCoverage = async (policyId, depositAmount, policyData = null) => {
  try {
    console.log('💰 Depositing coverage for policy:', policyId);
    
    
    const { ContractExecuteTransaction, ContractId, ContractFunctionParameters, Hbar } = await import('@hashgraph/sdk');
    
    
    if (!isConnected()) {
      throw new Error('HashPack wallet not connected');
    }

    const accountId = getCurrentAccountId();
    
    
    const configResponse = await fetch('/api/policies/hedera/config', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    const config = await configResponse.json();
    
    if (!config.success || !config.data.POLICY_ESCROW_CONTRACT_ID) {
      throw new Error('Escrow contract not configured');
    }

    const escrowContractId = config.data.POLICY_ESCROW_CONTRACT_ID;
    
    console.log('📋 Deposit parameters:');
    console.log('Policy ID:', policyId);
    console.log('Deposit Amount:', depositAmount, 'HBAR');
    console.log('Escrow Contract:', escrowContractId);
    console.log('Account ID:', accountId);
    
    
    const contractExecuteTx = new ContractExecuteTransaction()
      .setContractId(ContractId.fromString(escrowContractId))
      .setFunction('depositCoverage', new ContractFunctionParameters()
        .addString(policyId)
      )
      .setPayableAmount(new Hbar(depositAmount))
      .setGas(300000)
      .setMaxTransactionFee(new Hbar(5));

    
    const result = await signAndExecuteTransaction(contractExecuteTx, accountId);
    
    console.log('✅ Coverage deposited successfully:', result.transactionId);
    
    
    const verifyResponse = await fetch('/api/policies/verify-deposit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({
        policyId,
        depositTxId: result.transactionId,
        policyData: policyData
      })
    });

    const verifyResult = await verifyResponse.json();
    
    return {
      success: true,
      transactionId: result.transactionId,
      verified: verifyResult.success,
      message: verifyResult.success 
        ? 'Coverage deposited and verified successfully. Policy is now funded and available for purchase.'
        : 'Coverage deposited but verification pending. Please try again in a few moments.'
    };

  } catch (error) {
    console.error('❌ depositCoverage failed:', error);
    throw error;
  }
};

 
export const payPremium = async (policyId, premiumAmount) => {
  try {
    console.log('💳 Paying premium for policy:', policyId);
    
    
    const { ContractExecuteTransaction, ContractId, ContractFunctionParameters, Hbar } = await import('@hashgraph/sdk');
    
    
    if (!isConnected()) {
      throw new Error('HashPack wallet not connected');
    }

    const accountId = getCurrentAccountId();
    
    
    const configResponse = await fetch('/api/policies/hedera/config', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    const config = await configResponse.json();
    
    if (!config.success || !config.data.POLICY_ESCROW_CONTRACT_ID) {
      throw new Error('Escrow contract not configured');
    }

    const escrowContractId = config.data.POLICY_ESCROW_CONTRACT_ID;
    
    
    const contractExecuteTx = new ContractExecuteTransaction()
      .setContractId(ContractId.fromString(escrowContractId))
      .setFunction('payPremium', new ContractFunctionParameters()
        .addString(policyId)
      )
      .setPayableAmount(new Hbar(premiumAmount))
      .setGas(300000)
      .setMaxTransactionFee(new Hbar(5));

    
    const result = await signAndExecuteTransaction(contractExecuteTx, accountId);
    
    console.log('✅ Premium paid successfully:', result.transactionId);
    
    
    const mintResponse = await fetch('/api/policies/mint-nft', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({
        policyId,
        paymentTxId: result.transactionId,
        farmerAccountId: accountId
      })
    });

    const mintResult = await mintResponse.json();
    
    return {
      success: true,
      transactionId: result.transactionId,
      nftMinted: mintResult.success,
      nftDetails: mintResult.success ? mintResult.data.nft : null,
      message: mintResult.success 
        ? `Premium paid successfully. NFT #${mintResult.data.nft.serialNumber} minted to your account.`
        : 'Premium paid but NFT minting failed. Please contact support.'
    };

  } catch (error) {
    console.error('❌ payPremium failed:', error);
    throw error;
  }
};

 
export const withdrawDeposits = async () => {
  try {
    console.log('💸 Withdrawing deposits...');
    
    
    const { ContractExecuteTransaction, ContractId, Hbar } = await import('@hashgraph/sdk');
    
    
    if (!isConnected()) {
      throw new Error('HashPack wallet not connected');
    }

    const accountId = getCurrentAccountId();
    
    
    const configResponse = await fetch('/api/policies/hedera/config', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    const config = await configResponse.json();
    
    if (!config.success || !config.data.POLICY_ESCROW_CONTRACT_ID) {
      throw new Error('Escrow contract not configured');
    }

    const escrowContractId = config.data.POLICY_ESCROW_CONTRACT_ID;
    
    
    const contractExecuteTx = new ContractExecuteTransaction()
      .setContractId(ContractId.fromString(escrowContractId))
      .setFunction('withdrawDeposits')
      .setGas(300000)
      .setMaxTransactionFee(new Hbar(5));

    
    const result = await signAndExecuteTransaction(contractExecuteTx, accountId);
    
    console.log('✅ Deposits withdrawn successfully:', result.transactionId);
    
    return {
      success: true,
      transactionId: result.transactionId,
      message: 'Deposits withdrawn successfully.'
    };

  } catch (error) {
    console.error('❌ withdrawDeposits failed:', error);
    throw error;
  }
};

 
export const withdrawPremiums = async () => {
  try {
    console.log('💸 Withdrawing premiums...');
    
    
    const { ContractExecuteTransaction, ContractId, Hbar } = await import('@hashgraph/sdk');
    
    
    if (!isConnected()) {
      throw new Error('HashPack wallet not connected');
    }

    const accountId = getCurrentAccountId();
    
    
    const configResponse = await fetch('/api/policies/hedera/config', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    const config = await configResponse.json();
    
    if (!config.success || !config.data.POLICY_ESCROW_CONTRACT_ID) {
      throw new Error('Escrow contract not configured');
    }

    const escrowContractId = config.data.POLICY_ESCROW_CONTRACT_ID;
    
    
    const contractExecuteTx = new ContractExecuteTransaction()
      .setContractId(ContractId.fromString(escrowContractId))
      .setFunction('withdrawPremiums')
      .setGas(300000)
      .setMaxTransactionFee(new Hbar(5));

    
    const result = await signAndExecuteTransaction(contractExecuteTx, accountId);
    
    console.log('✅ Premiums withdrawn successfully:', result.transactionId);
    
    return {
      success: true,
      transactionId: result.transactionId,
      message: 'Premiums withdrawn successfully.'
    };

  } catch (error) {
    console.error('❌ withdrawPremiums failed:', error);
    throw error;
  }
};

 
export const withdrawCoverageForPolicy = async (policyId) => {
  try {
    console.log('💸 Withdrawing coverage for policy:', policyId);
    const { ContractExecuteTransaction, ContractId, ContractFunctionParameters, Hbar } = await import('@hashgraph/sdk');

    if (!isConnected()) {
      throw new Error('HashPack wallet not connected');
    }

    const accountId = getCurrentAccountId();

    const configResponse = await fetch('/api/policies/hedera/config', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    const config = await configResponse.json();
    if (!config.success || !config.data.POLICY_ESCROW_CONTRACT_ID) {
      throw new Error('Escrow contract not configured');
    }

    const escrowContractId = config.data.POLICY_ESCROW_CONTRACT_ID;

    const contractExecuteTx = new ContractExecuteTransaction()
      .setContractId(ContractId.fromString(escrowContractId))
      .setFunction('withdrawCoverageForPolicy', new ContractFunctionParameters().addString(policyId))
      .setGas(500000)
      .setMaxTransactionFee(new Hbar(5));

    const result = await signAndExecuteTransaction(contractExecuteTx, accountId);
    console.log('✅ Coverage withdrawn for policy:', policyId, result.transactionId);
    return { success: true, transactionId: result.transactionId };
  } catch (error) {
    console.error('❌ withdrawCoverageForPolicy failed:', error);
    throw error;
  }
};
