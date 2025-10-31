const {
  Client,
  AccountId,
  PrivateKey,
  TokenCreateTransaction,
  TokenMintTransaction,
  TokenTransferTransaction,
  TokenBurnTransaction,
  TopicCreateTransaction,
  TopicMessageSubmitTransaction,
  TopicMessageQuery,
  ContractCreateFlow,
  ContractExecuteTransaction,
  ContractCallQuery,
  FileCreateTransaction,
  FileAppendTransaction,
  FileInfoQuery,
  FileContentsQuery,
  Hbar,
  Status,
  TransactionReceiptQuery,
  AccountBalanceQuery,
  TokenInfoQuery,
  TokenBalanceQuery,
  ContractInfoQuery,
  TopicInfoQuery
} = require('@hashgraph/sdk');

 
const TransactionType = {
  TOKEN_CREATE: 'token_create',
  TOKEN_TRANSFER: 'token_transfer',
  TOKEN_MINT: 'token_mint',
  TOKEN_BURN: 'token_burn',
  CONTRACT_CREATE: 'contract_create',
  CONTRACT_EXECUTE: 'contract_execute',
  TOPIC_CREATE: 'topic_create',
  TOPIC_MESSAGE: 'topic_message',
  FILE_CREATE: 'file_create',
  FILE_APPEND: 'file_append',
  ACCOUNT_CREATE: 'account_create',
  ACCOUNT_UPDATE: 'account_update'
};

const TransactionStatus = {
  PENDING: 'pending',
  SUCCESS: 'success',
  FAILED: 'failed',
  EXPIRED: 'expired'
};

const NetworkType = {
  MAINNET: 'mainnet',
  TESTNET: 'testnet',
  PREVIEWNET: 'previewnet'
};

class HederaService {
  constructor() {
    this.config = {
      network: process.env.HEDERA_NETWORK || 'testnet',
      operatorId: process.env.HEDERA_OPERATOR_ID || process.env.HEDERA_ACCOUNT_ID || '',
      operatorKey: process.env.HEDERA_OPERATOR_KEY || process.env.HEDERA_PRIVATE_KEY || process.env.HEX_PRIVATE_KEY || '',
      insuranceTokenId: process.env.INSURANCE_TOKEN_ID,
      insuranceTokenName: process.env.INSURANCE_TOKEN_NAME || 'SmartCropInsurance',
      insuranceTokenSymbol: process.env.INSURANCE_TOKEN_SYMBOL || 'SCI'
    };

    this.initializeClient();
  }

  initializeClient() {
    try {
      if (this.config.network === 'mainnet') {
        this.client = Client.forMainnet();
      } else if (this.config.network === 'previewnet') {
        this.client = Client.forPreviewnet();
      } else {
        this.client = Client.forTestnet();
      }

      this.client.setOperator(
        AccountId.fromString(this.config.operatorId),
        PrivateKey.fromString(this.config.operatorKey)
      );

      console.log(`✅ Hedera client initialized for ${this.config.network}`);
    } catch (error) {
      console.error('❌ Failed to initialize Hedera client:', error);
      throw new Error('Failed to initialize Hedera client');
    }
  }

  
  async getAccountInfo(accountId) {
    try {
      const query = new AccountBalanceQuery()
        .setAccountId(AccountId.fromString(accountId));

      const balance = await query.execute(this.client);

      const accountInfo = {
        accountId,
        balance: balance.hbars,
        isDeleted: false,
        key: '',
        memo: '',
        autoRenewPeriod: 0,
        proxyAccountId: null,
        expirationTime: new Date()
      };

      return accountInfo;
    } catch (error) {
      console.error('Failed to get account info:', error);
      return null;
    }
  }

