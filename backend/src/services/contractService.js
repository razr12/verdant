const {
  Client,
  AccountId,
  PrivateKey,
  ContractExecuteTransaction,
  ContractCallQuery,
  Hbar,
  ContractFunctionParameters
} = require('@hashgraph/sdk');
const logger = require('../utils/logger');

class ContractService {
  constructor() {
    this.config = {
      network: process.env.HEDERA_NETWORK || 'testnet',
      operatorId: process.env.HEDERA_OPERATOR_ID || process.env.HEDERA_ACCOUNT_ID,
      operatorKey: process.env.HEDERA_OPERATOR_KEY || process.env.HEDERA_PRIVATE_KEY || process.env.HEX_PRIVATE_KEY,
      policyManagerContractId: process.env.POLICY_MANAGER_CONTRACT_ID
    };

    logger.info('🔍 ContractService config:', {
      network: this.config.network,
      operatorId: this.config.operatorId,
      hasOperatorKey: !!this.config.operatorKey,
      keySource: process.env.HEDERA_OPERATOR_KEY ? 'HEDERA_OPERATOR_KEY' : 
                 process.env.HEDERA_PRIVATE_KEY ? 'HEDERA_PRIVATE_KEY' : 
                 process.env.HEX_PRIVATE_KEY ? 'HEX_PRIVATE_KEY' : 'none',
      contractId: this.config.policyManagerContractId
    });

    this.initializeClient();
  }

