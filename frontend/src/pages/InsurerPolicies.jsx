import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit, Plus, CheckCircle, Users, DollarSign, Wallet, Shield, X } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { getPolicies, getPolicyAnalytics, policiesAPI } from '../services/api';
import { withdrawPremiums, withdrawCoverageForPolicy } from '../services/hedera';
import { AnimatePresence, motion } from 'framer-motion';

const InsurerPolicies = () => {
  const navigate = useNavigate();
  const [policies, setPolicies] = useState([]);
  const [withdrawable, setWithdrawable] = useState({ deposits: '0', premiums: '0' });
  const [withdrawing, setWithdrawing] = useState({ premiums: false });
  const [analytics, setAnalytics] = useState({ mostPopularCrop: 'N/A', averagePremium: 0, highestCoverage: 0 });
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const policiesResponse = await getPolicies();
        setPolicies(policiesResponse?.data || []);
        try {
          const w = await policiesAPI.getEscrowWithdrawable();
          if (w?.success && w?.data) setWithdrawable(w.data);
        } catch {}
        const analyticsResponse = await getPolicyAnalytics();
        if (analyticsResponse?.success && analyticsResponse?.data) {
          const d = analyticsResponse.data;
          const mostPopularCrop = d.policiesByCrop?.sort((a, b) => b.count - a.count)[0]?.cropType || 'N/A';
          const averagePremium = d.overview?.totalPremiums && d.overview?.totalPolicies
            ? Math.round(d.overview.totalPremiums / d.overview.totalPolicies)
            : 0;
          const highestCoverage = Math.max(...(d.policiesByCrop?.map(c => c.totalCoverage) || [0]), 0);
          setAnalytics({ mostPopularCrop, averagePremium, highestCoverage });
        }
      } catch (e) { console.error(e); }
    };
    loadData();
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

  const totalActivePolicies = policies.filter(p => p.status === 'active').length;
  const totalFarmers = policies.filter(p => p.userId).length;
  const totalPremiums = policies.reduce((sum, p) => sum + (Number(p.premiumAmount || 0) * Number(p.soldQuantity || 0)), 0);

  const canWithdrawPremiums = Number(withdrawable.premiums || 0) > 0;

  const onWithdrawPremiums = async () => {
    try {
      setWithdrawing({ premiums: true });
      await withdrawPremiums();
      const w = await policiesAPI.getEscrowWithdrawable();
      if (w?.success && w?.data) setWithdrawable(w.data);
    } catch (e) {
      console.error(e);
    } finally {
      setWithdrawing({ premiums: false });
    }
  };

  const openManage = (policy) => {
    setSelectedPolicy(policy);
    setIsDrawerOpen(true);
  };

  const closeManage = () => {
    setIsDrawerOpen(false);
    setSelectedPolicy(null);
  };

  const isCoverageWithdrawable = () => {
    if (!selectedPolicy?.endDate) return false;
    try {
      const now = Date.now();
      const end = new Date(selectedPolicy.endDate).getTime();
      return now > end;
    } catch { return false; }
  };

  const handleWithdrawCoverage = async () => {
    if (!selectedPolicy) return;
    try {
      await withdrawCoverageForPolicy(selectedPolicy.policyNumber || selectedPolicy.id);
    } catch (e) { console.error(e); }
  };

  const handleCreatePolicy = () => navigate('/insurer/create-policy');

  const resolveMetaField = (p, key) => {
    if (!p) return undefined;
    if (p[key] !== undefined && p[key] !== null && p[key] !== '') return p[key];
    try {
      const meta = typeof p.nftMetadata === 'string' ? JSON.parse(p.nftMetadata) : (p.nftMetadata || null);
      if (meta && meta[key] !== undefined && meta[key] !== null && meta[key] !== '') return meta[key];
    } catch {}
    return undefined;
  };

  return (
    <div className="min-h-screen bg-verdant-soft">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Policies</h1>
            <p className="text-gray-500">Manage your insurance policies</p>
          </div>
          <Button className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white" onClick={handleCreatePolicy}>
            <Plus className="w-4 h-4 mr-2" />
            Create Policy
          </Button>
        </div>

        {/* Stats */}
        <div className="mb-6 sm:mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          <div className="border border-gray-200 bg-white p-6"><div className="flex items-center">
            <CheckCircle className="w-6 h-6 text-gray-400 mr-3" />
            <div><p className="text-sm text-gray-500 mb-1">Active Policies</p><p className="text-2xl font-semibold text-gray-800">{totalActivePolicies}</p></div>
          </div></div>
          <div className="border border-gray-200 bg-white p-6"><div className="flex items-center">
            <Users className="w-6 h-6 text-gray-400 mr-3" />
            <div><p className="text-sm text-gray-500 mb-1">Total Farmers</p><p className="text-2xl font-semibold text-gray-800">{totalFarmers}</p></div>
          </div></div>
          <div className="border border-gray-200 bg-white p-6"><div className="flex items-center">
            <DollarSign className="w-6 h-6 text-gray-400 mr-3" />
            <div><p className="text-sm text-gray-500 mb-1">Total Premiums</p><p className="text-2xl font-semibold text-gray-800">{totalPremiums.toLocaleString()} HBAR</p></div>
          </div></div>
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {policies.length > 0 ? policies.map((p) => (
            <div key={p.id} className="border border-gray-200 bg-white p-5 hover:shadow-sm transition">
              <div className="mb-3">
                <h3 className="text-lg font-semibold text-gray-800 truncate">{p.policyName || p.policyNumber || `POL-${p.id?.slice(0, 8)}`}</h3>
              </div>
              <div className="text-sm text-gray-600 space-y-1">
                <div><span className="text-gray-500">Crop:</span> {p.cropType || 'N/A'}</div>
                <div><span className="text-gray-500">End date:</span> {p.endDate ? new Date(p.endDate).toLocaleDateString() : 'N/A'}</div>
              </div>
              <div className="mt-4 flex justify-between items-center">
                <div className="text-xs text-gray-500">Status: <span className="capitalize">{p.status || 'active'}</span></div>
                <Button variant="outline" className="border-gray-300 text-gray-700" onClick={() => openManage(p)}>Manage</Button>
              </div>
            </div>
          )) : (
            <div className="col-span-full text-center text-gray-500 py-12">No policies found. Create your first policy.</div>
          )}
        </div>

        {/* Removed Escrow Summary / Actions / Pricing Helper as requested */}
      </div>

      {/* Right Drawer (Framer Motion) */}
      <AnimatePresence>
        {isDrawerOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.25, ease: 'easeOut' } }}
              exit={{ opacity: 0, transition: { duration: 0.2, ease: 'easeIn' } }}
              onClick={closeManage}
            />
            <motion.aside
              className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-white border-l border-neutral-200 p-6 flex flex-col will-change-transform transform-gpu"
              initial={{ x: '100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1, transition: { type: 'spring', stiffness: 220, damping: 34 } }}
              exit={{ x: '100%', opacity: 0, transition: { duration: 0.3, ease: 'easeIn' } }}
            >
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-xl font-semibold text-neutral-900">Manage Policy</h2>
                <button onClick={closeManage} className="p-2 text-neutral-500 hover:text-neutral-800"><X className="w-5 h-5" /></button>
              </div>
              {selectedPolicy ? (
                <div className="space-y-4 flex-1 overflow-y-auto mt-10">
                  <div>
                    <div className="text-sm text-neutral-500">Name</div>
                    <div className="text-neutral-900 font-medium">{selectedPolicy.policyName || selectedPolicy.policyNumber || `POL-${selectedPolicy.id?.slice(0,8)}`}</div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-neutral-500">Crop</div>
                      <div className="text-neutral-900">{selectedPolicy.cropType || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-neutral-500">Sold / Total</div>
                      <div className="text-neutral-900">{`${Number(selectedPolicy.soldQuantity || 0)}/${Number(selectedPolicy.maxQuantity || 0)}`}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-neutral-500">Start date</div>
                      <div className="text-neutral-900">{(() => { const v = resolveMetaField(selectedPolicy, 'startDate'); return v ? new Date(v).toLocaleDateString() : (selectedPolicy.startDate ? new Date(selectedPolicy.startDate).toLocaleDateString() : 'N/A'); })()}</div>
                    </div>
                    <div>
                      <div className="text-sm text-neutral-500">End date</div>
                      <div className="text-neutral-900">{(() => { const v = resolveMetaField(selectedPolicy, 'endDate'); return v ? new Date(v).toLocaleDateString() : (selectedPolicy.endDate ? new Date(selectedPolicy.endDate).toLocaleDateString() : 'N/A'); })()}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-neutral-500">Country</div>
                      <div className="text-neutral-900">{resolveMetaField(selectedPolicy, 'country') || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-neutral-500">Region</div>
                      <div className="text-neutral-900">{resolveMetaField(selectedPolicy, 'region') || 'N/A'}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-neutral-500">Latitude</div>
                      <div className="text-neutral-900">{resolveMetaField(selectedPolicy, 'latitude') ?? 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-neutral-500">Longitude</div>
                      <div className="text-neutral-900">{resolveMetaField(selectedPolicy, 'longitude') ?? 'N/A'}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-neutral-500">Trigger</div>
                      <div className="text-neutral-900">{resolveMetaField(selectedPolicy, 'insuranceTrigger') || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-neutral-500">Threshold</div>
                      <div className="text-neutral-900">{resolveMetaField(selectedPolicy, 'triggerThreshold') || 'N/A'}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-neutral-500">Coverage (per policy)</div>
                      <div className="text-neutral-900">{Number(selectedPolicy.coverageAmount || 0).toLocaleString()} HBAR</div>
                    </div>
                    <div>
                      <div className="text-sm text-neutral-500">Premium (per policy)</div>
                      <div className="text-neutral-900">{Number(selectedPolicy.premiumAmount || 0).toLocaleString()} HBAR</div>
                    </div>
                  </div>
                  <div className="pt-14 mt-8">
                    <div className="flex flex-col gap-4">
                      <div className="relative group inline-block w-full">
                        <Button className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white whitespace-nowrap w-full py-2.5" onClick={onWithdrawPremiums} disabled={!canWithdrawPremiums || withdrawing.premiums}>
                          <Wallet className="w-4 h-4 mr-2" /> {withdrawing.premiums ? 'Withdrawing…' : 'Withdraw Premiums'}
                        </Button>
                        {(!canWithdrawPremiums || withdrawing.premiums) && (
                          <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 rounded bg-black px-2 py-1 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            No premiums available to withdraw
                          </div>
                        )}
                      </div>
                      <div className="relative group inline-block w-full">
                        <Button className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white whitespace-nowrap w-full py-2.5" onClick={handleWithdrawCoverage} disabled={!isCoverageWithdrawable()}>
                          <Shield className="w-4 h-4 mr-2" /> Withdraw Coverage
                        </Button>
                        {!isCoverageWithdrawable() && (
                          <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 rounded bg-black px-2 py-1 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            Coverage can be withdrawn after end date
                          </div>
                        )}
                      </div>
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

export default InsurerPolicies;
