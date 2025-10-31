import React, { useState, useEffect } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Wallet, CreditCard, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { getFinancialSummary, getFinancialTransactions, getPolicies } from '../services/api';

const InsurerFinances = () => {
  const [financials, setFinancials] = useState({
    totalPremiums: 0,
    totalPayouts: 0,
    currentBalance: 0,
    monthlyRevenue: 0
  });
  const [transactions, setTransactions] = useState([]);
  const [monthlyRevenue, setMonthlyRevenue] = useState([]);

  useEffect(() => {
    const loadFinancialData = async () => {
      try {
        const summaryResp = await getFinancialSummary();
        if (summaryResp.success) setFinancials(summaryResp.data);
      } catch (e) {
        console.warn('Summary load failed:', e?.message || e);
      }

      let txData = [];
      try {
        const transactionsResp = await getFinancialTransactions();
        if (transactionsResp.success) {
          txData = transactionsResp.data || [];
          setTransactions(txData);
        }
      } catch (e) {
        console.warn('Transactions load failed:', e?.message || e);
      }

      if (!txData || txData.length === 0) {
        try {
          const policiesResp = await getPolicies();
          const policies = policiesResp?.data || [];
          const fallbackTx = policies
            .filter(p => Number(p.soldQuantity || 0) > 0)
            .map(p => {
              const dateStr = p.updatedAt || p.createdAt || p.endDate || null;
              const d = dateStr ? new Date(dateStr) : null;
              return {
                id: `policy-${p.id}`,
                type: 'premium',
                description: `Premiums for ${p.policyName || p.policyNumber || 'Policy'}`,
                farmer: '—',
                amount: Number(p.premiumAmount || 0) * Number(p.soldQuantity || 0),
                date: d ? d.toISOString().slice(0, 10) : null,
                status: 'completed'
              };
            })
            .filter(t => t.date)
            .sort((a, b) => (a.date < b.date ? 1 : -1));
          if (fallbackTx.length > 0) {
            txData = fallbackTx;
            setTransactions(txData);
          }
        } catch (e) {
          console.warn('Fallback transactions derivation failed:', e?.message || e);
        }
      }

      try {
        const policiesResp = await getPolicies();
        const policies = policiesResp?.data || [];
        const byMonth = new Map();
        policies.forEach(p => {
          const dateStr = p.updatedAt || p.createdAt || p.endDate || null;
          const d = dateStr ? new Date(dateStr) : null;
          if (!d || isNaN(d)) return;
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          const amount = Number(p.premiumAmount || 0) * Number(p.soldQuantity || 0);
          byMonth.set(key, (byMonth.get(key) || 0) + amount);
        });
        txData.forEach(tx => {
          const d = tx.date ? new Date(tx.date) : null;
          if (!d || isNaN(d)) return;
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          byMonth.set(key, (byMonth.get(key) || 0) + Number(tx.amount || 0));
        });
        const breakdown = Array.from(byMonth.entries())
          .map(([month, amount]) => ({ month, amount }))
          .sort((a, b) => a.month.localeCompare(b.month));
        setMonthlyRevenue(breakdown);
      } catch (e) {
        console.warn('Monthly revenue derivation failed:', e?.message || e);
      }
    };

    loadFinancialData();
  }, []);

  const getTransactionIcon = (type) => {
    return type === 'premium' ? (
      <ArrowUpRight className="w-4 h-4 text-green-600" />
    ) : (
      <ArrowDownRight className="w-4 h-4 text-red-600" />
    );
  };

  const getAmountColor = (amount) => {
    return amount > 0 ? 'text-green-600' : 'text-red-600';
  };

  const formatAmount = (amount) => {
    const sign = amount > 0 ? '+' : '';
    return `${sign}${Math.abs(amount).toLocaleString()} HBAR`;
  };

  const handleExportReport = () => {
    try {
      const rows = transactions && transactions.length ? transactions : [];
      const headers = ['Transaction', 'Farmer', 'Amount (HBAR)', 'Date', 'Status', 'Type'];
      const csv = [headers.join(',')]
        .concat(
          rows.map((t) => [
            JSON.stringify(t.description || ''),
            JSON.stringify(t.farmer || ''),
            String(t.amount ?? ''),
            JSON.stringify(t.date || ''),
            JSON.stringify(t.status || ''),
            JSON.stringify(t.type || '')
          ].join(','))
        )
        .join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      a.download = `transactions-${ts}.csv`;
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
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Finances</h1>
          <p className="text-gray-500">Financial overview and transaction history</p>
        </div>

        {/* Financial Overview */}
        <div className="mb-6 sm:mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="border border-gray-200 bg-white p-6">
            <div className="flex items-center">
              <DollarSign className="w-6 h-6 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 mb-1">Total Premiums</p>
                <p className="text-2xl font-semibold text-gray-800">{financials.totalPremiums.toLocaleString()} HBAR</p>
              </div>
            </div>
          </div>

          <div className="border border-gray-200 bg-white p-6">
            <div className="flex items-center">
              <TrendingDown className="w-6 h-6 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 mb-1">Total Payouts</p>
                <p className="text-2xl font-semibold text-gray-800">{financials.totalPayouts.toLocaleString()} HBAR</p>
              </div>
            </div>
          </div>

          <div className="border border-gray-200 bg-white p-6">
            <div className="flex items-center">
              <Wallet className="w-6 h-6 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 mb-1">Current Balance</p>
                <p className="text-2xl font-semibold text-green-600">{financials.currentBalance.toLocaleString()} HBAR</p>
              </div>
            </div>
          </div>

          <div className="border border-gray-200 bg-white p-6">
            <div className="flex items-center">
              <TrendingUp className="w-6 h-6 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 mb-1">Monthly Revenue</p>
                <p className="text-2xl font-semibold text-green-600">{financials.monthlyRevenue.toLocaleString()} HBAR</p>
              </div>
            </div>
          </div>
        </div>

        {/* Transaction History */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6">
            <h2 className="text-xl font-semibold text-gray-800">Transaction History</h2>
            <div className="flex space-x-2">
              <Button className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white" onClick={handleExportReport}>
                <CreditCard className="w-4 h-4 mr-2" />
                Export Report
              </Button>
            </div>
          </div>

          {/* Mobile: Card List */}
          <div className="block md:hidden space-y-3">
            {transactions.length > 0 ? transactions.map((t) => (
              <div key={`m-${t.id}`} className="border border-gray-200 bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {getTransactionIcon(t.type)}
                      <div className="text-gray-800 font-medium truncate">{t.description}</div>
                    </div>
                    <div className="mt-1 text-sm text-gray-500">{t.type === 'premium' ? 'Premium Payment' : 'Claim Payout'}</div>
                    <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <div className="text-gray-500">Farmer</div>
                        <div className="text-gray-800">{t.farmer || '—'}</div>
                      </div>
                      <div>
                        <div className="text-gray-500">Amount</div>
                        <div className={`font-semibold ${getAmountColor(t.amount)}`}>{formatAmount(t.amount)}</div>
                      </div>
                      <div>
                        <div className="text-gray-500">Date</div>
                        <div className="text-gray-800">{t.date || ''}</div>
                      </div>
                      <div>
                        <div className="text-gray-500">Status</div>
                        <span className="inline-block mt-0.5 px-2 py-1 text-xs font-medium text-green-600 bg-green-100 border border-green-200">Completed</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )) : (
              <div className="border border-gray-200 bg-white p-6 text-center text-gray-500">No transactions found.</div>
            )}
          </div>

          {/* Desktop: Table */}
          <div className="hidden md:block bg-white border border-gray-200 overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="border-b border-gray-200">
                <tr>
                  <th className="text-left p-4 font-medium text-gray-700">Transaction</th>
                  <th className="text-left p-4 font-medium text-gray-700">Farmer</th>
                  <th className="text-left p-4 font-medium text-gray-700">Amount</th>
                  <th className="text-left p-4 font-medium text-gray-700">Date</th>
                  <th className="text-left p-4 font-medium text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length > 0 ? transactions.map((transaction, index) => (
                  <tr key={transaction.id} className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                    <td className="p-4">
                      <div className="flex items-center">
                        {getTransactionIcon(transaction.type)}
                        <div className="ml-3">
                          <p className="text-gray-800 font-medium">{transaction.description}</p>
                          <p className="text-sm text-gray-500">{transaction.type === 'premium' ? 'Premium Payment' : 'Claim Payout'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-gray-600">{transaction.farmer || '—'}</td>
                    <td className={`p-4 font-medium ${getAmountColor(transaction.amount)}`}>
                      {formatAmount(transaction.amount)}
                    </td>
                    <td className="p-4 text-gray-600">{transaction.date}</td>
                    <td className="p-4">
                      <span className="px-2 py-1 text-xs font-medium text-green-600 bg-green-100 border border-green-200">
                        Completed
                      </span>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-gray-500">
                      No transactions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Financial Summary */
        }
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Revenue Breakdown */}
          <div className="border border-gray-200 bg-white p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Revenue Breakdown</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Premium Income</span>
                <span className="font-semibold text-green-600">{financials.totalPremiums.toLocaleString()} HBAR</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Claim Payouts</span>
                <span className="font-semibold text-red-600">-{financials.totalPayouts.toLocaleString()} HBAR</span>
              </div>
              <div className="border-t border-gray-200 pt-4">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-gray-800">Net Profit</span>
                  <span className="font-semibold text-green-600">
                    {(financials.totalPremiums - financials.totalPayouts).toLocaleString()} HBAR
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Monthly Revenue Breakdown */}
          <div className="border border-gray-200 bg-white p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Monthly Revenue</h3>
            <div className="space-y-2">
              {monthlyRevenue.length > 0 ? monthlyRevenue.map((m) => (
                <div key={m.month} className="flex items-center justify-between p-3 border border-gray-200">
                  <span className="text-gray-700">{m.month}</span>
                  <span className={`font-semibold ${m.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {m.amount.toLocaleString()} HBAR
                  </span>
                </div>
              )) : (
                <div className="text-gray-500 text-sm">No monthly revenue data</div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default InsurerFinances;
