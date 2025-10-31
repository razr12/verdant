import React, { useState, useEffect } from 'react';
import { Shield, TrendingUp, AlertTriangle, CheckCircle, Clock, DollarSign, Plus, FileText, ShoppingCart, BellRing, Sparkles } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Link, useNavigate } from 'react-router-dom';
import { getFarmerDashboard, getPurchasedPolicies, getClaims } from '../services/api';

const FarmerDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ activePolicies: 0, totalPayouts: 0, cropRisk: 'low' });
  const [policies, setPolicies] = useState([]);
  const [claims, setClaims] = useState([]);
  const [activities, setActivities] = useState([]);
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
      if (userData.role !== 'farmer') {
        console.log('🔒 Wrong role for farmer dashboard, redirecting');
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
        const dashboardResp = await getFarmerDashboard();
        const dashboardData = dashboardResp?.data || {};
        setStats({
          activePolicies: Number(dashboardData.activePolicies ?? 0),
          totalPayouts: Number(dashboardData.totalPayouts ?? 0),
          cropRisk: String(dashboardData.cropRisk ?? 'low')
        });

        const policiesResp = await getPurchasedPolicies();
        setPolicies(policiesResp?.data || []);

        const claimsResp = await getClaims();
        setClaims(claimsResp?.data || []);

        const now = new Date();
        let welcomeDate = now;
        try {
          const userJson = localStorage.getItem('user');
          if (userJson) {
            const u = JSON.parse(userJson);
            if (u?.createdAt) welcomeDate = new Date(u.createdAt);
          }
        } catch {}
        const welcome = {
          id: 'welcome',
          type: 'welcome',
          title: 'Welcome to Verdant',
          subtitle: 'Track your policies, payouts, and weather-triggered claims here.',
          date: welcomeDate
        };

        const purchaseItems = (policiesResp?.data || []).map((p) => ({
          id: `purchase-${p.purchaseId || p.id}`,
          type: 'purchase',
          title: `You purchased ${p.policyName || p.policyNumber || 'Policy'}`,
          subtitle: `${Number(p.premiumAmount || 0).toLocaleString()} HBAR premium` ,
          date: p.purchaseDate ? new Date(p.purchaseDate) : (p.updatedAt ? new Date(p.updatedAt) : (p.createdAt ? new Date(p.createdAt) : null))
        }));

        const claimItems = (claimsResp?.data || []).map((c) => ({
          id: `claim-${c.id}`,
          type: `claim_${c.status}`,
          title: c.status === 'paid' ? 'Payout received' : c.status === 'approved' ? 'Claim approved' : c.status === 'pending' ? 'Claim submitted' : 'Claim update',
          subtitle: `${c.type} — ${Number(c.approvedAmount ?? c.claimedAmount ?? 0).toLocaleString()} HBAR`,
          date: c.createdAt ? new Date(c.createdAt) : (c.incidentDate ? new Date(c.incidentDate) : null)
        }));

        const expiryItems = (policiesResp?.data || []).filter((p) => {
          if (!p.endDate) return false;
          const end = new Date(p.endDate);
          const days = Math.ceil((end - new Date()) / (1000 * 60 * 60 * 24));
          return days <= 30 && days > 0;
        }).map((p) => ({
          id: `expiry-${p.id}`,
          type: 'expiry',
          title: 'Policy renewal reminder',
          subtitle: `${p.policyName || p.policyNumber || p.cropType || 'Policy'} expires soon`,
          date: new Date()
        }));

        const combinedCore = []
          .concat(purchaseItems)
          .concat(claimItems)
          .concat(expiryItems)
          .filter(a => a.date)
          .sort((a, b) => b.date - a.date)
          .slice(0, 9); // leave room for welcome
        setActivities([...combinedCore, welcome]);

      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      }
      setLoadingPage(false);
    };

    loadDashboardData();
  }, []);

  const getStatusTextClass = (status) => (status === 'active' ? 'text-green-600' : 'text-gray-500');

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

  return (
    <div className="min-h-screen bg-verdant-soft">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header / Loading */}
        {loadingPage ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-green-600"></div>
          </div>
        ) : (
        <div className="mb-6 sm:mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Farmer Dashboard</h1>
          <p className="text-gray-500">Manage your insurance policies and track payouts</p>
        </div>
        )}

        {!loadingPage && (
        /* Quick Summary */
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Quick Summary</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <div className="border border-gray-200 bg-white p-6">
              <div className="flex items-center">
                <Shield className="w-6 h-6 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-500 mb-1">Active Policies</p>
                  <p className="text-2xl font-semibold text-gray-800">{stats.activePolicies}</p>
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

            <div className="border border-gray-200 bg-white p-6">
              <div className="flex items-center">
                <AlertTriangle className="w-6 h-6 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-500 mb-1">Crop Risk Level</p>
                  <p className="text-2xl font-semibold text-gray-800 capitalize">{stats.cropRisk}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        )}

        {!loadingPage && (
        /* Policies (Responsive) */
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6">
            <h2 className="text-xl font-semibold text-gray-800">My Policies</h2>
            <Link to="/farmer/buy-policy">
              <Button className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white transition-colors duration-300" style={{boxShadow: 'none'}} onFocus={(e) => {e.target.style.boxShadow = 'none'; e.target.style.outline = 'none';}} onMouseEnter={(e) => e.target.style.boxShadow = 'none'} onMouseLeave={(e) => e.target.style.boxShadow = 'none'}>
                <Plus className="w-4 h-4 mr-2" />
                Buy Policy
              </Button>
            </Link>
          </div>
          {/* Mobile: Cards List */}
          <div className="block md:hidden space-y-3">
            {policies.length > 0 ? policies.map((p) => (
              <div key={`m-${p.id}`} className="border border-gray-200 bg-white p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="text-gray-800 font-semibold">{p.policyNumber || `POL-${p.id?.slice(0, 8) || 'N/A'}`}</div>
                  <div className={`flex items-center gap-1 ${getStatusTextClass(p.status)}`}>
                    {getStatusIcon(p.status)}
                    <span className="capitalize text-sm">{p.status || 'active'}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <div className="text-gray-500">Crop</div>
                    <div className="text-gray-800">{p.cropType || 'N/A'}</div>
                  </div>
                  <div>
                    <div className="text-gray-500">Premium</div>
                    <div className="text-gray-800 font-medium">{Number(p.premiumAmount || 0).toLocaleString()} HBAR</div>
                  </div>
                  <div>
                    <div className="text-gray-500">Coverage</div>
                    <div className="text-gray-800 font-medium">{Number(p.coverageAmount || 0).toLocaleString()} HBAR</div>
                  </div>
                  <div>
                    <div className="text-gray-500">End Date</div>
                    <div className="text-gray-800">{p.endDate ? new Date(p.endDate).toLocaleDateString() : 'N/A'}</div>
                  </div>
                </div>
              </div>
            )) : (
              <div className="border border-gray-200 bg-white p-6 text-center text-gray-500">
                No policies found. Consider purchasing a policy.
              </div>
            )}
          </div>

          {/* Desktop: Table */}
          <div className="hidden md:block border border-gray-200 bg-white overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="border-b border-gray-200">
                <tr>
                  <th className="text-left p-4 font-medium text-gray-700">Policy Number</th>
                  <th className="text-left p-4 font-medium text-gray-700">Crop Type</th>
                  <th className="text-left p-4 font-medium text-gray-700">Premium Amount</th>
                  <th className="text-left p-4 font-medium text-gray-700">Coverage Amount</th>
                  <th className="text-left p-4 font-medium text-gray-700">Status</th>
                  <th className="text-left p-4 font-medium text-gray-700">End Date</th>
                </tr>
              </thead>
              <tbody>
                {policies.length > 0 ? policies.map((policy, index) => (
                  <tr key={policy.id} className={`${index !== policies.length - 1 ? 'border-b border-gray-100' : ''}`}>
                    <td className="p-4 text-gray-800">{policy.policyNumber || `POL-${policy.id?.slice(0, 8) || 'N/A'}`}</td>
                    <td className="p-4 text-gray-600">{policy.cropType || 'N/A'}</td>
                    <td className="p-4 text-gray-600">{Number(policy.premiumAmount || 0).toLocaleString()} HBAR</td>
                    <td className="p-4 text-gray-600">{Number(policy.coverageAmount || 0).toLocaleString()} HBAR</td>
                    <td className="p-4 align-middle">
                      <div className={`flex items-center ${getStatusTextClass(policy.status)}`}>
                        {getStatusIcon(policy.status)}
                        <span className="ml-1 capitalize">{policy.status || 'active'}</span>
                      </div>
                    </td>
                    <td className="p-4 text-gray-600">{policy.endDate ? new Date(policy.endDate).toLocaleDateString() : 'N/A'}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="6" className="p-8 text-center text-gray-500">
                      No policies found. Consider purchasing a policy.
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
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Recent Activities</h2>
          <div className="space-y-3">
            {activities.length > 0 ? activities.map((a) => (
              <div key={a.id} className="border border-gray-200 bg-white p-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    {a.type === 'purchase' ? (
                      <ShoppingCart className="w-5 h-5 text-green-600" />
                    ) : a.type === 'expiry' ? (
                      <Clock className="w-5 h-5 text-orange-400" />
                    ) : a.type === 'claim_paid' ? (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    ) : a.type === 'claim_approved' ? (
                      <CheckCircle className="w-5 h-5 text-blue-600" />
                    ) : a.type === 'claim_pending' ? (
                      <Clock className="w-5 h-5 text-yellow-600" />
                    ) : a.type === 'welcome' ? (
                      <Sparkles className="w-5 h-5 text-purple-500" />
                    ) : (
                      <BellRing className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-gray-800">{a.title}</div>
                    {a.subtitle && <div className="text-xs text-gray-500">{a.subtitle}</div>}
                  </div>
                  <div className="text-right text-xs text-gray-500">{a.date ? new Date(a.date).toLocaleString() : ''}</div>
                </div>
              </div>
            )) : (
              <div className="border border-gray-200 bg-white p-4 text-center text-sm text-gray-500">No recent activities</div>
            )}
          </div>
        </div>
        )}

      </div>
    </div>
  );
};

export default FarmerDashboard;