  initializeClient() {
    try {
      if (!this.config.operatorId || !this.config.operatorKey) {
        throw new Error('HEDERA_OPERATOR_ID and HEDERA_OPERATOR_KEY must be set');
      }

      if (this.config.network === 'mainnet') {
        this.client = Client.forMainnet();
      } else if (this.config.network === 'previewnet') {
        this.client = Client.forPreviewnet();
      } else {
        this.client = Client.forTestnet();
      }

      try {
        this.client.setOperator(
          AccountId.fromString(this.config.operatorId),
          PrivateKey.fromString(this.config.operatorKey)
        );
      } catch (keyError) {
        logger.error('❌ Invalid private key format:', keyError.message);
        throw new Error(`Invalid Hedera private key format: ${keyError.message}`);
      }

      logger.info(`✅ Contract service initialized for ${this.config.network}`);
    } catch (error) {
      logger.error('❌ Failed to initialize contract service:', error);
      throw error;
    }
  }

  
  async createPolicyAndDeposit({
    policyId,
    coverageAmount,
    premiumAmount,
    maxSupply,
    metadata,
    insurerAccountId,
    insurerPrivateKey
  }) {
    try {
      logger.info(`🏗️ Creating policy ${policyId} with coverage ${coverageAmount} HBAR`);

      
      const coverageAmountTinybars = Math.floor(coverageAmount * 100000000);
      const premiumAmountTinybars = Math.floor(premiumAmount * 100000000);
      const totalDepositTinybars = coverageAmountTinybars * maxSupply;

      
      const insurerClient = this.client.setOperator(
        AccountId.fromString(insurerAccountId),
        PrivateKey.fromString(insurerPrivateKey)
      );

      
      const functionParameters = new ContractFunctionParameters()
        .addString(policyId)
        .addUint256(coverageAmountTinybars)
        .addUint256(premiumAmountTinybars)
        .addUint256(maxSupply)
        .addString(JSON.stringify(metadata));

      
      const contractExecuteTx = new ContractExecuteTransaction()
        .setContractId(this.config.policyManagerContractId)
        .setGas(500000)
        .setPayableAmount(Hbar.fromTinybars(totalDepositTinybars))
        .setFunction('createPolicyAndDeposit', functionParameters)
        .setMaxTransactionFee(new Hbar(5));

      const response = await contractExecuteTx.execute(insurerClient);
      const receipt = await response.getReceipt(insurerClient);

      if (receipt.status.toString() !== 'SUCCESS') {
        throw new Error(`Contract execution failed: ${receipt.status}`);
      }

      logger.info(`✅ Policy ${policyId} created successfully`);

      return {
        success: true,
        transactionId: response.transactionId.toString(),
        policyId,
        contractId: this.config.policyManagerContractId,
        totalDeposit: totalDepositTinybars,
        receipt
      };

    } catch (error) {
      logger.error(`❌ Failed to create policy ${policyId}:`, error);
      throw error;
    }
  }

  
  async purchasePolicy({
    policyId,
    farmerAccountId,
    farmerPrivateKey
  }) {
    try {
      logger.info(`🛒 Farmer ${farmerAccountId} purchasing policy ${policyId}`);

      
      const policyInfo = await this.getPolicy(policyId);
      if (!policyInfo) {
        throw new Error(`Policy ${policyId} not found`);
      }

      const premiumAmount = policyInfo.premiumAmount;

      
      const farmerClient = this.client.setOperator(
        AccountId.fromString(farmerAccountId),
        PrivateKey.fromString(farmerPrivateKey)
      );

      
      const functionParameters = new ContractFunctionParameters()
        .addString(policyId);

      
      const contractExecuteTx = new ContractExecuteTransaction()
        .setContractId(this.config.policyManagerContractId)
        .setGas(300000)
        .setPayableAmount(Hbar.fromTinybars(premiumAmount))
        .setFunction('purchasePolicy', functionParameters)
        .setMaxTransactionFee(new Hbar(3));

      const response = await contractExecuteTx.execute(farmerClient);
      const receipt = await response.getReceipt(farmerClient);

      if (receipt.status.toString() !== 'SUCCESS') {
        throw new Error(`Contract execution failed: ${receipt.status}`);
      }

      logger.info(`✅ Policy ${policyId} purchased by ${farmerAccountId}`);

      return {
        success: true,
        transactionId: response.transactionId.toString(),
        policyId,
        farmerAccountId,
        premiumPaid: premiumAmount,
        receipt
      };

    } catch (error) {
      logger.error(`❌ Failed to purchase policy ${policyId}:`, error);
      throw error;
    }
  }

  
  async getPolicy(policyId) {
    try {
      logger.info(`🔍 Getting policy info for ${policyId}`);

      const functionParameters = new ContractFunctionParameters()
        .addString(policyId);

      const contractCallQuery = new ContractCallQuery()
        .setContractId(this.config.policyManagerContractId)
        .setGas(50000)
        .setFunction('getPolicy', functionParameters)
        .setMaxQueryPayment(new Hbar(1));

      const result = await contractCallQuery.execute(this.client);

      
      const policyData = {
        policyId: result.getString(0),
        insurer: result.getAddress(1),
        coverageAmount: result.getUint256(2),
        premiumAmount: result.getUint256(3),
        maxSupply: result.getUint256(4),
        currentSupply: result.getUint256(5),
        tokenId: result.getAddress(6),
        metadataFileId: result.getString(7),
        isActive: result.getBool(8),
        createdAt: result.getUint256(9)
      };

      logger.info(`✅ Retrieved policy info for ${policyId}`);
      return policyData;

    } catch (error) {
      logger.error(`❌ Failed to get policy ${policyId}:`, error);
      return null;
    }
  }

  
  async getInsurerPolicies(insurerAccountId) {
    try {
      logger.info(`📋 Getting policies for insurer ${insurerAccountId}`);

      const functionParameters = new ContractFunctionParameters()
        .addAddress(insurerAccountId);

      const contractCallQuery = new ContractCallQuery()
        .setContractId(this.config.policyManagerContractId)
        .setGas(100000)
        .setFunction('getInsurerPolicies', functionParameters)
        .setMaxQueryPayment(new Hbar(1));

      const result = await contractCallQuery.execute(this.client);
      const policyIds = result.getStringArray(0);

      logger.info(`✅ Retrieved ${policyIds.length} policies for insurer ${insurerAccountId}`);
      return policyIds;

    } catch (error) {
      logger.error(`❌ Failed to get insurer policies:`, error);
      return [];
    }
  }

  
  async getFarmerPolicies(farmerAccountId) {
    try {
      logger.info(`📋 Getting policies for farmer ${farmerAccountId}`);

      const functionParameters = new ContractFunctionParameters()
        .addAddress(farmerAccountId);

      const contractCallQuery = new ContractCallQuery()
        .setContractId(this.config.policyManagerContractId)
        .setGas(100000)
        .setFunction('getFarmerPolicies', functionParameters)
        .setMaxQueryPayment(new Hbar(1));

      const result = await contractCallQuery.execute(this.client);
      const policyIds = result.getStringArray(0);

      logger.info(`✅ Retrieved ${policyIds.length} policies for farmer ${farmerAccountId}`);
      return policyIds;

    } catch (error) {
      logger.error(`❌ Failed to get farmer policies:`, error);
      return [];
    }
  }

  
  async processClaim({
    policyId,
    farmerAccountId,
    payoutAmount,
    adminPrivateKey
  }) {
    try {
      logger.info(`💰 Processing claim for policy ${policyId}, payout: ${payoutAmount}`);

      const payoutAmountTinybars = Math.floor(payoutAmount * 100000000);

      
      const adminClient = this.client.setOperator(
        AccountId.fromString(this.config.operatorId),
        PrivateKey.fromString(adminPrivateKey || this.config.operatorKey)
      );

      const functionParameters = new ContractFunctionParameters()
        .addString(policyId)
        .addAddress(farmerAccountId)
        .addUint256(payoutAmountTinybars);

      const contractExecuteTx = new ContractExecuteTransaction()
        .setContractId(this.config.policyManagerContractId)
        .setGas(200000)
        .setFunction('processClaim', functionParameters)
        .setMaxTransactionFee(new Hbar(2));

      const response = await contractExecuteTx.execute(adminClient);
      const receipt = await response.getReceipt(adminClient);

      if (receipt.status.toString() !== 'SUCCESS') {
        throw new Error(`Contract execution failed: ${receipt.status}`);
      }

      logger.info(`✅ Claim processed for policy ${policyId}`);

      return {
        success: true,
        transactionId: response.transactionId.toString(),
        policyId,
        farmerAccountId,
        payoutAmount: payoutAmountTinybars,
        receipt
      };

    } catch (error) {
      logger.error(`❌ Failed to process claim for policy ${policyId}:`, error);
      throw error;
    }
  }

  
  async getContractBalance() {
    try {
      const contractCallQuery = new ContractCallQuery()
        .setContractId(this.config.policyManagerContractId)
        .setGas(30000)
        .setFunction('getContractBalance')
        .setMaxQueryPayment(new Hbar(1));

      const result = await contractCallQuery.execute(this.client);
      const balance = result.getUint256(0);

      logger.info(`💰 Contract balance: ${balance} tinybars`);
      return balance;

    } catch (error) {
      logger.error('❌ Failed to get contract balance:', error);
      return 0;
    }
  }

  
  async healthCheck() {
    try {
      const balance = await this.getContractBalance();
      
      return {
        network: this.config.network,
        contractId: this.config.policyManagerContractId,
        operatorId: this.config.operatorId,
        contractBalance: balance,
        status: 'healthy',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error('❌ Health check failed:', error);
      return {
        network: this.config.network,
        contractId: this.config.policyManagerContractId,
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }
}

module.exports = new ContractService();
