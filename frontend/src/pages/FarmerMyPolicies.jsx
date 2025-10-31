import React, { useState, useEffect } from 'react';
import { CheckCircle, Clock, AlertTriangle, DollarSign, X, BadgeDollarSign } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { getPurchasedPolicies } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

const FarmerMyPolicies = () => {
  const [policies, setPolicies] = useState([]);
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const loadPolicies = async () => {
      try {
        const response = await getPurchasedPolicies();
        setPolicies(response?.data || []);
      } catch (error) {
        console.error('Failed to load policies:', error);
      }
    };

    loadPolicies();
  }, []);

  useEffect(() => {
    if (isDrawerOpen) {
      const original = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = original;
      };
    }
  }, [isDrawerOpen]);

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

  const resolveMetaField = (p, key) => {
    if (!p) return undefined;
    if (p[key] !== undefined && p[key] !== null && p[key] !== '') return p[key];
    try {
      const meta = typeof p.nftMetadata === 'string' ? JSON.parse(p.nftMetadata) : (p.nftMetadata || null);
      if (meta && meta[key] !== undefined && meta[key] !== null && meta[key] !== '') return meta[key];
    } catch {}
    return undefined;
  };

  const resolveField = (p, keysOrKey) => {
    const keys = Array.isArray(keysOrKey) ? keysOrKey : [keysOrKey];
    if (!p) return undefined;
    const containers = [p];
    try {
      const meta = typeof p.nftMetadata === 'string' ? JSON.parse(p.nftMetadata) : (p.nftMetadata || null);
      if (meta) containers.push(meta);
      if (meta?.metadata) containers.push(meta.metadata);
      if (meta?.data) containers.push(meta.data);
      if (meta?.policy) containers.push(meta.policy);
      if (meta?.policyData) containers.push(meta.policyData);
    } catch {}
    for (const container of containers) {
      if (!container || typeof container !== 'object') continue;
      for (const key of keys) {
        if (container[key] !== undefined && container[key] !== null && container[key] !== '') {
          return container[key];
        }
      }
    }
    return undefined;
  };

  const isPayoutClaimable = () => {
    if (!selectedPolicy) return false;
    if (selectedPolicy.claimsEnabled === true) return true;
    if (selectedPolicy.triggered === true) return true;
    try {
      const meta = typeof selectedPolicy.nftMetadata === 'string' ? JSON.parse(selectedPolicy.nftMetadata) : (selectedPolicy.nftMetadata || null);
      if (meta && (meta.claimsEnabled === true || meta.triggered === true)) return true;
    } catch {}
    const s = (selectedPolicy.status || '').toLowerCase();
    if (s === 'claimable' || s === 'triggered') return true;
    return false;
  };

  return (
    <div className="min-h-screen bg-verdant-soft">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">My Policies</h1>
          <p className="text-gray-500">View and manage your insurance policies</p>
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
              <div className="mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full border-gray-300 text-gray-700 hover:bg-gray-100"
                  onClick={() => { setSelectedPolicy(p); setIsDrawerOpen(true); }}
                >
                  Manage
                </Button>
              </div>
            </div>
          )) : (
            <div className="border border-gray-200 bg-white p-6 text-center text-gray-500">No policies found. Consider purchasing a policy.</div>
          )}
        </div>

        {/* Desktop: Table */}
        <div className="hidden md:block bg-white border border-gray-200 overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead className="border-b border-gray-200">
              <tr>
                <th className="text-left p-4 font-medium text-gray-700">Policy Number</th>
                <th className="text-left p-4 font-medium text-gray-700">Crop Type</th>
                <th className="text-left p-4 font-medium text-gray-700">Premium</th>
                <th className="text-left p-4 font-medium text-gray-700">Coverage</th>
                <th className="text-left p-4 font-medium text-gray-700">End Date</th>
                <th className="text-left p-4 font-medium text-gray-700">Status</th>
                <th className="text-left p-4 font-medium text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {policies.length > 0 ? policies.map((policy, index) => (
                <tr key={policy.id} className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                  <td className="p-4 text-gray-800 font-medium">{policy.policyNumber || `POL-${policy.id?.slice(0, 8) || 'N/A'}`}</td>
                  <td className="p-4 text-gray-600">{policy.cropType || 'N/A'}</td>
                  <td className="p-4 text-gray-600">{Number(policy.premiumAmount || 0).toLocaleString()} HBAR</td>
                  <td className="p-4 text-gray-600">{Number(policy.coverageAmount || 0).toLocaleString()} HBAR</td>
                  <td className="p-4 text-gray-600">{policy.endDate ? new Date(policy.endDate).toLocaleDateString() : 'N/A'}</td>
                  <td className="p-4 align-middle">
                    <div className={`flex items-center ${getStatusTextClass(policy.status)}`}>
                      {getStatusIcon(policy.status)}
                      <span className="ml-1 capitalize">{policy.status || 'active'}</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-gray-300 text-gray-700 hover:bg-gray-100"
                      onClick={() => { setSelectedPolicy(policy); setIsDrawerOpen(true); }}
                    >
                      Manage
                    </Button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-gray-500">
                    No policies found. Consider purchasing a policy.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Summary Stats removed as requested */}
      </div>
      {/* Right Drawer (Framer Motion, mirror insurer) */}
      <AnimatePresence>
        {isDrawerOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.25, ease: 'easeOut' } }}
              exit={{ opacity: 0, transition: { duration: 0.2, ease: 'easeIn' } }}
              onClick={() => setIsDrawerOpen(false)}
            />
            <motion.aside
              className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-white border-l border-neutral-200 p-6 flex flex-col will-change-transform transform-gpu"
              initial={{ x: '100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1, transition: { type: 'spring', stiffness: 220, damping: 34 } }}
              exit={{ x: '100%', opacity: 0, transition: { duration: 0.3, ease: 'easeIn' } }}
            >
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-xl font-semibold text-neutral-900">Manage Policy</h2>
                <button onClick={() => setIsDrawerOpen(false)} className="p-2 text-neutral-500 hover:text-neutral-800"><X className="w-5 h-5" /></button>
              </div>
              {selectedPolicy ? (
                <div className="space-y-4 flex-1 overflow-y-auto mt-10">
                  <div>
                    <div className="text-sm text-neutral-500">Policy</div>
                    <div className="text-neutral-900 font-medium">{resolveField(selectedPolicy, ['policyName','name','title']) || selectedPolicy.policyName || selectedPolicy.policyNumber || `POL-${selectedPolicy.id?.slice(0,8)}`}</div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-neutral-500">Crop</div>
                      <div className="text-neutral-900">{resolveField(selectedPolicy, ['cropType','crop','type']) || selectedPolicy.cropType || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-neutral-500">Status</div>
                      <div className={`text-neutral-900 capitalize ${getStatusTextClass(selectedPolicy.status)}`}>{selectedPolicy.status || 'active'}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-neutral-500">Start date</div>
                      <div className="text-neutral-900">{(() => { const v = resolveField(selectedPolicy, ['startDate','start','coverageStart','start_date']); return v ? new Date(v).toLocaleDateString() : (selectedPolicy.startDate ? new Date(selectedPolicy.startDate).toLocaleDateString() : 'N/A'); })()}</div>
                    </div>
                    <div>
                      <div className="text-sm text-neutral-500">End date</div>
                      <div className="text-neutral-900">{(() => { const v = resolveField(selectedPolicy, ['endDate','end','coverageEnd','end_date']); return v ? new Date(v).toLocaleDateString() : (selectedPolicy.endDate ? new Date(selectedPolicy.endDate).toLocaleDateString() : 'N/A'); })()}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-neutral-500">Country</div>
                      <div className="text-neutral-900">{resolveField(selectedPolicy, ['country','countryName']) || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-neutral-500">Region</div>
                      <div className="text-neutral-900">{resolveField(selectedPolicy, ['region','regionName','state']) || 'N/A'}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-neutral-500">Latitude</div>
                      <div className="text-neutral-900">{resolveField(selectedPolicy, ['latitude','lat']) ?? 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-neutral-500">Longitude</div>
                      <div className="text-neutral-900">{resolveField(selectedPolicy, ['longitude','lng','lon']) ?? 'N/A'}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-neutral-500">Trigger</div>
                      <div className="text-neutral-900">{resolveField(selectedPolicy, ['insuranceTrigger','trigger','triggerType']) || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-neutral-500">Threshold</div>
                      <div className="text-neutral-900">{resolveField(selectedPolicy, ['triggerThreshold','threshold']) || 'N/A'}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-neutral-500">Premium</div>
                      <div className="text-neutral-900">{Number((resolveField(selectedPolicy, ['premiumAmount','premium','premiumPerPolicy']) ?? selectedPolicy.premiumAmount) || 0).toLocaleString()} HBAR</div>
                    </div>
                    <div>
                      <div className="text-sm text-neutral-500">Coverage</div>
                      <div className="text-neutral-900">{Number((resolveField(selectedPolicy, ['coverageAmount','coverage','coveragePerPolicy']) ?? selectedPolicy.coverageAmount) || 0).toLocaleString()} HBAR</div>
                    </div>
                  </div>
                  <div className="pt-14 mt-8">
                    <div className="relative group inline-block w-full">
                      <Button
                        className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white whitespace-nowrap w-full py-2.5 disabled:opacity-60 disabled:cursor-not-allowed"
                        onClick={() => navigate('/farmer/payouts')}
                        disabled={!isPayoutClaimable()}
                      >
                        <BadgeDollarSign className="w-4 h-4 mr-2" /> Claim Payout
                      </Button>
                      {!isPayoutClaimable() && (
                        <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 rounded bg-black px-2 py-1 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          Payout available after trigger conditions are met
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : null}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FarmerMyPolicies;
