const path = require('path');
require('dotenv').config();

const {
  Client,
  AccountId,
  PrivateKey,
  ContractCreateFlow,
  ContractExecuteTransaction,
  ContractCallQuery,
  Hbar,
  ContractFunctionParameters
} = require('@hashgraph/sdk');
const fs = require('fs');

class ContractDeployer {
  constructor() {
    
    const network = process.env.HEDERA_NETWORK || 'testnet';
    const operatorId = process.env.HEDERA_OPERATOR_ID || process.env.HEDERA_ACCOUNT_ID;
    const operatorKey = process.env.HEDERA_OPERATOR_KEY || process.env.HEDERA_PRIVATE_KEY || process.env.HEX_PRIVATE_KEY;

    console.log('🔍 Debug environment variables:');
    console.log('HEDERA_NETWORK:', process.env.HEDERA_NETWORK);
    console.log('HEDERA_OPERATOR_ID:', process.env.HEDERA_OPERATOR_ID);
    console.log('HEDERA_ACCOUNT_ID:', process.env.HEDERA_ACCOUNT_ID);
    console.log('HEDERA_OPERATOR_KEY exists:', !!process.env.HEDERA_OPERATOR_KEY);
    console.log('HEDERA_PRIVATE_KEY exists:', !!process.env.HEDERA_PRIVATE_KEY);
    console.log('HEX_PRIVATE_KEY exists:', !!process.env.HEX_PRIVATE_KEY);
    console.log('Final operatorId:', operatorId);
    console.log('Final operatorKey exists:', !!operatorKey);

    if (!operatorId || !operatorKey) {
      throw new Error('HEDERA_OPERATOR_ID/HEDERA_ACCOUNT_ID and HEDERA_OPERATOR_KEY/HEDERA_PRIVATE_KEY must be set in .env');
    }

    this.client = network === 'mainnet' 
      ? Client.forMainnet() 
      : network === 'previewnet' 
        ? Client.forPreviewnet() 
        : Client.forTestnet();

    this.client.setOperator(
      AccountId.fromString(operatorId),
      PrivateKey.fromString(operatorKey)
    );

    this.network = network;
    this.operatorId = operatorId;
    
    console.log(`🌐 Initialized Hedera client for ${network}`);
    console.log(`👤 Operator: ${operatorId}`);
  }

  
  async compileContract(contractPath) {
    console.log(`🔨 Compiling contract: ${contractPath}`);
    
    
    const contractName = path.basename(contractPath, '.sol');
    const foundryJsonFile = path.join(__dirname, '..', 'out', `${contractName}.sol`, `${contractName}.json`);
    
    if (!fs.existsSync(foundryJsonFile)) {
      throw new Error(`Foundry JSON file not found: ${foundryJsonFile}. Please compile the contract first with 'forge build'.`);
    }
    
    const contractJson = JSON.parse(fs.readFileSync(foundryJsonFile, 'utf8'));
    const bytecode = contractJson.bytecode.object;
    
    if (!bytecode || bytecode === '0x') {
      throw new Error(`Invalid bytecode in ${foundryJsonFile}`);
    }
    
    console.log(`✅ Contract compiled, bytecode length: ${bytecode.length}`);
    
    return bytecode;
  }


  
  async deployContract(contractPath, constructorParams = []) {
    try {
      console.log(`🚀 Starting deployment of ${contractPath}`);
      
      
      const bytecode = await this.compileContract(contractPath);
      
      
      console.log('🏗️ Deploying contract with bytecode...');
      console.log(`📏 Bytecode size: ${bytecode.length} characters (${Math.round(bytecode.length/2)} bytes)`);
      
      let contractCreateFlow = new ContractCreateFlow()
        .setBytecode(bytecode)
        .setGas(15000000);
      
      if (constructorParams.length > 0) {
        contractCreateFlow = contractCreateFlow.setConstructorParameters(constructorParams);
      }
      
      console.log('⏳ Executing contract creation transaction...');
      const contractCreateResponse = await contractCreateFlow.execute(this.client);
      console.log('✅ Transaction executed, getting receipt...');
      const contractCreateReceipt = await contractCreateResponse.getReceipt(this.client);
      const contractId = contractCreateReceipt.contractId;
      
      console.log(`✅ Contract deployed successfully!`);
      console.log(`📋 Contract ID: ${contractId}`);
      console.log(`🌐 Network: ${this.network}`);
      console.log(`💰 Deployment cost: ~${contractCreateResponse.transactionFee} HBAR`);
      
      return {
        contractId: contractId.toString(),
        transactionId: contractCreateResponse.transactionId.toString(),
        network: this.network
      };
      
    } catch (error) {
      console.error('❌ Deployment failed:', error);
      throw error;
    }
  }

  
  async callContractFunction(contractId, functionName, parameters = [], gas = 100000) {
    console.log(`📞 Calling ${functionName} on contract ${contractId}`);
    
    const contractExecuteTx = new ContractExecuteTransaction()
      .setContractId(contractId)
      .setGas(gas)
      .setFunction(functionName, parameters)
      .setMaxTransactionFee(new Hbar(2));
    
    const contractExecuteResponse = await contractExecuteTx.execute(this.client);
    const contractExecuteReceipt = await contractExecuteResponse.getReceipt(this.client);
    
    console.log(`✅ Function ${functionName} executed successfully`);
    
    return {
      transactionId: contractExecuteResponse.transactionId.toString(),
      receipt: contractExecuteReceipt
    };
  }

  
  async queryContract(contractId, functionName, parameters = []) {
    console.log(`🔍 Querying ${functionName} on contract ${contractId}`);
    
    const contractCallQuery = new ContractCallQuery()
      .setContractId(contractId)
      .setGas(50000)
      .setFunction(functionName, parameters)
      .setMaxQueryPayment(new Hbar(1));
    
    const contractCallResult = await contractCallQuery.execute(this.client);
    
    console.log(`✅ Query ${functionName} completed`);
    
    return contractCallResult;
  }
}

