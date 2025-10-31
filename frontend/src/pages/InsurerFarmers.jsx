import React, { useState, useEffect } from 'react';
import { User, MapPin, FileText, DollarSign, Calendar, ShoppingCart, AlertTriangle } from 'lucide-react';
import { getPolicies, getClaims } from '../services/api';

const InsurerFarmers = () => {
  const [farmers, setFarmers] = useState([]);
  const [policiesList, setPoliciesList] = useState([]);
  const [claimsList, setClaimsList] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);

  useEffect(() => {
    const loadFarmersData = async () => {
      try {
        const [policiesResp, claimsResp] = await Promise.all([
          getPolicies(),
          getClaims()
        ]);

        const policies = policiesResp?.data || [];
        const claims = claimsResp?.data || [];
        setPoliciesList(policies);
        setClaimsList(claims);

        const farmersMap = new Map();

        policies.forEach(policy => {
          if (policy.user) {
            const farmerId = policy.user.id;
            if (!farmersMap.has(farmerId)) {
              farmersMap.set(farmerId, {
                id: farmerId,
                name: `${policy.user.firstName || ''} ${policy.user.lastName || ''}`.trim() || 'Unknown Farmer',
                location: policy.user.city && policy.user.country
                  ? `${policy.user.city}, ${policy.user.country}`
                  : 'Location not specified',
                policiesPurchased: 0,
                totalPremiums: 0,
                claimsMade: 0,
                lastClaimDate: null,
                joinDate: policy.user.createdAt ? new Date(policy.user.createdAt).toLocaleDateString() : 'N/A'
              });
            }

            const farmer = farmersMap.get(farmerId);
            farmer.policiesPurchased += 1;
            farmer.totalPremiums += Number(policy.premiumAmount || 0);
          }
        });

        claims.forEach(claim => {
          if (claim.user) {
            const farmerId = claim.user.id;
            if (farmersMap.has(farmerId)) {
              const farmer = farmersMap.get(farmerId);
              farmer.claimsMade += 1;

              const claimDate = claim.incidentDate ? new Date(claim.incidentDate) : null;
              if (claimDate && (!farmer.lastClaimDate || claimDate > new Date(farmer.lastClaimDate))) {
                farmer.lastClaimDate = claimDate.toLocaleDateString();
              }
            }
          }
        });

        const farmersData = Array.from(farmersMap.values());
        setFarmers(farmersData);

        const purchaseActivities = policies
          .filter(p => p.user)
          .map(p => {
            const dateStr = p.purchaseDate || p.updatedAt || p.createdAt || p.endDate || null;
            const when = dateStr ? new Date(dateStr) : null;
            return {
              type: 'purchase',
              id: `purchase-${p.id}`,
              title: `Policy purchased by ${[p.user?.firstName, p.user?.lastName].filter(Boolean).join(' ') || 'Farmer'}`,
              subtitle: `${p.policyName || p.policyNumber || 'Policy'}${p.country ? ` • ${p.country}${p.region ? ', ' + p.region : ''}` : ''}`,
              date: when,
              dateLabel: when ? when.toLocaleDateString() : 'N/A'
            };
          });

        const claimActivities = claims
          .filter(c => c.user)
          .map(c => {
            const dateStr = c.createdAt || c.incidentDate || null;
            const when = dateStr ? new Date(dateStr) : null;
            return {
              type: 'claim',
              id: `claim-${c.id}`,
              title: `Claim submitted by ${[c.user?.firstName, c.user?.lastName].filter(Boolean).join(' ') || 'Farmer'}`,
              subtitle: c.policy?.policyName || c.policy?.policyNumber || 'Policy',
              date: when,
              dateLabel: when ? when.toLocaleDateString() : 'N/A'
            };
          });

        const activities = [...purchaseActivities, ...claimActivities]
          .filter(a => a.date)
          .sort((a, b) => b.date - a.date)
          .slice(0, 5);
        setRecentActivities(activities);

      } catch (error) {
        console.error('Failed to load farmers data:', error);
      }
    };

    loadFarmersData();
  }, []);

  const totalFarmers = farmers.length;
  const totalPolicies = farmers.reduce((sum, f) => sum + f.policiesPurchased, 0);
  const totalPremiums = farmers.reduce((sum, f) => sum + f.totalPremiums, 0);
  const totalClaims = claimsList.length;

  return (
    <div className="min-h-screen bg-verdant-soft">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Farmers</h1>
          <p className="text-gray-500">Manage registered farmers and their policies</p>
        </div>

        {/* Stats Summary */}
        <div className="mb-6 sm:mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="border border-gray-200 bg-white p-6">
            <div className="flex items-center">
              <User className="w-6 h-6 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 mb-1">Total Farmers</p>
                <p className="text-2xl font-semibold text-gray-800">{totalFarmers}</p>
              </div>
            </div>
          </div>

          <div className="border border-gray-200 bg-white p-6">
            <div className="flex items-center">
              <FileText className="w-6 h-6 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 mb-1">Total Policies</p>
                <p className="text-2xl font-semibold text-gray-800">{totalPolicies}</p>
              </div>
            </div>
          </div>

          <div className="border border-gray-200 bg-white p-6">
            <div className="flex items-center">
              <DollarSign className="w-6 h-6 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 mb-1">Total Premiums</p>
                <p className="text-2xl font-semibold text-gray-800">{totalPremiums.toLocaleString()} HBAR</p>
              </div>
            </div>
          </div>

          <div className="border border-gray-200 bg-white p-6">
            <div className="flex items-center">
              <Calendar className="w-6 h-6 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 mb-1">Total Claims</p>
                <p className="text-2xl font-semibold text-gray-800">{totalClaims}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile: Card List */}
        <div className="block md:hidden space-y-3">
          {farmers.length > 0 ? farmers.map((farmer) => (
            <div key={`m-${farmer.id}`} className="border border-gray-200 bg-white p-4">
              <div className="flex items-start justify-between mb-2">
                <div className="text-gray-800 font-semibold">{farmer.name}</div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-gray-500">Location</div>
                  <div className="text-gray-800 flex items-center"><MapPin className="w-4 h-4 text-gray-400 mr-1.5" />{farmer.location}</div>
                </div>
                <div>
                  <div className="text-gray-500">Policies</div>
                  <div className="text-gray-800 font-medium">{farmer.policiesPurchased}</div>
                </div>
                <div>
                  <div className="text-gray-500">Premiums</div>
                  <div className="text-gray-800 font-medium">{farmer.totalPremiums.toLocaleString()} HBAR</div>
                </div>
                <div>
                  <div className="text-gray-500">Claims</div>
                  <div className="text-gray-800">{farmer.claimsMade}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-gray-500">Last Claim</div>
                  <div className="text-gray-800">{farmer.lastClaimDate || 'None'}</div>
                </div>
              </div>
            </div>
          )) : (
            <div className="border border-gray-200 bg-white p-6 text-center text-gray-500">No farmers registered yet.</div>
          )}
        </div>

        {/* Desktop: Table */}
        <div className="hidden md:block bg-white border border-gray-200 overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead className="border-b border-gray-200">
              <tr>
                <th className="text-left p-4 font-medium text-gray-700">Farmer Name</th>
                <th className="text-left p-4 font-medium text-gray-700">Location</th>
                <th className="text-left p-4 font-medium text-gray-700">Policies Purchased</th>
                <th className="text-left p-4 font-medium text-gray-700">Total Premiums</th>
                <th className="text-left p-4 font-medium text-gray-700">Claims Made</th>
                <th className="text-left p-4 font-medium text-gray-700">Last Claim</th>
              </tr>
            </thead>
            <tbody>
              {farmers.length > 0 ? farmers.map((farmer, index) => (
                <tr key={farmer.id} className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                  <td className="p-4 text-gray-800 font-medium">{farmer.name}</td>
                  <td className="p-4 text-gray-600">
                    <div className="flex items-center">
                      <MapPin className="w-4 h-4 text-gray-400 mr-2" />
                      {farmer.location}
                    </div>
                  </td>
                  <td className="p-4 text-gray-600">{farmer.policiesPurchased}</td>
                  <td className="p-4 text-gray-600 font-medium">{farmer.totalPremiums.toLocaleString()} HBAR</td>
                  <td className="p-4 text-gray-600">{farmer.claimsMade}</td>
                  <td className="p-4 text-gray-600">{farmer.lastClaimDate || 'None'}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-500">
                    No farmers registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Recent Activity */}
        <div className="mt-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">Recent Activity</h2>
          <div className="space-y-3">
            {recentActivities.length > 0 ? recentActivities.map((a) => (
              <div key={a.id} className="border border-gray-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    {a.type === 'purchase' ? (
                      <ShoppingCart className="w-5 h-5 text-gray-400 mr-3" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-gray-400 mr-3" />
                    )}
                    <div>
                      <p className="text-gray-800 font-medium">{a.title}</p>
                      {a.subtitle && <p className="text-sm text-gray-500">{a.subtitle}</p>}
                    </div>
                  </div>
                  <div className="text-right text-sm text-gray-500">{a.dateLabel}</div>
                </div>
              </div>
            )) : (
              <div className="border border-gray-200 bg-white p-4">
                <div className="text-center text-gray-500">
                  <FileText className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                  <p>No recent farmer activities</p>
                  <p className="text-sm">Activities will appear here when farmers purchase policies or submit claims</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InsurerFarmers;

