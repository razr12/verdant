import React, { useState, useEffect } from 'react';
import { Building, MapPin, Phone, Mail, FileText, Save, Edit, Calendar, Users, DollarSign } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { getPolicies, userAPI } from '../services/api';

const InsurerProfile = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState({
    companyName: '',
    licenseId: '',
    phone: '',
    email: '',
    address: '',
    headquarters: '',
    established: '',
    website: '',
    contactPerson: '',
    description: ''
  });

  const [stats, setStats] = useState({
    activePolicies: 0,
    totalFarmers: 0,
    totalPremiums: 0,
    yearsActive: 0
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const userJson = localStorage.getItem('user');

        if (userJson) {
          const user = JSON.parse(userJson);

          const yearsActive = user.createdAt ? new Date().getFullYear() - new Date(user.createdAt).getFullYear() : 0;

          setProfile({
            companyName: user.companyName || '',
            licenseId: user.companyRegistrationNumber || '',
            phone: user.phone || '',
            email: user.email || '',
            address: user.address || '',
            headquarters: user.city && user.country ? `${user.city}, ${user.country}` : '',
            established: user.createdAt ? new Date(user.createdAt).getFullYear().toString() : '',
            website: user.website || '',
            contactPerson: user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : '',
            description: user.companyDescription || ''
          });

          setStats(prev => ({
            ...prev,
            yearsActive
          }));
        }
      } catch (error) {
        console.error('Failed to load profile:', error);
      }

      try {
        const policiesResp = await getPolicies();
        const policies = policiesResp?.data || [];
        const activePolicies = policies.filter(p => p.status === 'active').length;
        const totalFarmersApprox = policies.reduce((sum, p) => sum + Number(p.soldQuantity || 0), 0);
        const totalPremiums = policies.reduce((sum, p) => sum + (Number(p.premiumAmount || 0) * Number(p.soldQuantity || 0)), 0);
        setStats(prev => ({
          ...prev,
          activePolicies,
          totalFarmers: totalFarmersApprox,
          totalPremiums
        }));
      } catch (error) {
        console.error('Failed to load policies for stats:', error);
      }
    };

    loadProfile();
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
      payload.companyRegistrationNumber = payload.licenseId;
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
              <h1 className="text-3xl font-bold text-gray-800 mb-2">Company Profile</h1>
              <p className="text-gray-500">Manage your insurance company information</p>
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
                <Building className="w-8 h-8 text-gray-600" />
              </div>
              <div className="ml-4">
                <h2 className="text-xl font-semibold text-gray-800">{profile.companyName || 'Insurance Company'}</h2>
                <p className="text-gray-500">Insurance Company</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              {/* Company Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Company Name</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.companyName}
                    onChange={(e) => handleInputChange('companyName', e.target.value)}
                    className="w-full p-3 border border-gray-300 outline-none"
                  />
                ) : (
                  <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                    <Building className="w-5 h-5 text-gray-400 mr-3" />
                    <span className="text-gray-800">{(profile.companyName && profile.companyName.trim() !== '') ? profile.companyName : 'Not provided'}</span>
                  </div>
                )}
              </div>

              {/* License ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">License ID</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.licenseId}
                    onChange={(e) => handleInputChange('licenseId', e.target.value)}
                    className="w-full p-3 border border-gray-300 outline-none"
                  />
                ) : (
                  <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                    <FileText className="w-5 h-5 text-gray-400 mr-3" />
                    <span className="text-gray-800">{(profile.licenseId && profile.licenseId.trim() !== '') ? profile.licenseId : 'Not provided'}</span>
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
                    <span className="text-gray-800">{(profile.phone && profile.phone.trim() !== '') ? profile.phone : 'Not provided'}</span>
                  </div>
                )}
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                {isEditing ? (
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="w-full p-3 border border-gray-300 outline-none"
                  />
                ) : (
                  <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                    <Mail className="w-5 h-5 text-gray-400 mr-3" />
                    <span className="text-gray-800">{(profile.email && profile.email.trim() !== '') ? profile.email : 'Not provided'}</span>
                  </div>
                )}
              </div>

              {/* Headquarters */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Headquarters</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.headquarters}
                    onChange={(e) => handleInputChange('headquarters', e.target.value)}
                    className="w-full p-3 border border-gray-300 outline-none"
                  />
                ) : (
                  <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                    <MapPin className="w-5 h-5 text-gray-400 mr-3" />
                    <span className="text-gray-800">{(profile.headquarters && profile.headquarters.trim() !== '') ? profile.headquarters : 'Not provided'}</span>
                  </div>
                )}
              </div>

              {/* Established */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Established</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.established}
                    onChange={(e) => handleInputChange('established', e.target.value)}
                    className="w-full p-3 border border-gray-300 outline-none"
                  />
                ) : (
                  <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                    <Calendar className="w-5 h-5 text-gray-400 mr-3" />
                    <span className="text-gray-800">{(profile.established && profile.established.trim() !== '') ? profile.established : 'Not provided'}</span>
                  </div>
                )}
              </div>

              {/* Website */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Website</label>
                {isEditing ? (
                  <input
                    type="url"
                    value={profile.website}
                    onChange={(e) => handleInputChange('website', e.target.value)}
                    className="w-full p-3 border border-gray-300 outline-none"
                  />
                ) : (
                  <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                    <span className="text-gray-800">{(profile.website && profile.website.trim() !== '') ? profile.website : 'Not provided'}</span>
                  </div>
                )}
              </div>

              {/* Contact Person */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Contact Person</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.contactPerson}
                    onChange={(e) => handleInputChange('contactPerson', e.target.value)}
                    className="w-full p-3 border border-gray-300 outline-none"
                  />
                ) : (
                  <div className="flex items-center p-3 border border-gray-200 bg-gray-50">
                    <span className="text-gray-800">{(profile.contactPerson && profile.contactPerson.trim() !== '') ? profile.contactPerson : 'Not provided'}</span>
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
                  <span className="text-gray-800">{(profile.address && profile.address.trim() !== '') ? profile.address : 'Not provided'}</span>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Company Description</label>
              {isEditing ? (
                <textarea
                  value={profile.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  rows="4"
                  className="w-full p-3 border border-gray-300 outline-none"
                />
              ) : (
                <div className="p-3 border border-gray-200 bg-gray-50">
                  <p className="text-gray-800">{(profile.description && profile.description.trim() !== '') ? profile.description : 'No description provided'}</p>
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

        {/* Company Stats removed */}

        {/* Regulatory Information removed */}
      </div>
    </div>
  );
};

export default InsurerProfile;
