import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Shield, TrendingUp, BarChart3, Users, Globe, Zap, ArrowRight, CheckCircle, Star, Leaf, Loader } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import regionsData from '../utils/regions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/Select';
import { createPolicy } from '../services/api';
import { insurerCreateNFTAndDelegate, createPolicyWithSDK, depositCoverage } from '../services/hedera';
import blockchainService from '../services/blockchain';

const CreatePolicyPage = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDepositButton, setShowDepositButton] = useState(false);
  const [isDepositing, setIsDepositing] = useState(false);
  const [createdPolicy, setCreatedPolicy] = useState(null);
  const getDefaultDates = () => {
    const now = new Date();
    const endDate = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
    return {
      startDate: now.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0]
    };
  };

  const [formData, setFormData] = useState({
    type: 'crop_insurance',
    policyName: '',
    country: '',
    region: '',
    cropType: '',
    variety: '',
    soilType: '',
    location: '',
    coverageTypes: [],
    weatherConditions: [],
    coverageAmount: '',
    premiumRate: '',
    premiumAmount: '',
    deductible: '',
    maxQuantity: '',
    ...getDefaultDates(),
    plantingDate: '',
    expectedHarvestDate: '',
    insuranceTrigger: '',
    triggerThreshold: '',
    specialConditions: '',
    notes: '',
    useSmartContract: true,
    useSDKApproach: true // NEW: Use SDK approach by default
  });

  const cropTypes = [
    'Wheat',
    'Corn',
    'Sunflower',
    'Soybeans',
    'Barley',
    'Oats',
    'Rye'
  ];

  const weatherConditions = [
    { id: 'drought', label: 'Drought', description: 'Long-term absence of precipitation' },
    { id: 'flood', label: 'Flood', description: 'Excessive soil moisture' },
    { id: 'frost', label: 'Frost', description: 'Low temperatures in spring/autumn' },
    { id: 'hail', label: 'Hail', description: 'Plant damage from hail' },
    { id: 'excess_rain', label: 'Excess Rain', description: 'Excessive rainfall' },
    { id: 'wind_damage', label: 'Wind Damage', description: 'Strong winds damage' }
  ];

  const iotConditions = [
    { id: 'soil_moisture', label: 'Soil Moisture', description: 'Soil moisture monitoring' },
    { id: 'ph_level', label: 'pH Level', description: 'Soil acidity' },
    { id: 'soil_temperature', label: 'Soil Temperature', description: 'Ground temperature' },
    { id: 'nutrient_levels', label: 'Nutrient Levels', description: 'NPK content' }
  ];

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    if (submitError) {
      setSubmitError('');
    }
  };

  const handleConditionToggle = (type, conditionId) => {
    setFormData(prev => ({
      ...prev,
      [type]: prev[type].includes(conditionId)
        ? prev[type].filter(id => id !== conditionId)
        : [...prev[type], conditionId]
    }));
    if (submitError) {
      setSubmitError('');
    }
  };



  const nextStep = () => {
    setSubmitError('');
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleDepositCoverage = async () => {
    if (isDepositing || !createdPolicy) return;

    try {
      setIsDepositing(true);
      setSubmitError('');

      console.log('🏦 Depositing coverage for policy:', createdPolicy.policyId);
      
      const result = await depositCoverage(
        createdPolicy.policyId, 
        createdPolicy.depositAmount,
        createdPolicy.policyData
      );

      if (result.success && result.verified) {
        setSubmitError('');
        setShowDepositButton(false);
        
        
        setTimeout(() => {
          navigate('/insurer/policies');
        }, 3000);
      } else if (result.success) {
        setSubmitError('');
        setShowDepositButton(false);
        
        setTimeout(() => {
          navigate('/insurer/policies');
        }, 3000);
      } else {
        setSubmitError(`Error depositing coverage: ${result.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('❌ Deposit error:', error);
      setSubmitError(`Error depositing coverage: ${error.message}`);
    } finally {
      setIsDepositing(false);
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) return; // Prevent double submission

    try {
      setIsSubmitting(true);
      setSubmitError('');

      if (!formData.policyName || !formData.cropType || !formData.country || !formData.region || !formData.coverageAmount ||
          !formData.premiumAmount || !formData.maxQuantity || !formData.startDate || !formData.endDate ||
          !formData.insuranceTrigger || !formData.triggerThreshold) {
        setSubmitError('Please fill in all required fields');
        setIsSubmitting(false);
        return;
      }

      if (formData.useSmartContract) {
        console.log('🔗 HashPack will be used to sign smart-contract transactions');
      }

      if (isNaN(parseFloat(formData.coverageAmount)) || parseFloat(formData.coverageAmount) <= 0) {
        setSubmitError('Enter a valid coverage amount');
        setIsSubmitting(false);
        return;
      }

      if (isNaN(parseFloat(formData.premiumAmount)) || parseFloat(formData.premiumAmount) <= 0) {
        setSubmitError('Enter a valid premium amount');
        setIsSubmitting(false);
        return;
      }

      if (isNaN(parseInt(formData.maxQuantity)) || parseInt(formData.maxQuantity) <= 0) {
        setSubmitError('Enter a valid maximum quantity (minimum 1)');
        setIsSubmitting(false);
        return;
      }

      let result;
      const policyId = `POL-${Date.now()}`;

      if (formData.useSDKApproach) {
        console.log('🎨 Creating policy through SDK approach...');
        
        result = await createPolicyWithSDK({
          policyId: policyId,
          policyName: formData.policyName,
          country: formData.country,
          region: formData.region,
          cropType: formData.cropType,
          location: `${formData.country}${formData.region ? ', ' + formData.region : ''}`,
          coverageAmount: parseFloat(formData.coverageAmount),
          premiumAmount: parseFloat(formData.premiumAmount),
          maxQuantity: parseInt(formData.maxQuantity),
          startDate: formData.startDate,
          endDate: formData.endDate,
          insuranceTrigger: formData.insuranceTrigger,
          triggerThreshold: formData.triggerThreshold,
          depositAmount: Math.round((parseFloat(formData.coverageAmount) * parseInt(formData.maxQuantity)) * 100) / 100
        });
      } else {
        console.log('🏗️ Creating policy through smart contract with HashPack...');
        
        setSubmitError('Creating policy...');

        result = await insurerCreateNFTAndDelegate({
          cropType: formData.cropType,
          cropArea: parseFloat(formData.cropArea),
          location: formData.location,
          coverageAmount: parseFloat(formData.coverageAmount),
          premiumAmount: parseFloat(formData.premiumAmount),
          maxQuantity: parseInt(formData.maxQuantity),
          startDate: formData.startDate,
          endDate: formData.endDate,
          coverageTypes: formData.weatherConditions,
          policyId: policyId,
          useNewContract: true
        });
      }

      if (result.success) {
        console.log('✅ Policy created successfully via SDK:', result);
        
        if (formData.useSDKApproach && result.nextStep) {
          
          console.log('📋 Response data:', result.data);
          
          if (!result.data) {
            throw new Error('No data received from backend');
          }
          
          setCreatedPolicy({
            policyId: policyId,
            depositAmount: result.data.depositAmount,
            policyData: result.data.policyData
          });
          setShowDepositButton(true);
          setIsSubmitting(false);
          return;
        } else {
          
        }
        
        setFormData({
          type: 'crop_insurance',
          policyName: '',
          country: '',
          region: '',
          cropType: '',
          variety: '',
          soilType: '',
          location: '',
          coverageTypes: [],
          weatherConditions: [],
          coverageAmount: '',
          premiumRate: '',
          premiumAmount: '',
          deductible: '',
          maxQuantity: '',
          ...getDefaultDates(),
          plantingDate: '',
          expectedHarvestDate: '',
          insuranceTrigger: '',
          triggerThreshold: '',
          specialConditions: '',
          notes: '',
          useSmartContract: true
        });
        setCurrentStep(1);

        
        setTimeout(() => {
          setIsSubmitting(false);
          navigate('/insurer/policies');
        }, 2000);
      } else {
        setSubmitError(`Error creating policy: ${result.error}`);
        setIsSubmitting(false);
      }

    } catch (error) {
      console.error('❌ Failed to create policy:', error);
      
      let errorMessage = 'Error creating policy. Please try again.';
      if (error.message.includes('No authentication token')) {
        errorMessage = 'Authentication error. Please sign in again.';
      } else if (error.message.includes('HTTP error! status: 403')) {
        errorMessage = 'Access denied. Please check your permissions.';
      } else if (error.message.includes('HTTP error! status: 400')) {
        errorMessage = 'Invalid data. Please check all required fields.';
      } else if (error.message.includes('HTTP error! status: 500')) {
        errorMessage = 'Server error. Please try again later.';
      }

      setSubmitError(errorMessage);
      setIsSubmitting(false);
    }
  };

  const steps = [
    { number: 1, title: 'Basic Information', icon: Shield },
    { number: 2, title: 'Insurance Terms', icon: TrendingUp },
    { number: 3, title: 'Confirmation', icon: CheckCircle }
  ];

  const countries = regionsData.map(r => r.country);
  const regionsForCountry = (country) => {
    const found = regionsData.find(r => r.country === country);
    return found ? found.regions : [];
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <Input
              label="Policy Name"
              value={formData.policyName}
              onChange={(e) => handleInputChange('policyName', e.target.value)}
              placeholder="e.g. Drought Protection Plan"
              required
            />

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Crop Type</label>
              <select
                value={formData.cropType}
                onChange={(e) => handleInputChange('cropType', e.target.value)}
                className="input-modern"
              >
                <option value="">Select a crop</option>
                {cropTypes.map((crop) => (
                  <option key={crop} value={crop}>{crop}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Country</label>
              <select
                value={formData.country}
                onChange={(e) => {
                  handleInputChange('country', e.target.value);
                  handleInputChange('region', '');
                }}
                className="input-modern"
              >
                <option value="">Select a country</option>
                {countries.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Region</label>
              <select
                value={formData.region}
                onChange={(e) => handleInputChange('region', e.target.value)}
                disabled={!formData.country}
                className="input-modern disabled:bg-gray-50"
              >
                <option value="">{formData.country ? 'Select a region' : 'Select country first'}</option>
                {regionsForCountry(formData.country).map((r) => (
                  <option key={r.name} value={r.name}>{r.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Start Date"
                type="date"
                value={formData.startDate}
                readOnly
                className="bg-gray-50 cursor-not-allowed"
                title="The policy starts immediately after creation and deposit"
              />
              <Input
                label="End Date"
                type="date"
                value={formData.endDate}
                onChange={(e) => handleInputChange('endDate', e.target.value)}
              />
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Insurance Trigger</label>
              <select
                value={formData.insuranceTrigger}
                onChange={(e) => {
                  handleInputChange('insuranceTrigger', e.target.value);
                  handleInputChange('triggerThreshold', '');
                }}
                className="input-modern"
              >
                <option value="">Select trigger</option>
                <option value="Rainfall">Rainfall</option>
                <option value="Wind">Wind</option>
                <option value="Temperature">Temperature</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Trigger Threshold</label>
              <select
                value={formData.triggerThreshold}
                onChange={(e) => handleInputChange('triggerThreshold', e.target.value)}
                disabled={!formData.insuranceTrigger}
                className="input-modern disabled:bg-gray-50"
              >
                <option value="">{formData.insuranceTrigger ? 'Select threshold' : 'Select trigger first'}</option>
                {formData.insuranceTrigger === 'Rainfall' && (
                  <>
                    <option value="<100 mm">{'<100 mm'}</option>
                    <option value="<200 mm">{'<200 mm'}</option>
                    <option value="<300 mm">{'<300 mm'}</option>
                  </>
                )}
                {formData.insuranceTrigger === 'Wind' && (
                  <>
                    <option value=">30 km/h">{'>30 km/h'}</option>
                    <option value=">50 km/h">{'>50 km/h'}</option>
                    <option value=">70 km/h">{'>70 km/h'}</option>
                  </>
                )}
                {formData.insuranceTrigger === 'Temperature' && (
                  <>
                    <option value=">35°C">{'>35°C'}</option>
                    <option value=">40°C">{'>40°C'}</option>
                    <option value=">45°C">{'>45°C'}</option>
                  </>
                )}
              </select>
              <p className="text-sm text-gray-500 mt-1">
                {formData.insuranceTrigger === 'Rainfall' && 'Total rainfall over 1 month'}
                {formData.insuranceTrigger === 'Wind' && 'Maximum wind speed over 1 week'}
                {formData.insuranceTrigger === 'Temperature' && 'Maximum daily temperature over 1 week'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Input
                label="Coverage Amount (HBAR)"
                type="number"
                value={formData.coverageAmount}
                onChange={(e) => handleInputChange('coverageAmount', e.target.value)}
                placeholder="50000"
                required
              />
              <Input
                label="Premium Amount (HBAR)"
                type="number"
                value={formData.premiumAmount}
                onChange={(e) => handleInputChange('premiumAmount', e.target.value)}
                placeholder="2500"
                required
              />
              <Input
                label="Maximum Quantity"
                type="number"
                value={formData.maxQuantity}
                onChange={(e) => handleInputChange('maxQuantity', e.target.value)}
                placeholder="10"
                min="1"
                required
              />
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-medium text-gray-900 mb-4">Policy Summary</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="font-medium text-gray-600">Policy Name:</span>
                  <p className="text-gray-900">{formData.policyName}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Country/Region:</span>
                  <p className="text-gray-900">{formData.country}{formData.region ? `, ${formData.region}` : ''}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Period:</span>
                  <p className="text-gray-900">{formData.startDate} - {formData.endDate}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Coverage:</span>
                  <p className="text-gray-900">{Number(formData.coverageAmount || 0).toLocaleString()} HBAR</p>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Premium:</span>
                  <p className="text-gray-900">{Number(formData.premiumAmount || 0).toLocaleString()} HBAR</p>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Trigger:</span>
                  <p className="text-gray-900">{formData.insuranceTrigger} {formData.triggerThreshold && `(${formData.triggerThreshold})`}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Quantity:</span>
                  <p className="text-gray-900">{Number(formData.maxQuantity || 0)}</p>
                </div>
              </div>
              <div className="mt-4 text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                {'After you click «Create Policy», we will create the policy and NFT collection.\nThen you will need to deposit coverage of '}
                <span className="font-semibold text-gray-800">
                  {Number((parseFloat(formData.coverageAmount || 0) * parseInt(formData.maxQuantity || 0) || 0)).toLocaleString()} HBAR
                </span>
                {' to activate it.'}
              </div>
            </div>
            
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="bg-verdant-soft min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Create Insurance Policy</h1>
          <p className="text-gray-600">Fill out the form to create a new insurance policy</p>
        </div>

        {/* Progress Steps */}
        <div className="mb-6 sm:mb-8">
          <div className="sm:hidden flex items-center justify-between text-sm text-gray-600 mb-2">
            <span>Step {currentStep} of 3</span>
          </div>
          <div className="hidden sm:flex items-center justify-between">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isActive = currentStep === step.number;
              const isCompleted = currentStep > step.number;
              
              return (
                <div key={step.number} className="flex items-center">
                  <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                    isActive ? 'border-gray-800 bg-gray-800 text-white' :
                    isCompleted ? 'border-green-600 bg-green-600 text-white' :
                    'border-gray-300 bg-white text-gray-500'
                  }`}>
                    {isCompleted ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : (
                      <Icon className="w-5 h-5" />
                    )}
                  </div>
                  <div className={`ml-3 font-medium ${
                    isActive ? 'text-gray-800' :
                    isCompleted ? 'text-green-600' :
                    'text-gray-500'
                  }`}>
                    {step.title}
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`w-16 h-0.5 mx-4 ${
                      isCompleted ? 'bg-green-600' : 'bg-gray-300'
                    }`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Content */}
        <Card>
          <CardContent className="p-4 sm:p-6">
            {renderStepContent()}

            {/* Navigation Buttons */}
            <div className="flex flex-col-reverse sm:flex-row sm:justify-between mt-8 gap-3 sm:gap-0">
              <Button
                variant="outline"
                onClick={prevStep}
                disabled={currentStep === 1}
                className="w-full sm:w-auto border-gray-300 text-gray-600 hover:bg-gray-50 hover:scale-100 hover:border-gray-300 focus:border-gray-300 transition-colors duration-300"
                style={{boxShadow: 'none'}}
                onFocus={(e) => {e.target.style.boxShadow = 'none'; e.target.style.outline = 'none'; e.target.style.borderColor = '#d1d5db';}}
                onMouseEnter={(e) => e.target.style.boxShadow = 'none'}
                onMouseLeave={(e) => e.target.style.boxShadow = 'none'}
              >
                Back
              </Button>

              {currentStep < 3 ? (
                <Button
                  onClick={nextStep}
                  className="w-full sm:w-auto bg-[#2E7D32] hover:bg-[#1B5E20] text-white transition-colors duration-300"
                  style={{boxShadow: 'none'}}
                  onFocus={(e) => {e.target.style.boxShadow = 'none'; e.target.style.outline = 'none';}}
                  onMouseEnter={(e) => e.target.style.boxShadow = 'none'}
                  onMouseLeave={(e) => e.target.style.boxShadow = 'none'}
                >
                  Next
                </Button>
              ) : (
                <div className={`flex items-center ${showDepositButton ? 'gap-3' : 'gap-4'}`}>
                  {submitError && !showDepositButton && (
                    <p className={`text-sm font-medium whitespace-pre-line text-red-600`}>
                      {submitError}
                    </p>
                  )}

                  {!showDepositButton && (
                  <Button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="w-full sm:w-auto bg-[#2E7D32] hover:bg-[#1B5E20] text-white transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{boxShadow: 'none'}}
                    onFocus={(e) => {e.target.style.boxShadow = 'none'; e.target.style.outline = 'none';}}
                    onMouseEnter={(e) => e.target.style.boxShadow = 'none'}
                    onMouseLeave={(e) => e.target.style.boxShadow = 'none'}
                  >
                    {isSubmitting ? (
                      <div className="flex items-center">
                        <Loader className="w-4 h-4 animate-spin mr-2" />
                          Creating policy...
                      </div>
                    ) : (
                      'Create Policy'
                    )}
                  </Button>
                  )}
                  
                  {showDepositButton && createdPolicy && (
                    <Button
                      onClick={handleDepositCoverage}
                      disabled={isDepositing}
                      className="w-full sm:w-auto bg-[#2E7D32] hover:bg-[#1B5E20] text-white transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{boxShadow: 'none'}}
                      onFocus={(e) => {e.target.style.boxShadow = 'none'; e.target.style.outline = 'none';}}
                      onMouseEnter={(e) => e.target.style.boxShadow = 'none'}
                      onMouseLeave={(e) => e.target.style.boxShadow = 'none'}
                    >
                      {isDepositing ? (
                        <div className="flex items-center">
                          <Loader className="w-4 h-4 animate-spin mr-2" />
                          Depositing...
                        </div>
                      ) : (
                        'Deposit coverage'
                      )}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CreatePolicyPage;

