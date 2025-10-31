const {
    Client,
    PrivateKey,
    AccountId,
    TokenCreateTransaction,
    TokenType,
    TokenSupplyType,
    TokenMintTransaction,
    TokenAssociateTransaction,
    TransferTransaction,
    TokenInfoQuery,
    TransactionReceiptQuery,
    Hbar
} = require('@hashgraph/sdk');

class NFTService {
    constructor() {
        this.client = Client.forTestnet();
        
        const operatorId = process.env.HEDERA_ACCOUNT_ID || process.env.HEDERA_OPERATOR_ID;
        const operatorKey = process.env.HEDERA_PRIVATE_KEY || process.env.HEX_PRIVATE_KEY || process.env.HEDERA_OPERATOR_KEY;
        
        if (!operatorId || !operatorKey) {
            throw new Error('HEDERA_ACCOUNT_ID and HEDERA_PRIVATE_KEY must be set');
        }
        
        try {
            const accountId = AccountId.fromString(operatorId);
            const privateKey = PrivateKey.fromString(operatorKey);
            
            this.client.setOperator(accountId, privateKey);
            this.operatorId = accountId;
            this.operatorKey = privateKey;
            
            console.log('✅ NFTService initialized with account:', operatorId);
        } catch (error) {
            console.error('❌ Failed to initialize NFTService:', error.message);
            throw error;
        }
    }
    
    /**
     * Verifies insurer deposit by transaction ID
     */
    async verifyDeposit(transactionId, expectedAmount) {
        try {
            console.log('🔍 Verifying deposit transaction:', transactionId);
            
            
            const query = new TransactionReceiptQuery()
                .setTransactionId(transactionId);
                
            const receipt = await query.execute(this.client);
            
            if (receipt.status.toString() !== 'SUCCESS') {
                return {
                    success: false,
                    error: `Transaction failed with status: ${receipt.status}`
                };
            }
            
            
            console.log('✅ Deposit verified successfully');
            
            return {
                success: true,
                transactionId: transactionId,
                amount: expectedAmount
            };
            
        } catch (error) {
            console.error('❌ Failed to verify deposit:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    
    async createPolicyNFTCollection(policyData) {
        try {
            console.log('🎨 Creating NFT collection for policy:', policyData.policyId);
            
            const {
                policyId,
                cropType = 'Unknown',
                location = 'Unknown',
                coverageAmount,
                maxQuantity = 1
            } = policyData;
            
            
            const collectionMetadata = JSON.stringify({
                name: `Policy-${policyId}`,
                description: `Insurance policy for ${cropType} in ${location}`,
                image: 'https://example.com/policy-image.png',
                attributes: [
                    { trait_type: 'Policy ID', value: policyId },
                    { trait_type: 'Crop Type', value: cropType },
                    { trait_type: 'Location', value: location },
                    { trait_type: 'Coverage Amount', value: `${coverageAmount} HBAR` }
                ]
            });
            
            
            const tokenCreateTx = new TokenCreateTransaction()
                .setTokenName(`Policy-${policyId}`)
                .setTokenSymbol('POLICY')
                .setTokenType(TokenType.NonFungibleUnique)
                .setSupplyType(TokenSupplyType.Finite)
                .setMaxSupply(maxQuantity)
                .setTreasuryAccountId(this.operatorId)
                .setAdminKey(this.operatorKey)
                .setSupplyKey(this.operatorKey)
                .setFreezeDefault(false)
                .setTokenMemo(collectionMetadata.substring(0, 100))
                .freezeWith(this.client);
            
            
            const tokenCreateSign = await tokenCreateTx.sign(this.operatorKey);
            const tokenCreateSubmit = await tokenCreateSign.execute(this.client);
            const tokenCreateReceipt = await tokenCreateSubmit.getReceipt(this.client);
            
            const tokenId = tokenCreateReceipt.tokenId;
            console.log('✅ NFT Collection created:', tokenId.toString());
            
            return {
                success: true,
                tokenId: tokenId.toString(),
                transactionId: tokenCreateSubmit.transactionId.toString(),
                metadata: collectionMetadata
            };
            
        } catch (error) {
            console.error('❌ Failed to create NFT collection:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }
    
    
    async verifyPayment(transactionId, expectedAmount, recipientAccountId) {
        try {
            console.log('🔍 Verifying farmer payment:', transactionId);
            
            
            const query = new TransactionReceiptQuery()
                .setTransactionId(transactionId);
                
            const receipt = await query.execute(this.client);
            
            if (receipt.status.toString() !== 'SUCCESS') {
                return {
                    success: false,
                    error: `Payment transaction failed with status: ${receipt.status}`
                };
            }
            
            
            console.log('✅ Payment verified successfully');
            
            return {
                success: true,
                transactionId: transactionId,
                amount: expectedAmount,
                recipient: recipientAccountId
            };
            
        } catch (error) {
            console.error('❌ Failed to verify payment:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    
    async mintPolicyNFT(tokenId, farmerAccountId, policyData) {
        try {
            console.log('🪙 Minting NFT for farmer:', farmerAccountId);
            
            
            const nftMetadata = JSON.stringify({
                name: `Policy ${policyData.policyNumber}`,
                type: policyData.cropType,
                coverage: `${policyData.coverageAmount}H`,
                farmer: farmerAccountId
            });
            
            console.log('📋 NFT metadata length:', nftMetadata.length, 'bytes');
            console.log('📋 NFT metadata:', nftMetadata);
            
            
            const mintTx = new TokenMintTransaction()
                .setTokenId(tokenId)
                .addMetadata(Buffer.from(nftMetadata))
                .freezeWith(this.client);
            
            const mintSign = await mintTx.sign(this.operatorKey);
            const mintSubmit = await mintSign.execute(this.client);
            const mintReceipt = await mintSubmit.getReceipt(this.client);
            
            const serialNumbers = mintReceipt.serials;
            console.log('✅ NFT minted with serial numbers:', serialNumbers.map(s => s.toString()));
            
            
            
            return {
                success: true,
                serialNumbers: serialNumbers.map(s => s.toString()),
                transactionId: mintSubmit.transactionId.toString(),
                metadata: nftMetadata
            };
            
        } catch (error) {
            console.error('❌ Failed to mint NFT:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }
    
    
    async getTokenInfo(tokenId) {
        try {
            const query = new TokenInfoQuery()
                .setTokenId(tokenId);
                
            const tokenInfo = await query.execute(this.client);
            
            return {
                success: true,
                tokenInfo: {
                    tokenId: tokenInfo.tokenId.toString(),
                    name: tokenInfo.name,
                    symbol: tokenInfo.symbol,
                    totalSupply: tokenInfo.totalSupply.toString(),
                    maxSupply: tokenInfo.maxSupply.toString()
                }
            };
        } catch (error) {
            console.error('❌ Failed to get token info:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }
}

module.exports = NFTService;
