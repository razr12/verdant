const {
    Client,
    PrivateKey,
    AccountId,
    ContractExecuteTransaction,
    ContractCallQuery,
    ContractFunctionParameters,
    Hbar
} = require('@hashgraph/sdk');

class EscrowService {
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
            
            
            this.escrowContractId = process.env.POLICY_ESCROW_CONTRACT_ID || '0.0.6778735';
            
            console.log('✅ EscrowService initialized with account:', operatorId);
            console.log('🏦 Escrow contract:', this.escrowContractId);
        } catch (error) {
            console.error('❌ Failed to initialize EscrowService:', error.message);
            throw error;
        }
    }
    
    
    async createPolicyInEscrow(policyData) {
        try {
            console.log('🏦 Creating policy in escrow contract:', policyData.policyId);
            
            const {
                policyId,
                coverageAmount,
                premiumAmount,
                maxQuantity,
                startDate,
                endDate,
                insurerAccountId,
                insurerEvmAddress,
                rainfallThreshold,
                temperatureThreshold,
                temperatureDays,
                windThreshold,
                latitude,
                longitude
            } = policyData;
            
            
            const startTimestamp = Math.floor(new Date(startDate).getTime() / 1000);
            const endTimestamp = Math.floor(new Date(endDate).getTime() / 1000);
            
            
            let finalInsurerEvmAddress = insurerEvmAddress;
            
            if (!finalInsurerEvmAddress) {
                console.log('⚠️ No EVM address provided, converting Account ID');
                finalInsurerEvmAddress = AccountId.fromString(insurerAccountId).toSolidityAddress();
                console.log('🔄 Converting Hedera ID to EVM address:', insurerAccountId, '->', finalInsurerEvmAddress);
            } else {
                console.log('✅ Using provided insurer EVM address:', finalInsurerEvmAddress);
            }
            
            
            const contractExecuteTx = new ContractExecuteTransaction()
                .setContractId(this.escrowContractId)
                .setFunction('createPolicy', new ContractFunctionParameters()
                    .addString(policyId)
                    .addAddress(finalInsurerEvmAddress)
                    .addUint256(Math.floor(coverageAmount * 100000000))
                    .addUint256(Math.floor(premiumAmount * 100000000))
                    .addUint256(maxQuantity)
                    .addUint256(startTimestamp)
                    .addUint256(endTimestamp)
                )
                .setGas(300000)
                .setMaxTransactionFee(new Hbar(2));
            
            
            const txResponse = await contractExecuteTx.execute(this.client);
            const receipt = await txResponse.getReceipt(this.client);
            
            if (receipt.status.toString() !== 'SUCCESS') {
                throw new Error(`Contract execution failed: ${receipt.status}`);
            }
            
            console.log('✅ Policy created in escrow contract');
            
            return {
                success: true,
                transactionId: txResponse.transactionId.toString(),
                contractId: this.escrowContractId
            };
            
        } catch (error) {
            console.error('❌ Failed to create policy in escrow:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    
    async isAuthorizedOracle() {
        try {
            const { ContractId } = await import('@hashgraph/sdk');
            let evmAddress = (process.env.HEDERA_ACCOUNT_EVM || '').trim();
            if (!evmAddress) {
                throw new Error('HEDERA_ACCOUNT_EVM is not set in backend/.env');
            }
            if (!evmAddress.startsWith('0x') && !evmAddress.startsWith('0X')) {
                evmAddress = '0x' + evmAddress;
            }
            const contractCallQuery = new ContractCallQuery()
                .setContractId(this.escrowContractId)
                .setFunction('authorizedOracles', new ContractFunctionParameters()
                    .addAddress(evmAddress)
                )
                .setGas(100000);
            const result = await contractCallQuery.execute(this.client);
            return result.getBool(0);
        } catch (e) {
            console.warn('authorizedOracles check failed:', e.message);
            return false;
        }
    }

    
    async ensureOracleAuthorized() {
        const authorized = await this.isAuthorizedOracle();
        if (authorized) return true;
        try {
            console.log('🛡️ Adding current operator as authorized oracle...');
            let evmAddress = (process.env.HEDERA_ACCOUNT_EVM || '').trim();
            if (!evmAddress) {
                throw new Error('HEDERA_ACCOUNT_EVM is not set in backend/.env');
            }
            if (!evmAddress.startsWith('0x') && !evmAddress.startsWith('0X')) {
                evmAddress = '0x' + evmAddress;
            }
            const tx = new ContractExecuteTransaction()
                .setContractId(this.escrowContractId)
                .setFunction('addAuthorizedOracle', new ContractFunctionParameters()
                    .addAddress(evmAddress)
                )
                .setGas(200000)
                .setMaxTransactionFee(new Hbar(2));
            const res = await tx.execute(this.client);
            const rc = await res.getReceipt(this.client);
            console.log('🛡️ Oracle authorization status:', rc.status.toString());
            return rc.status.toString() === 'SUCCESS';
        } catch (e) {
            console.warn('⚠️ Failed to add authorized oracle (maybe not owner):', e.message);
            return false;
        }
    }

    
    async triggerPayout(policyId) {
        try {
            await this.ensureOracleAuthorized();
            const tx = new ContractExecuteTransaction()
                .setContractId(this.escrowContractId)
                .setFunction('triggerPayout', new ContractFunctionParameters().addString(policyId))
                .setGas(500000)
                .setMaxTransactionFee(new Hbar(5));
            const res = await tx.execute(this.client);
            const rc = await res.getReceipt(this.client);
            if (rc.status.toString() !== 'SUCCESS') {
                throw new Error(`triggerPayout failed: ${rc.status}`);
            }
            console.log('✅ triggerPayout executed:', policyId);
            return { success: true, transactionId: res.transactionId.toString() };
        } catch (e) {
            console.error('❌ triggerPayout error:', e);
            return { success: false, error: e.message };
        }
    }

    
    async enableClaims(policyId) {
        try {
            await this.ensureOracleAuthorized();
            const tx = new ContractExecuteTransaction()
                .setContractId(this.escrowContractId)
                .setFunction('enableClaims', new ContractFunctionParameters().addString(policyId))
                .setGas(200000)
                .setMaxTransactionFee(new Hbar(2));
            const res = await tx.execute(this.client);
            const rc = await res.getReceipt(this.client);
            if (rc.status.toString() !== 'SUCCESS') {
                throw new Error(`enableClaims failed: ${rc.status}`);
            }
            console.log('✅ enableClaims executed:', policyId);
            return { success: true, transactionId: res.transactionId.toString() };
        } catch (e) {
            console.error('❌ enableClaims error:', e);
            return { success: false, error: e.message };
        }
    }
    
    
    async getPolicyInfo(policyId) {
        try {
            console.log('🔍 Getting policy info from escrow:', policyId);
            
            const contractCallQuery = new ContractCallQuery()
                .setContractId(this.escrowContractId)
                .setFunction('getPolicyInfo', new ContractFunctionParameters()
                    .addString(policyId)
                )
                .setGas(100000);
            
            const result = await contractCallQuery.execute(this.client);
            
            
            const insurer = result.getAddress(0);
            const coverageAmount = result.getUint256(1);
            const premiumAmount = result.getUint256(2);
            const maxQuantity = result.getUint256(3);
            const state = result.getUint256(4);
            
            return {
                success: true,
                policy: {
                    insurer: insurer,
                    coverageAmount: coverageAmount.toString(),
                    premiumAmount: premiumAmount.toString(),
                    maxQuantity: maxQuantity.toString(),
                    state: state.toString()
                }
            };
            
        } catch (error) {
            console.error('❌ Failed to get policy info:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }
    
    
    async getPolicyFinancials(policyId) {
        try {
            console.log('💰 Getting policy financials from escrow:', policyId);
            
            const contractCallQuery = new ContractCallQuery()
                .setContractId(this.escrowContractId)
                .setFunction('getPolicyFinancials', new ContractFunctionParameters()
                    .addString(policyId)
                )
                .setGas(100000);
            
            const result = await contractCallQuery.execute(this.client);
            
            
            const soldQuantity = result.getUint256(0);
            const totalDeposit = result.getUint256(1);
            const totalPremiums = result.getUint256(2);
            const totalClaims = result.getUint256(3);
            const claimsEnabled = result.getBool(4);
            
            return {
                success: true,
                financials: {
                    soldQuantity: soldQuantity.toString(),
                    totalDeposit: totalDeposit.toString(),
                    totalPremiums: totalPremiums.toString(),
                    totalClaims: totalClaims.toString(),
                    claimsEnabled: claimsEnabled
                }
            };
            
        } catch (error) {
            console.error('❌ Failed to get policy financials:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }
    
    
    async hasPurchasedPolicy(policyId, farmerAccountId, farmerEvmAddress) {
        try {
            console.log('🔍 Checking if farmer purchased policy:', { policyId, farmerAccountId, farmerEvmAddress });
            
            
            if (!farmerEvmAddress) {
                return {
                    success: false,
                    error: 'Farmer EVM address is required (must be real EVM address from transaction)',
                    hasPurchased: false
                };
            }
            
            
            if (!farmerEvmAddress.startsWith('0x') || farmerEvmAddress.length !== 42) {
                return {
                    success: false,
                    error: 'Invalid EVM address format (must be 0x followed by 40 hex characters)',
                    hasPurchased: false
                };
            }
            
            
            const policyInfo = await this.getPolicyInfo(policyId);
            console.log('📋 Policy info from contract:', policyInfo);
            
            if (!policyInfo.success) {
                console.log('❌ Policy not found in escrow contract');
                return {
                    success: false,
                    error: 'Policy not found in escrow contract',
                    hasPurchased: false
                };
            }
            
            
            const contractCallQuery = new ContractCallQuery()
                .setContractId(this.escrowContractId)
                .setFunction('hasPurchasedPolicy', new ContractFunctionParameters()
                    .addString(policyId)
                    .addAddress(farmerEvmAddress)
                )
                .setGas(100000);
            
            const result = await contractCallQuery.execute(this.client);
            const purchased = result.getBool(0);
            
            console.log('✅ Purchase check result:', purchased);
            console.log('🔍 Farmer EVM address used in query:', farmerEvmAddress);
            
            return {
                success: true,
                hasPurchased: purchased,
                policyState: policyInfo.policy?.state,
                farmerEvmAddress: farmerEvmAddress
            };
            
        } catch (error) {
            console.error('❌ Failed to check policy purchase:', error);
            return {
                success: false,
                error: error.message,
                hasPurchased: false
            };
        }
    }
    
    
    async getWithdrawableAmounts(insurerAccountId) {
        try {
            
            let evmAddress = (process.env.HEDERA_ACCOUNT_EVM || '').trim();
            if (insurerAccountId) {
            
                try {
                    evmAddress = '0x' + AccountId.fromString(insurerAccountId).toSolidityAddress();
                } catch (_) {
            
                }
            } else if (evmAddress && !evmAddress.startsWith('0x')) {
                evmAddress = '0x' + evmAddress;
            }
            if (!evmAddress) {
                throw new Error('Missing insurer EVM address');
            }
            const contractCallQuery = new ContractCallQuery()
                .setContractId(this.escrowContractId)
                .setFunction('getWithdrawableAmounts', new ContractFunctionParameters()
                    .addAddress(evmAddress)
                )
                .setGas(100000);
            
            const result = await contractCallQuery.execute(this.client);
            const deposits = result.getUint256(0);
            const premiums = result.getUint256(1);
            
            return {
                success: true,
                withdrawable: {
                    deposits: deposits.toString(),
                    premiums: premiums.toString()
                }
            };
            
        } catch (error) {
            console.error('❌ Failed to get withdrawable amounts:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }
    
    
    async getContractBalance() {
        try {
            const contractCallQuery = new ContractCallQuery()
                .setContractId(this.escrowContractId)
                .setFunction('getContractBalance')
                .setGas(100000);
            
            const result = await contractCallQuery.execute(this.client);
            const balance = result.getUint256(0);
            
            return {
                success: true,
                balance: balance.toString()
            };
            
        } catch (error) {
            console.error('❌ Failed to get contract balance:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }
}

module.exports = EscrowService;
