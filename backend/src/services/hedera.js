const {
  Client,
  AccountId,
  PrivateKey,
  TokenCreateTransaction,
  TokenMintTransaction,
  TokenTransferTransaction,
  TopicCreateTransaction,
  TopicMessageSubmitTransaction,
  TopicMessageQuery,
  Hbar,
  Status,
  AccountBalanceQuery,
  TokenInfoQuery,
  TopicInfoQuery
} = require('@hashgraph/sdk');
const { prisma } = require('../lib/prisma');
const logger = require('../utils/logger');

class HederaService {
  constructor() {
    const network = process.env.HEDERA_NETWORK || 'testnet';
    const operatorId = process.env.HEDERA_OPERATOR_ID || process.env.HEDERA_ACCOUNT_ID;
    const operatorKey = process.env.HEDERA_OPERATOR_KEY || process.env.HEDERA_PRIVATE_KEY || process.env.HEX_PRIVATE_KEY;

    if (!operatorId || !operatorKey) {
      throw new Error('HEDERA_ACCOUNT_ID and HEDERA_PRIVATE_KEY (or HEX_PRIVATE_KEY) must be set');
    }

    this.client = network === 'mainnet' ? Client.forMainnet() : network === 'previewnet' ? Client.forPreviewnet() : Client.forTestnet();
    
    try {
      this.client.setOperator(AccountId.fromString(operatorId), PrivateKey.fromString(operatorKey));
    } catch (error) {
      logger.error(`Failed to initialize Hedera client: ${error.message}`);
      throw new Error(`Invalid Hedera credentials: ${error.message}`);
    }
    
    this.network = network;
    this.operatorId = operatorId;
    logger.info(`Hedera client initialized for ${network}`);
  }

  async logTx(type, txId, accountId, description, amount = new Hbar(0), tokenId, topicId, contractId) {
    try {
      await prisma.hederaTransaction.create({
        data: {
          transactionId: txId,
          type,
          status: 'SUCCESS',
          network: this.network,
          accountId,
          description,
          amount: BigInt(amount.toTinybars ? amount.toTinybars() : 0),
          currency: 'HBAR',
          tokenId,
          topicId,
          contractId
        }
      });
    } catch (e) {
      logger.error({ msg: 'Failed to log Hedera tx', err: e.message });
    }
  }

  async createTopic(memo) {
    const tx = await new TopicCreateTransaction().setTopicMemo(memo).setMaxTransactionFee(new Hbar(1)).execute(this.client);
    const receipt = await tx.getReceipt(this.client);
    if (!receipt.topicId) throw new Error('Topic creation failed');
    await this.logTx('TOPIC_CREATE', tx.transactionId.toString(), this.operatorId, `Create topic: ${memo}`, new Hbar(0), undefined, receipt.topicId.toString());
    return receipt.topicId.toString();
  }

  async submitTopicMessage(topicId, message) {
    const tx = await new TopicMessageSubmitTransaction().setTopicId(topicId).setMessage(typeof message === 'string' ? message : JSON.stringify(message)).setMaxTransactionFee(new Hbar(1)).execute(this.client);
    const receipt = await tx.getReceipt(this.client);
    if (receipt.status !== Status.Success) throw new Error('Topic message failed');
    await this.logTx('TOPIC_MESSAGE', tx.transactionId.toString(), this.operatorId, `Submit message to ${topicId}`);
    return true;
  }

  async getTopicMessages(topicId) {
    const q = new TopicMessageQuery().setTopicId(topicId);
    const messages = [];
    for await (const m of q) {
      messages.push(Buffer.from(m.contents).toString());
    }
    return messages;
  }

  async getTokenInfo(tokenId) {
    const info = await new TokenInfoQuery().setTokenId(tokenId).execute(this.client);
    return {
      tokenId: info.tokenId.toString(),
      name: info.name,
      symbol: info.symbol,
      decimals: info.decimals,
      totalSupply: info.totalSupply.toNumber(),
      treasuryAccountId: info.treasuryAccountId.toString()
    };
  }

  async createToken({ name, symbol, decimals = 2, initialSupply = 0, treasuryAccountId }) {
    const tx = await new TokenCreateTransaction()
      .setTokenName(name)
      .setTokenSymbol(symbol)
      .setDecimals(decimals)
      .setInitialSupply(initialSupply)
      .setTreasuryAccountId(treasuryAccountId)
      .setMaxTransactionFee(new Hbar(5))
      .execute(this.client);
    const receipt = await tx.getReceipt(this.client);
    if (!receipt.tokenId) throw new Error('Token creation failed');
    await this.logTx('TOKEN_CREATE', tx.transactionId.toString(), this.operatorId, `Create token ${name} (${symbol})`);
    return receipt.tokenId.toString();
  }

  async transferToken({ tokenId, fromAccountId, toAccountId, amount }) {
    const tx = await new TokenTransferTransaction()
      .addTokenTransfer(tokenId, AccountId.fromString(fromAccountId), -amount)
      .addTokenTransfer(tokenId, AccountId.fromString(toAccountId), amount)
      .setMaxTransactionFee(new Hbar(5))
      .execute(this.client);
    const receipt = await tx.getReceipt(this.client);
    if (receipt.status !== Status.Success) throw new Error('Token transfer failed');
    await this.logTx('TOKEN_TRANSFER', tx.transactionId.toString(), fromAccountId, `Transfer ${amount} ${tokenId} to ${toAccountId}`);
    return true;
  }
}

module.exports = new HederaService();