  async getAccountBalance(accountId) {
    try {
      const query = new AccountBalanceQuery()
        .setAccountId(AccountId.fromString(accountId));

      const balance = await query.execute(this.client);
      return balance.hbars;
    } catch (error) {
      console.error('Failed to get account balance:', error);
      throw new Error('Failed to get account balance');
    }
  }

  
  async createToken(
    name,
    symbol,
    decimals,
    initialSupply,
    treasuryAccountId,
    adminKey,
    supplyKey,
    freezeKey,
    wipeKey,
    kycKey,
    pauseKey,
    feeScheduleKey
  ) {
    try {
      const transaction = new TokenCreateTransaction()
        .setTokenName(name)
        .setTokenSymbol(symbol)
        .setDecimals(decimals)
        .setInitialSupply(initialSupply)
        .setTreasuryAccountId(AccountId.fromString(treasuryAccountId))
        .setAdminKey(adminKey)
        .setSupplyKey(supplyKey)
        .setFreezeKey(freezeKey)
        .setWipeKey(wipeKey)
        .setKycKey(kycKey)
        .setPauseKey(pauseKey)
        .setFeeScheduleKey(feeScheduleKey)
        .setMaxTransactionFee(new Hbar(100));

      const response = await transaction.execute(this.client);
      const receipt = await response.getReceipt(this.client);
      const tokenId = receipt.tokenId;

      if (!tokenId) {
        throw new Error('Token creation failed - no token ID returned');
      }

      
      await this.logTransaction(
        TransactionType.TOKEN_CREATE,
        response.transactionId.toString(),
        this.config.operatorId,
        `Created token ${name} (${symbol})`,
        new Hbar(0),
        tokenId.toString()
      );

      return tokenId.toString();
    } catch (error) {
      console.error('Failed to create token:', error);
      throw new Error('Failed to create token');
    }
  }

  
  async createFile(contents, keys, memo) {
    try {
      const transaction = new FileCreateTransaction()
        .setContents(contents)
        .setMaxTransactionFee(new Hbar(100));

      if (keys && keys.length > 0) {
        transaction.setKeys(keys);
      }

      if (memo) {
        transaction.setFileMemo(memo);
      }

      const response = await transaction.execute(this.client);
      const receipt = await response.getReceipt(this.client);
      const fileId = receipt.fileId;

      if (!fileId) {
        throw new Error('File creation failed - no file ID returned');
      }

      
      await this.logTransaction(
        TransactionType.FILE_CREATE,
        response.transactionId.toString(),
        this.config.operatorId,
        `Created file: ${memo || 'Policy metadata'}`,
        new Hbar(0),
        undefined,
        undefined,
        undefined,
        fileId.toString()
      );

      return fileId.toString();
    } catch (error) {
      console.error('Failed to create file:', error);
      throw new Error('Failed to create file');
    }
  }

  async createPolicyMetadataFile(metadata) {
    try {
      const metadataJson = JSON.stringify(metadata, null, 2);
      const contents = new TextEncoder().encode(metadataJson);
      
      const fileId = await this.createFile(
        contents,
        undefined,
        `Policy ${metadata.policyId} metadata`
      );

      console.log(`✅ Created policy metadata file: ${fileId}`);
      return fileId;
    } catch (error) {
      console.error('Failed to create policy metadata file:', error);
      
      return null;
    }
  }

  async appendToFile(fileId, contents) {
    try {
      const transaction = new FileAppendTransaction()
        .setFileId(fileId)
        .setContents(contents)
        .setMaxTransactionFee(new Hbar(100));

      const response = await transaction.execute(this.client);
      const receipt = await response.getReceipt(this.client);

      if (receipt.status !== Status.Success) {
        throw new Error(`File append failed with status: ${receipt.status}`);
      }

      
      await this.logTransaction(
        TransactionType.FILE_APPEND,
        response.transactionId.toString(),
        this.config.operatorId,
        `Appended to file ${fileId}`,
        new Hbar(0),
        undefined,
        undefined,
        undefined,
        fileId
      );

      return true;
    } catch (error) {
      console.error('Failed to append to file:', error);
      throw new Error('Failed to append to file');
    }
  }

  async getFileContents(fileId) {
    try {
      const query = new FileContentsQuery()
        .setFileId(fileId);

      const contents = await query.execute(this.client);
      return contents;
    } catch (error) {
      console.error('Failed to get file contents:', error);
      throw new Error('Failed to get file contents');
    }
  }

  async getFileInfo(fileId) {
    try {
      const query = new FileInfoQuery()
        .setFileId(fileId);

      const fileInfo = await query.execute(this.client);

      return {
        fileId: fileInfo.fileId.toString(),
        size: fileInfo.size.toNumber(),
        expirationTime: fileInfo.expirationTime,
        isDeleted: fileInfo.isDeleted,
        keys: fileInfo.keys?.map(key => key.toString()) || [],
        memo: fileInfo.fileMemo
      };
    } catch (error) {
      console.error('Failed to get file info:', error);
      return null;
    }
  }

  
  async createTopic(memo, adminKey, submitKey) {
    try {
      const transaction = new TopicCreateTransaction()
        .setTopicMemo(memo)
        .setMaxTransactionFee(new Hbar(100));

      if (adminKey) {
        transaction.setAdminKey(adminKey);
      }

      if (submitKey) {
        transaction.setSubmitKey(submitKey);
      }

      const response = await transaction.execute(this.client);
      const receipt = await response.getReceipt(this.client);
      const topicId = receipt.topicId;

      if (!topicId) {
        throw new Error('Topic creation failed - no topic ID returned');
      }

      
      await this.logTransaction(
        TransactionType.TOPIC_CREATE,
        response.transactionId.toString(),
        this.config.operatorId,
        `Created topic: ${memo}`,
        new Hbar(0),
        undefined,
        topicId.toString()
      );

      return topicId.toString();
    } catch (error) {
      console.error('Failed to create topic:', error);
      throw new Error('Failed to create topic');
    }
  }

