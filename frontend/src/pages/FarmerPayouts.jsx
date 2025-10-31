import React, { useState, useEffect } from 'react';
import { DollarSign, Calendar, CheckCircle, Clock, AlertTriangle, FileText } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { getClaims, createClaim, getPurchasedPolicies } from '../services/api';

const FarmerPayouts = () => {
  const [payouts, setPayouts] = useState([]);
  const [policies, setPolicies] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const claimsResponse = await getClaims();
        const claims = claimsResponse?.data || [];

        const payoutsData = claims.map(claim => ({
          id: claim.id,
          policyName: claim.policy?.policyNumber || `Policy ${claim.policyId?.slice(0, 8) || 'N/A'}`,
          claimDate: claim.incidentDate ? new Date(claim.incidentDate).toLocaleDateString() : 'N/A',
          amount: Number(claim.approvedAmount || claim.claimedAmount || 0),
          status: claim.status,
          description: claim.description || `${claim.type} claim`,
          payoutDate: claim.paymentDate ? new Date(claim.paymentDate).toLocaleDateString() : null
        }));

        setPayouts(payoutsData);

        const policiesResponse = await getPurchasedPolicies();
        setPolicies(policiesResponse?.data || []);

      } catch (error) {
        console.error('Failed to load data:', error);
      }
    };

    loadData();
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'paid':
        return 'text-green-600 bg-green-100 border-green-200';
      case 'approved':
        return 'text-blue-600 bg-blue-100 border-blue-200';
      case 'pending':
        return 'text-yellow-600 bg-yellow-100 border-yellow-200';
      case 'rejected':
        return 'text-red-600 bg-red-100 border-red-200';
      default:
        return 'text-gray-600 bg-gray-100 border-gray-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="w-4 h-4" />;
      case 'approved':
        return <CheckCircle className="w-4 h-4" />;
      case 'pending':
        return <Clock className="w-4 h-4" />;
      case 'rejected':
        return <AlertTriangle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const handleFileClaim = async () => {
    if (policies.length === 0) {
      console.warn('You need to have at least one policy to file a claim');
      return;
    }

    const policyId = policies[0].id;
    const claimData = {
      policyId,
      type: 'weather_damage',
      description: 'Crop damage due to weather conditions',
      incidentDate: new Date().toISOString(),
      claimedAmount: 10000
    };

    try {
      await createClaim(claimData);
      const response = await getClaims();
      const claims = response?.data || [];
      const payoutsData = claims.map(claim => ({
        id: claim.id,
        policyName: claim.policy?.policyNumber || `Policy ${claim.policyId?.slice(0, 8) || 'N/A'}`,
        claimDate: claim.incidentDate ? new Date(claim.incidentDate).toLocaleDateString() : 'N/A',
        amount: Number(claim.approvedAmount || claim.claimedAmount || 0),
        status: claim.status,
        description: claim.description || `${claim.type} claim`,
        payoutDate: claim.paymentDate ? new Date(claim.paymentDate).toLocaleDateString() : null
      }));
      setPayouts(payoutsData);

    } catch (error) {
      console.error('Failed to file claim:', error);
    }
  };

  const totalPaid = payouts.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);
  const totalPending = payouts.filter(p => p.status === 'pending' || p.status === 'approved').reduce((sum, p) => sum + p.amount, 0);

  const handleExportReport = () => {
    try {
      const rows = payouts && payouts.length ? payouts : [];
      const headers = ['Policy', 'Claim Date', 'Amount (HBAR)', 'Status', 'Description', 'Payout Date'];
      const csv = [headers.join(',')]
        .concat(
          rows.map((r) => [
            JSON.stringify(r.policyName || ''),
            JSON.stringify(r.claimDate || ''),
            String(r.amount ?? ''),
            JSON.stringify(r.status || ''),
            JSON.stringify(r.description || ''),
            JSON.stringify(r.payoutDate || '')
          ].join(','))
        )
        .join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const ts = new Date().toISOString().slice(0, 10);
      a.download = `payouts-${ts}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Export failed:', e);
    }
  };

  return (
    <div className="min-h-screen bg-verdant-soft">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Payouts</h1>
          <p className="text-gray-500">Track your insurance payouts and claims</p>
        </div>

        {/* Summary Stats */}
        <div className="mb-6 sm:mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          <div className="border border-gray-200 bg-white p-6">
            <div className="flex items-center">
              <CheckCircle className="w-6 h-6 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 mb-1">Total Received</p>
                <p className="text-2xl font-semibold text-gray-800">{totalPaid.toLocaleString()} HBAR</p>
              </div>
            </div>
          </div>

          <div className="border border-gray-200 bg-white p-6">
            <div className="flex items-center">
              <Clock className="w-6 h-6 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 mb-1">Pending Payouts</p>
                <p className="text-2xl font-semibold text-gray-800">{totalPending.toLocaleString()} HBAR</p>
              </div>
            </div>
          </div>

          <div className="border border-gray-200 bg-white p-6">
            <div className="flex items-center">
              <FileText className="w-6 h-6 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 mb-1">Total Claims</p>
                <p className="text-2xl font-semibold text-gray-800">{payouts.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Payouts */}
        <div className="flex items-center justify-end mb-4">
          <Button className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white" onClick={handleExportReport}>
            <FileText className="w-4 h-4 mr-2" />
            Export Report
          </Button>
        </div>
        {/* Mobile: Card List */}
        <div className="block md:hidden space-y-3">
          {payouts.length > 0 ? payouts.map((p) => (
            <div key={`m-${p.id}`} className="border border-gray-200 bg-white p-4">
              <div className="flex items-start justify-between mb-2">
                <div className="text-gray-800 font-semibold truncate pr-3">{p.policyName}</div>
                <div className={`flex items-center gap-1 ${getStatusColor(p.status).split(' ')[0]}`}>
                  {getStatusIcon(p.status)}
                  <span className="capitalize text-sm">{p.status}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-gray-500">Claim Date</div>
                  <div className="text-gray-800">{p.claimDate}</div>
                </div>
                <div>
                  <div className="text-gray-500">Amount</div>
                  <div className="text-gray-800 font-medium">{p.amount.toLocaleString()} HBAR</div>
                </div>
                <div className="col-span-2">
                  <div className="text-gray-500">Description</div>
                  <div className="text-gray-800">{p.description}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-gray-500">Payout Date</div>
                  <div className="text-gray-800">{p.payoutDate || 'Pending'}</div>
                </div>
              </div>
            </div>
          )) : (
            <div className="border border-gray-200 bg-white p-6 text-center text-gray-500">No payouts found.</div>
          )}
        </div>

        {/* Desktop: Table */}
        <div className="hidden md:block bg-white border border-gray-200 overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead className="border-b border-gray-200">
              <tr>
                <th className="text-left p-4 font-medium text-gray-700">Policy Name</th>
                <th className="text-left p-4 font-medium text-gray-700">Claim Date</th>
                <th className="text-left p-4 font-medium text-gray-700">Amount</th>
                <th className="text-left p-4 font-medium text-gray-700">Status</th>
                <th className="text-left p-4 font-medium text-gray-700">Description</th>
                <th className="text-left p-4 font-medium text-gray-700">Payout Date</th>
              </tr>
            </thead>
            <tbody>
              {payouts.length > 0 ? payouts.map((payout, index) => (
                <tr key={payout.id} className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                  <td className="p-4 text-gray-800 font-medium">{payout.policyName}</td>
                  <td className="p-4 text-gray-600">{payout.claimDate}</td>
                  <td className="p-4 text-gray-600 font-medium">{payout.amount.toLocaleString()} HBAR</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 text-xs font-medium border ${getStatusColor(payout.status)}`}>
                      <div className="flex items-center">
                        {getStatusIcon(payout.status)}
                        <span className="ml-1 capitalize">{payout.status}</span>
                      </div>
                    </span>
                  </td>
                  <td className="p-4 text-gray-600">{payout.description}</td>
                  <td className="p-4 text-gray-600">{payout.payoutDate || 'Pending'}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-500">
                    No payouts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* File Claim Section removed as requested */}

        {/* Recent Activity */}
        <div className="mt-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-6">Recent Activity</h3>
          <div className="space-y-3">
            {payouts.slice(0, 3).map((payout) => (
              <div key={payout.id} className="border border-gray-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    {getStatusIcon(payout.status)}
                    <div className="ml-3">
                      <p className="text-gray-800 font-medium">
                        {payout.status === 'paid' ? 'Payout received' :
                         payout.status === 'approved' ? 'Claim approved' :
                         payout.status === 'pending' ? 'Claim submitted' : 'Claim update'}
                      </p>
                      <p className="text-sm text-gray-500">{payout.policyName} - {payout.amount.toLocaleString()} HBAR</p>
                    </div>
                  </div>
                  <div className="text-right text-sm text-gray-500">
                    {payout.payoutDate || payout.claimDate}
                  </div>
                </div>
              </div>
            ))}

            {/* Show placeholder if no recent activities */}
            {payouts.length === 0 && (
              <div className="border border-gray-200 bg-white p-4">
                <div className="text-center text-gray-500">
                  <FileText className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                  <p>No recent payout activities</p>
                  <p className="text-sm">Your payout history will appear here</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FarmerPayouts;
