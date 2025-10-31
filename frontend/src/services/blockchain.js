import { policiesAPI } from './api';

/**
 * Blockchain service utilities
 */
class BlockchainService {
  constructor() {
    this.contractHealth = null;
    this.lastHealthCheck = null;
  }

  /**
   * Check smart contract health
   */
  async checkContractHealth() {
    try {
      const response = await policiesAPI.contract.getHealth();
      this.contractHealth = response.data;
      this.lastHealthCheck = new Date();
      return response.data;
    } catch (error) {
      console.error('Contract health check failed:', error);
      this.contractHealth = { status: 'unhealthy', error: error.message };
      return this.contractHealth;
    }
  }

  /**
   * Get cached contract health
   */
  getCachedHealth() {
    const cacheExpiry = 5 * 60 * 1000;
    if (this.contractHealth && this.lastHealthCheck && 
        (Date.now() - this.lastHealthCheck.getTime()) < cacheExpiry) {
      return this.contractHealth;
    }
    return null;
  }

  /**
   * Create policy via smart contract
   */
  async createPolicy({
    cropType,
    cropArea,
    location,
    coverageAmount,
    premiumAmount,
    maxQuantity,
    startDate,
    endDate,
    coverageTypes,
    insurerPrivateKey
  }) {
    try {
      console.log('🏗️ Creating policy through smart contract...');

      if (!cropType || !coverageAmount || !premiumAmount || !maxQuantity || !insurerPrivateKey) {
        throw new Error('Required fields are missing');
      }

      if (parseFloat(coverageAmount) <= 0 || parseFloat(premiumAmount) <= 0) {
        throw new Error('Coverage and premium must be positive');
      }

      if (parseInt(maxQuantity) <= 0) {
        throw new Error('Max quantity must be greater than 0');
      }

      const policyData = {
        cropType,
        cropArea: parseFloat(cropArea) || 0,
        location: location || '',
        coverageAmount: parseFloat(coverageAmount),
        premiumAmount: parseFloat(premiumAmount),
        maxQuantity: parseInt(maxQuantity),
        startDate: startDate || new Date().toISOString(),
        endDate: endDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        coverageTypes: coverageTypes || [],
        insurerPrivateKey
      };

      const response = await policiesAPI.contract.create(policyData);
      
      if (response.success) {
        console.log('✅ Policy created successfully:', response.data);
        return {
          success: true,
          policy: response.data,
          contractResult: response.contractResult,
          message: 'Policy created via smart contract'
        };
      } else {
        throw new Error(response.message || 'Failed to create policy');
      }

    } catch (error) {
      console.error('❌ Policy creation failed:', error);
      return {
        success: false,
        error: error.message || 'Failed to create policy via smart contract'
      };
    }
  }

  /**
   * Purchase policy via smart contract
   */
  async purchasePolicy(policyId, farmerPrivateKey) {
    try {
      console.log(`🛒 Purchasing policy ${policyId} through smart contract...`);

      if (!policyId || !farmerPrivateKey) {
        throw new Error('Policy ID and farmer private key are required');
      }

      const purchaseData = {
        farmerPrivateKey
      };

      const response = await policiesAPI.contract.purchase(policyId, purchaseData);
      
      if (response.success) {
        console.log('✅ Policy purchased successfully:', response.data);
        return {
          success: true,
          policy: response.data,
          contractResult: response.contractResult,
          message: 'Policy purchased via smart contract'
        };
      } else {
        throw new Error(response.message || 'Failed to purchase policy');
      }

    } catch (error) {
      console.error('❌ Policy purchase failed:', error);
      return {
        success: false,
        error: error.message || 'Failed to purchase policy via smart contract'
      };
    }
  }

  /**
   * Get policy from smart contract
   */
  async getPolicyFromContract(policyId) {
    try {
      console.log(`🔍 Getting policy ${policyId} from smart contract...`);

      const response = await policiesAPI.contract.getById(policyId);
      
      if (response.success) {
        console.log('✅ Policy retrieved from contract:', response.data);
        return {
          success: true,
          policy: response.data,
          message: 'Policy retrieved from smart contract'
        };
      } else {
        throw new Error(response.message || 'Policy not found in smart contract');
      }

    } catch (error) {
      console.error('❌ Failed to get policy from contract:', error);
      return {
        success: false,
        error: error.message || 'Failed to get policy from smart contract'
      };
    }
  }

  /**
   * Process claim via smart contract
   */
  async processClaim({
    policyId,
    farmerAccountId,
    payoutAmount,
    adminPrivateKey
  }) {
    try {
      console.log(`💰 Processing claim for policy ${policyId}...`);

      if (!policyId || !farmerAccountId || !payoutAmount) {
        throw new Error('Policy ID, farmer account and payout amount are required');
      }

      if (parseFloat(payoutAmount) <= 0) {
        throw new Error('Payout amount must be positive');
      }

      const claimData = {
        policyId,
        farmerAccountId,
        payoutAmount: parseFloat(payoutAmount),
        adminPrivateKey
      };

      const response = await policiesAPI.contract.processClaim(claimData);
      
      if (response.success) {
        console.log('✅ Claim processed successfully:', response.data);
        return {
          success: true,
          result: response.data,
          message: 'Claim processed via smart contract'
        };
      } else {
        throw new Error(response.message || 'Failed to process claim');
      }

    } catch (error) {
      console.error('❌ Claim processing failed:', error);
      return {
        success: false,
        error: error.message || 'Failed to process claim via smart contract'
      };
    }
  }

  /**
   * Validate Hedera private key
   */
  validatePrivateKey(privateKey) {
    if (!privateKey) {
      return { valid: false, error: 'Private key cannot be empty' };
    }

    if (privateKey.length < 64) {
      return { valid: false, error: 'Private key is too short' };
    }

    const hexPattern = /^[0-9a-fA-F]+$/;
    const cleanKey = privateKey.replace(/^0x/, '');
    
    if (!hexPattern.test(cleanKey)) {
      return { valid: false, error: 'Private key must be in hex format' };
    }

    return { valid: true };
  }

  /**
   * Validate Hedera Account ID
   */
  validateAccountId(accountId) {
    if (!accountId) {
      return { valid: false, error: 'Account ID cannot be empty' };
    }

    const accountPattern = /^0\.0\.\d+$/;
    
    if (!accountPattern.test(accountId)) {
      return { valid: false, error: 'Account ID must be in format 0.0.123456' };
    }

    return { valid: true };
  }

  /**
   * Convert HBAR to tinybars
   */
  hbarToTinybars(hbar) {
    return Math.floor(parseFloat(hbar) * 100000000);
  }

  /**
   * Convert tinybars to HBAR
   */
  tinybarsToHbar(tinybars) {
    return parseFloat(tinybars) / 100000000;
  }

  /**
   * Format HBAR amount
   */
  formatHbar(amount, decimals = 4) {
    const hbar = typeof amount === 'string' ? parseFloat(amount) : amount;
    return hbar.toFixed(decimals) + ' HBAR';
  }

  /**
   * Get contract stats
   */
  async getContractStats() {
    try {
      const health = await this.checkContractHealth();
      
      return {
        isHealthy: health.status === 'healthy',
        network: health.network,
        contractId: health.contractId,
        balance: health.contractBalance ? this.tinybarsToHbar(health.contractBalance) : 0,
        lastCheck: new Date().toISOString()
      };
    } catch (error) {
      console.error('Failed to get contract stats:', error);
      return {
        isHealthy: false,
        error: error.message
      };
    }
  }
}

const blockchainService = new BlockchainService();

export default blockchainService;