async function main() {
  try {
    const deployer = new ContractDeployer();
    
    
    const contractFile = process.argv[2] || 'PolicyEscrow.sol';
    const contractPath = path.join(__dirname, '..', 'src', contractFile);
    
    console.log(`🎯 Deploying contract: ${contractFile}`);
    
    
    const initialOracle = process.env.INITIAL_ORACLE_EVM_ADDRESS || '0x0000000000000000000000000000000000000000';
    const ctorParams = new ContractFunctionParameters().addAddress(initialOracle);

    const deployResult = await deployer.deployContract(contractPath, ctorParams);
    
    
    const addresses = {
      PolicyEscrow: {
        contractId: deployResult.contractId,
        fileId: deployResult.fileId,
        network: deployResult.network,
        deployedAt: new Date().toISOString(),
        transactionId: deployResult.transactionId
      }
    };
    
    const addressesFile = path.join(__dirname, '..', 'deployed-addresses.json');
    fs.writeFileSync(addressesFile, JSON.stringify(addresses, null, 2));
    
    console.log(`📝 Contract addresses saved to: ${addressesFile}`);
    
    
    const envPath = path.join(__dirname, '..', '..', '.env');
    let envContent = '';
    
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf8');
    }
    
    
    const newEnvVars = [
      `POLICY_ESCROW_CONTRACT_ID=${deployResult.contractId}`,
      `POLICY_ESCROW_FILE_ID=${deployResult.fileId}`,
      `HEDERA_NETWORK=${deployResult.network}`
    ];
    
    newEnvVars.forEach(envVar => {
      const [key] = envVar.split('=');
      const regex = new RegExp(`^${key}=.*$`, 'm');
      
      if (envContent.match(regex)) {
        envContent = envContent.replace(regex, envVar);
      } else {
        envContent += `\n${envVar}`;
      }
    });
    
    fs.writeFileSync(envPath, envContent);
    console.log(`📝 Environment variables updated in .env`);
    
    console.log('\n🎉 Deployment completed successfully!');
    console.log('\n📋 Summary:');
    console.log(`Contract ID: ${deployResult.contractId}`);
    console.log(`Network: ${deployResult.network}`);
    console.log(`File ID: ${deployResult.fileId}`);
    
  } catch (error) {
    console.error('💥 Deployment script failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { ContractDeployer };
