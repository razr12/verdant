import React, { useState, useEffect } from 'react';
import { User, MapPin, Phone, Mail, Save, Edit, Home, Ruler, Sprout, Layers, Globe } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { getPolicies, getClaims, userAPI } from '../services/api';

const FarmerProfile = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    address: '',
    city: '',
    country: '',
    postalCode: '',
    farmName: '',
    farmSize: '',
    cropType: '',
    soilType: ''
  });

  const [stats, setStats] = useState({
    totalPolicies: 0,
    totalClaims: 0,
    memberSince: ''
  });

  useEffect(() => {
    const loadProfileData = async () => {
      try {
        const userJson = localStorage.getItem('user');

        if (!userJson) {
          console.error('No user data found in localStorage');
          return;
        }

        let user;
        try {
          user = JSON.parse(userJson);
        } catch (error) {
          console.error('Failed to parse user data from localStorage:', error);
          return;
        }

        setProfile({
          firstName: (user.firstName && user.firstName.trim() !== '') ? user.firstName : 'Not provided',
          lastName: (user.lastName && user.lastName.trim() !== '') ? user.lastName : 'Not provided',
          phone: (user.phone && user.phone.trim() !== '') ? user.phone : 'Not provided',
          address: (user.address && user.address.trim() !== '') ? user.address : 'Not provided',
          city: (user.city && user.city.trim() !== '') ? user.city : 'Not provided',
          country: (user.country && user.country.trim() !== '') ? user.country : 'Not provided',
          postalCode: (user.postalCode && user.postalCode.trim() !== '') ? user.postalCode : 'Not provided',
          farmName: (user.farmName && user.farmName.trim() !== '') ? user.farmName : 'Not provided',
          farmSize: user.farmSize ? `${user.farmSize} acres` : 'Not provided',
          cropType: (user.cropType && user.cropType.trim() !== '') ? user.cropType : 'Not provided',
          soilType: (user.soilType && user.soilType.trim() !== '') ? user.soilType : 'Not provided'
        });

        setStats(prev => ({
          ...prev,
          memberSince: user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long' }) : 'Not available'
        }));

        const [policiesResp, claimsResp] = await Promise.all([
          getPolicies(),
          getClaims()
        ]);

        const policies = policiesResp?.data || [];
        const claims = claimsResp?.data || [];

        setStats(prev => ({
          ...prev,
          totalPolicies: policies.length,
          totalClaims: claims.length
        }));

      } catch (error) {
        console.error('Failed to load profile data:', error);
      }
    };

    loadProfileData();
  }, []);

  const handleInputChange = (field, value) => {
    setProfile(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    try {
      const payload = { ...profile };
      if (typeof payload.farmSize === 'string') {
        payload.farmSize = payload.farmSize.replace(/\s*acres?$/i, '').trim();
      }
      const res = await userAPI.updateMe(payload);
      if (res?.success && res?.data) {
        try {
          const user = JSON.parse(localStorage.getItem('user') || '{}');
          const updated = { ...user, ...res.data };
          localStorage.setItem('user', JSON.stringify(updated));
        } catch {}
      }
      setIsEditing(false);
    } catch (e) {
      console.error('Failed to update profile:', e);
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  return (
    <div className="min-h-screen bg-verdant-soft">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">Profile</h1>
              <p className="text-gray-500">Manage your account information</p>
            </div>
            {!isEditing && (
              <Button
                onClick={() => setIsEditing(true)}
                variant="outline"
                className="border-gray-300 text-gray-600 hover:bg-gray-100"
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            )}
          </div>
        </div>

        {/* Profile Form */}
        <div className="bg-white border border-gray-200">
          <div className="p-4 sm:p-6">
            <div className="flex items-center mb-6">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center">
                <User className="w-8 h-8 text-gray-600" />
              </div>
              <div className="ml-4">
                <h2 className="text-xl font-semibold text-gray-800">
                  {profile.firstName && profile.lastName ? `${profile.firstName} ${profile.lastName}` : 'Farmer'}
                </h2>
                <p className="text-gray-500">Farmer</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              {/* First Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.firstName}
                    onChange={(e) => handleInputChange('firstName', e.target.value)}
                    className="w-full p-3 border border-gray-300 outline-none"
                  />
                ) : (
                  <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                    <User className="w-5 h-5 text-gray-400 mr-3" />
                    <span className="text-gray-800">{profile.firstName}</span>
                  </div>
                )}
              </div>

              {/* Last Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.lastName}
                    onChange={(e) => handleInputChange('lastName', e.target.value)}
                    className="w-full p-3 border border-gray-300 outline-none"
                  />
                ) : (
                  <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                    <User className="w-5 h-5 text-gray-400 mr-3" />
                    <span className="text-gray-800">{profile.lastName}</span>
                  </div>
                )}
              </div>

              {/* Farm Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Farm Name</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.farmName}
                    onChange={(e) => handleInputChange('farmName', e.target.value)}
                    className="w-full p-3 border border-gray-300 outline-none"
                  />
                ) : (
                  <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                    <Home className="w-5 h-5 text-gray-400 mr-3" />
                    <span className="text-gray-800">{profile.farmName}</span>
                  </div>
                )}
              </div>

              {/* Farm Size */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Farm Size</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.farmSize}
                    onChange={(e) => handleInputChange('farmSize', e.target.value)}
                    className="w-full p-3 border border-gray-300 outline-none"
                  />
                ) : (
                  <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                    <Ruler className="w-5 h-5 text-gray-400 mr-3" />
                    <span className="text-gray-800">{profile.farmSize}</span>
                  </div>
                )}
              </div>

              {/* Crop Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Primary Crop Type</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.cropType}
                    onChange={(e) => handleInputChange('cropType', e.target.value)}
                    className="w-full p-3 border border-gray-300 outline-none"
                  />
                ) : (
                  <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                    <Sprout className="w-5 h-5 text-gray-400 mr-3" />
                    <span className="text-gray-800">{profile.cropType}</span>
                  </div>
                )}
              </div>

              {/* Soil Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Soil Type</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.soilType}
                    onChange={(e) => handleInputChange('soilType', e.target.value)}
                    className="w-full p-3 border border-gray-300 outline-none"
                  />
                ) : (
                  <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                    <Layers className="w-5 h-5 text-gray-400 mr-3" />
                    <span className="text-gray-800">{profile.soilType}</span>
                  </div>
                )}
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                {isEditing ? (
                  <input
                    type="tel"
                    value={profile.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    className="w-full p-3 border border-gray-300 outline-none"
                  />
                ) : (
                  <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                    <Phone className="w-5 h-5 text-gray-400 mr-3" />
                    <span className="text-gray-800">{profile.phone}</span>
                  </div>
                )}
              </div>

              {/* City */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.city}
                    onChange={(e) => handleInputChange('city', e.target.value)}
                    className="w-full p-3 border border-gray-300 outline-none"
                  />
                ) : (
                  <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                    <MapPin className="w-5 h-5 text-gray-400 mr-3" />
                    <span className="text-gray-800">{profile.city}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Address */}
            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
              {isEditing ? (
                <textarea
                  value={profile.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  rows="3"
                  className="w-full p-3 border border-gray-300 outline-none"
                />
              ) : (
                <div className="flex items-start p-3 border border-gray-200 bg-gray-50">
                  <MapPin className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
                  <span className="text-gray-800">{profile.address}</span>
                </div>
              )}
            </div>

            {/* Country */}
            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Country</label>
              {isEditing ? (
                <input
                  type="text"
                  value={profile.country}
                  onChange={(e) => handleInputChange('country', e.target.value)}
                  className="w-full p-3 border border-gray-300 outline-none"
                />
              ) : (
                <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                  <Globe className="w-5 h-5 text-gray-400 mr-3" />
                  <span className="text-gray-800">{profile.country}</span>
                </div>
              )}
            </div>

            {/* Postal Code */}
            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Postal Code</label>
              {isEditing ? (
                <input
                  type="text"
                  value={profile.postalCode}
                  onChange={(e) => handleInputChange('postalCode', e.target.value)}
                  className="w-full p-3 border border-gray-300 outline-none"
                />
              ) : (
                <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                  <Mail className="w-5 h-5 text-gray-400 mr-3" />
                  <span className="text-gray-800">{profile.postalCode}</span>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          {isEditing && (
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end space-x-4">
              <Button
                variant="outline"
                onClick={handleCancel}
                className="border-gray-300 text-gray-600 hover:bg-gray-100"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </Button>
            </div>
          )}
        </div>

        {/* Account Info */}
        <div className="mt-8 border border-gray-200 bg-white p-4 sm:p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Account Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-center justify-between p-3 border border-gray-200">
              <span className="text-gray-600">Member Since</span>
              <span className="font-medium text-gray-800">{stats.memberSince}</span>
            </div>
            <div className="flex items-center justify-between p-3 border border-gray-200">
              <span className="text-gray-600">Account Status</span>
              <span className="px-2 py-1 text-xs font-medium text-green-600 bg-green-100 border border-green-200">Active</span>
            </div>
            <div className="flex items-center justify-between p-3 border border-gray-200">
              <span className="text-gray-600">Total Policies</span>
              <span className="font-medium text-gray-800">{stats.totalPolicies}</span>
            </div>
            <div className="flex items-center justify-between p-3 border border-gray-200">
              <span className="text-gray-600">Total Claims</span>
              <span className="font-medium text-gray-800">{stats.totalClaims}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FarmerProfile;