  async submitTopicMessage(topicId, message) {
    try {
      const tx = new TopicMessageSubmitTransaction()
        .setTopicId(topicId)
        .setMessage(typeof message === 'string' ? message : JSON.stringify(message))
        .setMaxTransactionFee(new Hbar(10));

      const res = await tx.execute(this.client);
      const receipt = await res.getReceipt(this.client);

      if (receipt.status !== Status.Success) {
        throw new Error(`Topic message failed with status: ${receipt.status}`);
      }

      await this.logTransaction(
        TransactionType.TOPIC_MESSAGE,
        res.transactionId.toString(),
        this.config.operatorId,
        `Submitted topic message to ${topicId}`,
        new Hbar(0),
        undefined,
        topicId
      );

      return true;
    } catch (error) {
      console.error('Failed to submit topic message:', error);
      return false;
    }
  }

  
  async deployContract(bytecode, gas, constructorParameters) {
    try {
      const transaction = new ContractCreateFlow()
        .setBytecode(bytecode)
        .setGas(gas)
        .setMaxTransactionFee(new Hbar(100));

      if (constructorParameters) {
        transaction.setConstructorParameters(constructorParameters);
      }

      const response = await transaction.execute(this.client);
      const receipt = await response.getReceipt(this.client);
      const contractId = receipt.contractId;

      if (!contractId) {
        throw new Error('Contract deployment failed - no contract ID returned');
      }

      
      await this.logTransaction(
        TransactionType.CONTRACT_CREATE,
        response.transactionId.toString(),
        this.config.operatorId,
        `Deployed smart contract`,
        new Hbar(0),
        undefined,
        undefined,
        contractId.toString()
      );

      return contractId.toString();
    } catch (error) {
      console.error('Failed to deploy contract:', error);
      throw new Error('Failed to deploy contract');
    }
  }

  async executeContract(contractId, functionName, parameters, gas, privateKey) {
    try {
      const transaction = new ContractExecuteTransaction()
        .setContractId(contractId)
        .setGas(gas)
        .setFunction(functionName, ...parameters)
        .setMaxTransactionFee(new Hbar(100));

      const response = await transaction.execute(this.client);
      const receipt = await response.getReceipt(this.client);

      if (receipt.status !== Status.Success) {
        throw new Error(`Contract execution failed with status: ${receipt.status}`);
      }

      
      await this.logTransaction(
        TransactionType.CONTRACT_EXECUTE,
        response.transactionId.toString(),
        this.config.operatorId,
        `Executed contract function: ${functionName}`,
        new Hbar(0),
        undefined,
        undefined,
        contractId
      );

      return receipt;
    } catch (error) {
      console.error('Failed to execute contract:', error);
      throw new Error('Failed to execute contract');
    }
  }

  
  async logTransaction(type, transactionId, accountId, description, amount, tokenId, topicId, contractId, fileId) {
    try {
      console.log(`📝 Transaction logged: ${type} - ${description} - ${transactionId}`);
      const transactionLog = {
        transactionId,
        type,
        status: TransactionStatus.SUCCESS,
        network: this.config.network,
        accountId,
        description,
        amount: amount.toTinybars(),
        currency: 'HBAR',
        tokenId,
        topicId,
        contractId,
        fileId,
        timestamp: new Date(),
        submittedAt: new Date(),
        confirmedAt: new Date()
      };

      return transactionLog;
    } catch (error) {
      console.error('Failed to log transaction:', error);
    }
  }

  getNetwork() {
    return this.config.network;
  }

  getOperatorId() {
    return this.config.operatorId;
  }

  isInitialized() {
    return !!this.client;
  }
}

module.exports = {
  HederaService,
  TransactionType,
  TransactionStatus,
  NetworkType
};