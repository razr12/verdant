import React, { useState, useEffect } from 'react';
import { Shield, DollarSign, Calendar, ShoppingCart, Info, CheckCircle, X, Loader, Package } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { getAvailablePolicies, getPolicies } from '../services/api';
import { purchasePolicyWithManager, associateToken } from '../services/hedera';
import { useNavigate } from 'react-router-dom';

const FarmerBuyPolicy = () => {
  const [availablePolicies, setAvailablePolicies] = useState([]);
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [purchaseStatus, setPurchaseStatus] = useState('idle');
  const [purchaseProgress, setPurchaseProgress] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const loadAvailablePolicies = async () => {
      try {
        console.log('🔄 Loading available policies...');

        const token = localStorage.getItem('token');
        const userJson = localStorage.getItem('user');

        console.log('Auth token exists:', !!token);
        console.log('User data exists:', !!userJson);

        if (!token || !userJson) {
          console.log('❌ No authentication data found');
          return;
        }

        const user = JSON.parse(userJson);
        console.log('Current user:', { id: user.id, role: user.role });

        if (user.role !== 'farmer') {
          console.log('❌ User is not a farmer, role:', user.role);
          return;
        }

        const response = await getAvailablePolicies();
        console.log('API Response:', response);

        const available = response?.data || [];
        console.log('✅ Available policies from API:', available);
        console.log('✅ Available policies count:', available.length);
        
        
        available.forEach(policy => {
          console.log(`📋 Policy ${policy.policyNumber}: nftCollectionId = ${policy.nftCollectionId || 'MISSING'}`);
        });

        if (available.length === 0) {
          console.log('⚠️ No available policies found. This could mean:');
          console.log('  - No policies created yet');
          console.log('  - All policies have userId set');
          console.log('  - Policies have wrong status');
          console.log('  - Insurance company ID is missing');
        }

        available.forEach(policy => {
          console.log(`📋 Available Policy ${policy.id}:`, {
            policyNumber: policy.policyNumber,
            cropType: policy.cropType,
            coverageAmount: policy.coverageAmount,
            insuranceCompany: policy.insuranceCompany,
            status: policy.status,
            userId: policy.userId
          });
        });

        setAvailablePolicies(available);
      } catch (error) {
        console.error('❌ Failed to load available policies:', error);
        console.error('Error details:', error.message);
        console.error('Error response:', error.response?.data);
      }
    };

    loadAvailablePolicies();
  }, []);

  useEffect(() => {
    if (!showPurchaseModal) return;
    const originalBody = document.body.style.overflow;
    const originalHtml = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalBody;
      document.documentElement.style.overflow = originalHtml;
    };
  }, [showPurchaseModal]);

  const handleBuyPolicy = async (policy) => {
    setErrorMessage('');
    
    if (policy.status !== 'active') {
      console.error('Policy is not active:', policy.id);
      setErrorMessage('This policy is not available for purchase.');
      return;
    }

    const availableCount = policy.maxQuantity - (policy.soldQuantity || 0);
    if (availableCount <= 0) {
      console.error('No NFTs available for policy:', policy.id);
      setErrorMessage('All NFTs for this policy have been sold out.');
      return;
    }

    setSelectedPolicy(policy);
    setShowPurchaseModal(true);
  };

  const confirmPurchase = async () => {
    if (!selectedPolicy) return;

    try {
      setPurchaseStatus('processing');
      setPurchaseProgress('Preparing...');
      console.log('🛒 Starting policy purchase process for policy:', selectedPolicy.id);

      const userJson = localStorage.getItem('user');
      if (!userJson) {
        console.error('❌ No user data found in localStorage');
        setPurchaseStatus('error');
        return;
      }

      const user = JSON.parse(userJson);
      if (user.role !== 'farmer') {
        console.error('❌ User is not a farmer:', user.role);
        setPurchaseStatus('error');
        return;
      }

      console.log('✅ User authenticated as farmer:', user.id);
      console.log('🔍 Selected policy for purchase:', selectedPolicy);
      console.log('🔍 Selected policy nftCollectionId:', selectedPolicy.nftCollectionId);

      if (selectedPolicy.nftCollectionId) {
        setPurchaseProgress('Associating NFT collection...');
        try {
          console.log('🔗 Associating NFT collection:', selectedPolicy.nftCollectionId);
          const associateResult = await associateToken(selectedPolicy.nftCollectionId);
          if (associateResult.success) {
            if (associateResult.alreadyAssociated) {
              setPurchaseProgress('NFT collection already associated');
            } else {
              setPurchaseProgress('NFT collection associated');
            }
          } else {
            throw new Error(associateResult.error);
          }
        } catch (e) {
          console.warn('NFT collection associate skipped/failed:', e?.message);
          setPurchaseProgress('Continuing without association');
        }
      } else {
        console.warn('⚠️ No nftCollectionId found in policy:', selectedPolicy);
      }

      setPurchaseProgress('Signing purchase...');
      console.log('🛒 Purchasing policy NFT on Hedera...');

      const purchaseResult = await purchasePolicyWithManager(selectedPolicy);
      setPurchaseProgress('Awaiting confirmation...');

      if (!purchaseResult.success) {
        throw new Error(purchaseResult.error || 'Failed to purchase policy NFT');
      }

      console.log('✅ Policy NFT purchased successfully!');
      console.log('🎫 Token ID:', purchaseResult.policy.hederaTokenId);
      console.log('💸 Transaction ID:', purchaseResult.transactionId);

      setPurchaseStatus('success');
      setPurchaseProgress('Completed');

      try {
        console.log('🔄 Reloading available policies after purchase...');
        const response = await getAvailablePolicies();
        const available = response?.data || [];
        console.log(`📊 Available policies after purchase: ${available.length}`);
        setAvailablePolicies(available);
      } catch (error) {
        console.error('Failed to reload policies after purchase:', error);
      }

      if (purchaseResult.shouldRedirect) {
        setTimeout(() => {
          navigate('/farmer/my-policies');
        }, 2000);
      } else {
        setTimeout(() => {
          setShowPurchaseModal(false);
          setSelectedPolicy(null);
          setPurchaseStatus('idle');
        }, 2000);
      }

    } catch (error) {
      console.error('Failed to purchase policy:', error);
      setPurchaseProgress(error?.message || 'Error');
      setPurchaseStatus('error');
    }
  };

  return (
    <div className="min-h-screen bg-verdant-soft">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Buy Policy</h1>
          <p className="text-gray-500">Browse and purchase insurance policies for your crops</p>
        </div>

        {errorMessage && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <X className="w-5 h-5 text-red-500 mr-2" />
              <p className="text-red-700">{errorMessage}</p>
              <button 
                onClick={() => setErrorMessage('')}
                className="ml-auto text-red-500 hover:text-red-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <div className="space-y-6">
          {availablePolicies.map((policy, index) => (
            <div key={policy.id} className="border border-gray-200 bg-white p-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0">
                      <Shield className="w-8 h-8 text-gray-400" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-800 mb-2">
                        {policy.policyNumber || `Policy ${policy.id?.slice(0, 8) || 'N/A'}`}
                      </h3>
                      <p className="text-gray-600 mb-4">
                        {policy.specialConditions || `Insurance coverage for ${policy.cropType || 'crops'} with comprehensive protection`}
                      </p>

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 text-sm">
                        <div className="flex items-center">
                          <Info className="w-4 h-4 text-gray-400 mr-2" />
                          <span className="text-gray-500">Crop:</span>
                          <span className="ml-1 font-medium text-gray-800">{policy.cropType || 'N/A'}</span>
                        </div>

                        <div className="flex items-center">
                          <DollarSign className="w-4 h-4 text-gray-400 mr-2" />
                          <span className="text-gray-500">Premium:</span>
                          <span className="ml-1 font-medium text-gray-800">{Number(policy.premiumAmount || 0).toLocaleString()} HBAR</span>
                        </div>

                        <div className="flex items-center">
                          <Shield className="w-4 h-4 text-gray-400 mr-2" />
                          <span className="text-gray-500">Coverage:</span>
                          <span className="ml-1 font-medium text-gray-800">{Number(policy.coverageAmount || 0).toLocaleString()} HBAR</span>
                        </div>

                        <div className="flex items-center">
                          <Calendar className="w-4 h-4 text-gray-400 mr-2" />
                          <span className="text-gray-500">Duration:</span>
                          <span className="ml-1 font-medium text-gray-800">
                            {policy.startDate && policy.endDate
                              ? `${Math.ceil((new Date(policy.endDate) - new Date(policy.startDate)) / (1000 * 60 * 60 * 24))} days`
                              : 'N/A'
                            }
                          </span>
                        </div>

                        <div className="flex items-center">
                          <Package className="w-4 h-4 text-gray-400 mr-2" />
                          <span className="text-gray-500">Available:</span>
                          <span className="ml-1 font-medium text-gray-800">
                            {policy.maxQuantity ? `${policy.maxQuantity - (policy.soldQuantity || 0)}/${policy.maxQuantity}` : 'Unlimited'}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <div className="flex items-center justify-between">
                          <div className="text-sm text-gray-500">
                            <span>Provider: </span>
                            <span className="font-medium text-gray-800">
                              {policy.insuranceCompany?.companyName || policy.insuranceCompany?.firstName || 'Insurance Company'}
                            </span>
                            <span className="mx-2">•</span>
                            <span>Location: </span>
                            <span className="font-medium text-gray-800">{policy.location || 'N/A'}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 lg:mt-0 lg:ml-6 flex-shrink-0">
                  <Button
                    onClick={() => handleBuyPolicy(policy)}
                    className="w-full lg:w-auto bg-green-600 hover:bg-green-700 text-white"
                  >
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    Buy Policy
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {availablePolicies.length === 0 && (
          <div className="text-center py-12">
            <Shield className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-800 mb-2">No Policies Available</h3>
            <p className="text-gray-500 mb-4">Check back later for new insurance policies</p>

            <div className="text-left bg-gray-100 p-4 rounded-lg max-w-md mx-auto">
              <h4 className="font-medium text-gray-800 mb-2">🔍 Debug Information:</h4>
              <p className="text-sm text-gray-600">
                Check browser console (F12) for detailed logs about:
              </p>
              <ul className="text-sm text-gray-600 mt-2 space-y-1">
                <li>• User authentication status</li>
                <li>• API request/response details</li>
                <li>• Database policy counts</li>
                <li>• Available policies filtering</li>
              </ul>
            </div>
          </div>
        )}

        <div className="mt-12 border border-gray-200 bg-white p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Need Help Choosing a Policy?</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-800 mb-2">Coverage Types</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Drought protection</li>
                <li>• Flood coverage</li>
                <li>• Hail damage</li>
                <li>• Weather monitoring</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-800 mb-2">Premium Factors</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Crop type and value</li>
                <li>• Location and region</li>
                <li>• Coverage duration</li>
                <li>• Historical risk data</li>
              </ul>
            </div>
          </div>
        </div>

        {showPurchaseModal && selectedPolicy && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[200]">
            <div className="bg-white rounded-lg max-w-md w-full mx-4">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">Purchase Policy</h3>
                <button
                  onClick={() => {
                    setShowPurchaseModal(false);
                    setSelectedPolicy(null);
                    setPurchaseStatus('idle');
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6">
                {purchaseStatus === 'idle' && (
                  <>
                    <div className="text-center mb-6">
                      <Shield className="w-16 h-16 text-green-500 mx-auto mb-4" />
                      <h4 className="text-xl font-semibold text-gray-900 mb-2">
                        {selectedPolicy.policyNumber || `Policy ${selectedPolicy.id?.slice(0, 8)}`}
                      </h4>
                      <p className="text-gray-600">
                        {selectedPolicy.specialConditions || `Insurance coverage for ${selectedPolicy.cropType || 'crops'}`}
                      </p>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4 mb-6">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Premium:</span>
                          <p className="font-semibold text-gray-900">{Number(selectedPolicy.premiumAmount || 0).toLocaleString()} HBAR</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Coverage:</span>
                          <p className="font-semibold text-gray-900">{Number(selectedPolicy.coverageAmount || 0).toLocaleString()} HBAR</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Available:</span>
                          <p className="font-semibold text-gray-900">
                            {selectedPolicy.maxQuantity ? `${selectedPolicy.maxQuantity - (selectedPolicy.soldQuantity || 0)}/${selectedPolicy.maxQuantity}` : 'Unlimited'}
                          </p>
                        </div>
                        <div>
                          <span className="text-gray-500">Duration:</span>
                          <p className="font-semibold text-gray-900">
                            {selectedPolicy.startDate && selectedPolicy.endDate
                              ? `${Math.ceil((new Date(selectedPolicy.endDate) - new Date(selectedPolicy.startDate)) / (1000 * 60 * 60 * 24))} days`
                              : 'N/A'
                            }
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                      <div className="flex items-start">
                        <Info className="w-5 h-5 text-blue-500 mt-0.5 mr-2 flex-shrink-0" />
                        <div className="text-sm text-blue-700">
                          <p className="font-medium mb-1">Blockchain Transaction</p>
                          <p>Your payment will be processed securely through Hedera network and you'll receive a policy token.</p>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {purchaseStatus === 'processing' && (
                  <div className="text-center py-8">
                    <Loader className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
                    <h4 className="text-lg font-semibold text-gray-900 mb-2">Processing Purchase</h4>
                    <p className="text-gray-600">Creating Hedera token and transferring to your wallet...</p>
                    <div className="mt-4 text-sm text-gray-500">
                      <p>Step 1: Creating policy token</p>
                      <p>Step 2: Transferring token to your account</p>
                      <p>Step 3: Updating policy status</p>
                    </div>
                  </div>
                )}

                {purchaseStatus === 'success' && (
                  <div className="text-center py-8">
                    <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                    <h4 className="text-xl font-semibold text-gray-900 mb-2">Purchase Successful!</h4>
                    <p className="text-gray-600 mb-4">
                      Your policy has been purchased and the Hedera token has been transferred to your wallet.
                    </p>
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <p className="text-sm text-green-700">
                        <strong>Policy Details:</strong><br />
                        Token ID: {selectedPolicy.hederaTokenId || 'Generating...'}<br />
                        Valid until: {new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                )}

                {purchaseStatus === 'error' && (
                  <div className="text-center py-8">
                    <X className="w-16 h-16 text-red-500 mx-auto mb-4" />
                    <h4 className="text-xl font-semibold text-gray-900 mb-2">Purchase Failed</h4>
                    <p className="text-gray-600 mb-4">
                      There was an error processing your purchase. Please try again.
                    </p>
                    <Button
                      onClick={() => setPurchaseStatus('idle')}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    >
                      Try Again
                    </Button>
                  </div>
                )}
              </div>

              {purchaseStatus === 'idle' && (
                <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200">
                  <Button
                    onClick={() => {
                      setShowPurchaseModal(false);
                      setSelectedPolicy(null);
                      setPurchaseStatus('idle');
                    }}
                    variant="outline"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={confirmPurchase}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    Confirm Purchase
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FarmerBuyPolicy;
