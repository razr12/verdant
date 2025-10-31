import React, { useState, useEffect } from 'react';
import { Shield, TrendingUp, AlertTriangle, CheckCircle, Clock, DollarSign, Plus, FileText } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Link, useNavigate } from 'react-router-dom';
import { getInsurerDashboard, getPolicies, getClaims } from '../services/api';

const InsuranceCompanyDashboard = () => {
  const navigate = useNavigate();
  const [selectedTab, setSelectedTab] = useState('overview');
  const [stats, setStats] = useState({ totalPolicies: 0, activeFarmers: 0, riskExposure: 0, totalPayouts: 0 });
  const [policies, setPolicies] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loadingPage, setLoadingPage] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (!token || !user) {
      console.log('🔒 No authentication found, redirecting to home');
      navigate('/', { replace: true });
      return;
    }

    try {
      const userData = JSON.parse(user);
      if (userData.role !== 'insurance_company') {
        console.log('🔒 Wrong role for insurer dashboard, redirecting');
        navigate('/', { replace: true });
        return;
      }
    } catch (error) {
      console.error('Failed to parse user data:', error);
      navigate('/', { replace: true });
      return;
    }
  }, [navigate]);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const dashboardResp = await getInsurerDashboard();
        const dashboardData = dashboardResp?.data || {};
        setStats({
          totalPolicies: Number(dashboardData.totalPolicies ?? dashboardData.activePolicies ?? 0),
          activeFarmers: Number(dashboardData.activeFarmers ?? 0),
          riskExposure: Number(dashboardData.riskExposure ?? 0),
          totalPayouts: Number(dashboardData.totalPayouts ?? 0)
        });

        const policiesResp = await getPolicies();
        setPolicies(policiesResp?.data || []);

        const claimsResp = await getClaims();
        setClaims(claimsResp?.data || []);

      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      }
      setLoadingPage(false);
    };

    loadDashboardData();
  }, []);


  const handleClaimAction = (claimId, action) => {
  };

  const getRiskColor = (riskScore) => {
    if (riskScore <= 0.3) return 'text-green-600 bg-green-100';
    if (riskScore <= 0.6) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const getRiskLabel = (riskScore) => {
    if (riskScore <= 0.3) return 'Low';
    if (riskScore <= 0.6) return 'Medium';
    return 'High';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'text-green-600';
      case 'pending':
        return 'text-gray-600';
      case 'expired':
        return 'text-gray-600';
      default:
        return 'text-gray-600';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-4 h-4" />;
      case 'pending':
        return <Clock className="w-4 h-4" />;
      case 'expired':
        return <AlertTriangle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const totalSoldPolicies = Array.isArray(policies)
    ? policies.reduce((sum, p) => sum + Number(p?.soldQuantity || 0), 0)
    : 0;

  const riskExposureComputed = Array.isArray(policies)
    ? policies.reduce((sum, p) => {
        const coverage = Number(p?.coverageAmount || 0);
        const sold = Number(p?.soldQuantity || 0);
        return sum + coverage * sold;
      }, 0)
    : 0;

  return (
    <div className="min-h-screen bg-verdant-soft overflow-x-hidden">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header / Loading */}
        {loadingPage ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-green-600"></div>
          </div>
        ) : (
          <div className="mb-6 sm:mb-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Insurance Company Dashboard</h1>
            <p className="text-gray-500">Manage policies and process claims</p>
          </div>
        )}

        {!loadingPage && (
        /* Key Metrics */
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Key Metrics</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <div className="border border-gray-200 bg-white p-6">
              <div className="flex items-center">
                <Shield className="w-6 h-6 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-500 mb-1">Total Policies</p>
                  <p className="text-2xl font-semibold text-gray-800">{stats.totalPolicies}</p>
                </div>
              </div>
            </div>

            <div className="border border-gray-200 bg-white p-6">
              <div className="flex items-center">
                <CheckCircle className="w-6 h-6 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-500 mb-1">Policies Sold</p>
                  <p className="text-2xl font-semibold text-gray-800">{totalSoldPolicies}</p>
                </div>
              </div>
            </div>

            <div className="border border-gray-200 bg-white p-6">
              <div className="flex items-center">
                <AlertTriangle className="w-6 h-6 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-500 mb-1">Risk Exposure</p>
                  <p className="text-2xl font-semibold text-gray-800">{Number(riskExposureComputed || 0).toLocaleString()} HBAR</p>
                </div>
              </div>
            </div>

            <div className="border border-gray-200 bg-white p-6">
              <div className="flex items-center">
                <DollarSign className="w-6 h-6 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-500 mb-1">Total Payouts</p>
                  <p className="text-2xl font-semibold text-gray-800">{Number(stats.totalPayouts || 0).toLocaleString()} HBAR</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        )}

        {!loadingPage && (
        /* Policies List (Responsive) */
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6">
            <h2 className="text-xl font-semibold text-gray-800">All Policies</h2>
            <Link to="/insurer/create-policy">
            <Button className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white">
              <Plus className="w-4 h-4 mr-2" />
              Create Policy
            </Button>
            </Link>
          </div>

          {/* Mobile: Cards List */}
          <div className="block md:hidden space-y-3">
            {policies.length > 0 ? policies.map((policy) => (
              <div key={`m-${policy.id}`} className="border border-gray-200 bg-white p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="text-gray-800 font-semibold">
                    {policy.policyNumber || `POL-${policy.id?.slice(0, 8) || 'N/A'}`}
                  </div>
                  <div className={`flex items-center gap-1 ${getStatusColor(policy.status)}`}>
                    {getStatusIcon(policy.status)}
                    <span className="capitalize text-sm">{policy.status || 'active'}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <div className="text-gray-500">Sold/Total</div>
                    <div className="text-gray-800 font-medium">{Number(policy.soldQuantity || 0)}/{Number(policy.maxQuantity || 0)}</div>
                  </div>
                  <div>
                    <div className="text-gray-500">Crop</div>
                    <div className="text-gray-800">{policy.cropType || 'N/A'}</div>
                  </div>
                  <div>
                    <div className="text-gray-500">Premium</div>
                    <div className="text-gray-800 font-medium">{Number(policy.premiumAmount || 0).toLocaleString()} HBAR</div>
                  </div>
                  <div>
                    <div className="text-gray-500">Coverage</div>
                    <div className="text-gray-800 font-medium">{Number(policy.coverageAmount || 0).toLocaleString()} HBAR</div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-gray-500">End Date</div>
                    <div className="text-gray-800">{policy.endDate ? new Date(policy.endDate).toLocaleDateString() : 'N/A'}</div>
                  </div>
                </div>
              </div>
            )) : (
              <div className="border border-gray-200 bg-white p-6 text-center text-gray-500">
                No policies found. Create your first policy.
              </div>
            )}
          </div>

          {/* Desktop: Table */}
          <div className="hidden md:block border border-gray-200 bg-white overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-8 font-medium text-gray-700">Policy Number</th>
                  <th className="text-left px-4 py-5 font-medium text-gray-700">Sold/Total</th>
                  <th className="text-left px-4 py-5 font-medium text-gray-700">Crop Type</th>
                  <th className="text-left px-4 py-5 font-medium text-gray-700">Premium</th>
                  <th className="text-left px-4 py-5 font-medium text-gray-700">Coverage</th>
                  <th className="text-left px-4 py-5 font-medium text-gray-700">Status</th>
                  <th className="text-left px-4 py-5 font-medium text-gray-700">End Date</th>
                </tr>
              </thead>
              <tbody>
                {policies.length > 0 ? policies.map((policy, index) => (
                  <tr key={policy.id} className={`${index !== policies.length - 1 ? 'border-b border-gray-100' : ''}`}>
                    <td className="px-4 py-8 text-gray-800">{policy.policyNumber || `POL-${policy.id?.slice(0, 8) || 'N/A'}`}</td>
                    <td className="px-4 py-5 text-gray-600">{Number(policy.soldQuantity || 0)}/{Number(policy.maxQuantity || 0)}</td>
                    <td className="px-4 py-5 text-gray-600">{policy.cropType || 'N/A'}</td>
                    <td className="px-4 py-5 text-gray-600">{Number(policy.premiumAmount || 0).toLocaleString()} HBAR</td>
                    <td className="px-4 py-5 text-gray-600">{Number(policy.coverageAmount || 0).toLocaleString()} HBAR</td>
                    <td className="px-4 py-5 align-middle">
                      <span className={`${getStatusColor(policy.status)} font-normal`}>
                        <div className="flex items-center">
                          {getStatusIcon(policy.status)}
                          <span className="ml-1 capitalize">{policy.status || 'active'}</span>
                        </div>
                      </span>
                    </td>
                    <td className="px-4 py-5 text-gray-600">{policy.endDate ? new Date(policy.endDate).toLocaleDateString() : 'N/A'}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-gray-500">
                      No policies found. Create your first policy.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        )}

        {!loadingPage && (
        /* Recent Activities */
        <div>
          <h2 className="text-xl font-semibold text-gray-800 mb-6">Recent Activities</h2>
          <div className="space-y-3">
            {/* Recent policies */}
            {policies.slice(0, 2).map(policy => (
              <div key={`policy-${policy.id}`} className="border border-gray-200 bg-white p-4">
                <div className="flex items-center">
                  <Plus className="w-5 h-5 text-green-400 mr-3" />
                  <div>
                    <p className="text-gray-800 font-medium">Policy created</p>
                    <p className="text-sm text-gray-500">
                      {policy.cropType || 'Crop'} insurance - {Number(policy.premiumAmount || 0).toLocaleString()} HBAR premium
                    </p>
                  </div>
                </div>
              </div>
            ))}

            {/* Recent claims */}
            {claims.slice(0, 3).map(claim => (
              <div key={`claim-${claim.id}`} className="border border-gray-200 bg-white p-4">
                <div className="flex items-center">
                  {claim.status === 'approved' ? (
                    <CheckCircle className="w-5 h-5 text-green-400 mr-3" />
                  ) : claim.status === 'paid' ? (
                    <DollarSign className="w-5 h-5 text-blue-400 mr-3" />
                  ) : claim.status === 'pending' ? (
                    <Clock className="w-5 h-5 text-yellow-400 mr-3" />
                  ) : claim.status === 'rejected' ? (
                    <AlertTriangle className="w-5 h-5 text-red-400 mr-3" />
                  ) : (
                    <Clock className="w-5 h-5 text-gray-400 mr-3" />
                  )}
                  <div>
                    <p className="text-gray-800 font-medium">
                      Claim {claim.status === 'approved' ? 'approved' : claim.status === 'paid' ? 'paid' : claim.status === 'pending' ? 'submitted' : claim.status}
                    </p>
                    <p className="text-sm text-gray-500">
                      {claim.type} claim from {claim.user?.firstName && claim.user?.lastName ? `${claim.user.firstName} ${claim.user.lastName}` : 'Farmer'} - {Number(claim.claimedAmount || 0).toLocaleString()} HBAR
                    </p>
                  </div>
                </div>
              </div>
            ))}

            {/* Default activities if no real data */}
            {policies.length === 0 && claims.length === 0 && (
              <>
                <div className="border border-gray-200 bg-white p-4">
                  <div className="flex items-center">
                    <Plus className="w-5 h-5 text-gray-400 mr-3" />
                    <div>
                      <p className="text-gray-800 font-medium">Welcome to <span className="verdant-brand">Verdant</span></p>
                      <p className="text-sm text-gray-500">Start by creating your first insurance policy</p>
                    </div>
                  </div>
                </div>

                <div className="border border-gray-200 bg-white p-4">
                  <div className="flex items-center">
                    <Shield className="w-5 h-5 text-gray-400 mr-3" />
                    <div>
                      <p className="text-gray-800 font-medium">Ready to process claims</p>
                      <p className="text-sm text-gray-500">Your claims processing system is active and ready</p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
        )}
      </div>
    </div>
  );
};

export default InsuranceCompanyDashboard;

