import React, { useState } from 'react';
import { Shield, Wallet, X, User, Phone, MapPin, Building } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { requestNonce, verifyWallet, registerWallet } from '../services/api';
import { connectHashpack, signMessage } from '../services/hashpack';
import { connectHWC, getHederaAccountFromSession, signMessageHWC, hasHWC } from '../services/hederaWalletConnect';

const AuthPage = ({ onLogin, onClose, onWalletConnect }) => {
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const [accountId, setAccountId] = useState('');
  const [publicKey, setPublicKey] = useState('');
  const [nonce, setNonce] = useState('');
  const [tempToken, setTempToken] = useState('');
  const [step, setStep] = useState('connect');
  const [mobileLink, setMobileLink] = useState(null);
  const [form, setForm] = useState({
    role: 'farmer',
    firstName: '',
    lastName: '',
    phone: '',
    address: '',
    city: '',
    country: '',
    farmName: '',
    farmSize: '',
    cropType: '',
    soilType: '',
    companyName: ''
  });
  const [error, setError] = useState('');

  const connectWallet = async () => {
    if (loading || connected) return; // Prevent multiple simultaneous requests and if already connected

    try {
      setError('');
      setLoading(true);
      let connectedAccountId = '';
      const isMobile = typeof navigator !== 'undefined' && /iphone|ipad|ipod|android/i.test(navigator.userAgent);
      if (isMobile) {
        try {
          const session = await connectHWC();
          const acc = getHederaAccountFromSession(session);
          if (!acc) throw new Error('No Hedera account from wallet');
          connectedAccountId = acc;
          setAccountId(acc);
        } catch (e2) {
          setError(e2?.message || 'Mobile wallet connection failed');
          setLoading(false);
          return;
        }
      } else {
        const res = await connectHashpack();
        if (!res?.accountId) {
          setError('Failed to detect HashPack account. Ensure the extension is active and allowed for this site.');
          setLoading(false);
          return;
        }
        connectedAccountId = res.accountId;
        setAccountId(connectedAccountId);
      }
      
      await new Promise(resolve => setTimeout(resolve, 500));
      try {
        const n = await requestNonce({ accountId: connectedAccountId, publicKey: '' });
        setNonce(n.nonce);
      } catch (err) {
        console.error('Nonce request failed:', err);
        setError(err?.response?.data?.error || err?.message || 'Nonce request failed');
        setLoading(false);
        return;
      }
      setConnected(true);
      onWalletConnect?.();
      setLoading(false);
    } catch (e) {
      console.error(e);

      if (e?.response?.status === 429) {
        setError('Too many requests. Please try again later.');
      } else {
        setError(e?.response?.data?.error || e?.message || 'Wallet connection error');
      }

      setLoading(false);
    }
  };

  const signAndVerify = async () => {
    try {
      setError('');
      setLoading(true);
      if (!nonce) throw new Error('No nonce available to sign');
      let signature;
      if (hasHWC() && /iphone|ipad|ipod|android/i.test(navigator.userAgent)) {
        const res = await signMessageHWC(accountId, `Sign this nonce to authenticate: ${nonce}`);
        signature = res?.signature || res;
      } else {
        signature = await signMessage({ accountId, message: `Sign this nonce to authenticate: ${nonce}` });
      }
      let resp;
      try {
        resp = await verifyWallet({ accountId, publicKey: '', nonce, signature });
      } catch (err) {
        console.error('Verify failed:', err);
        setError(err?.response?.data?.error || err?.message || 'Verify failed');
        setLoading(false);
        return;
      }
      if (resp?.success) {
        localStorage.setItem('token', resp.token);
        onLogin?.(resp.user);
        onClose?.();
      } else if (resp?.requiresRegistration && resp?.tempToken) {
        console.log('👤 User not found in database, starting registration process');
        setTempToken(resp.tempToken);
        setStep('register');
      } else {
        setError(resp?.error || 'Authentication failed');
      }
      setLoading(false);
    } catch (e) {
      console.error(e);
      setError(e?.message || 'Signature error');
      setLoading(false);
    }
  };

  const submitRegistration = async () => {
    try {
      setError('');
      
      if (!form.firstName.trim() || !form.lastName.trim()) {
        setError('Please fill in first and last name');
        return;
      }
      
      setLoading(true);
      const resp = await registerWallet({ tempToken, payload: form });
      if (resp?.success) {
        localStorage.setItem('token', resp.token);
        onLogin?.(resp.user);
        onClose?.();
      } else {
        setError(resp?.error || 'Failed to complete registration');
      }
      setLoading(false);
    } catch (e) {
      console.error(e);
      setError(e?.message || 'Registration error');
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white border border-gray-200 rounded-xl overflow-hidden max-h-[90vh] flex flex-col">
      {onClose && (
        <button onClick={onClose} className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-lg transition-colors z-10">
          <X className="h-5 w-5 text-gray-400" />
        </button>
      )}

      
      <div className="text-center p-6 border-b border-gray-200 flex-shrink-0">
        <div className="w-12 h-12 bg-[#2E7D32] rounded-full flex items-center justify-center mx-auto mb-4">
          <Shield className="w-6 h-6 text-white" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          {step === 'connect' ? 'Connect Wallet' : 'Complete Registration'}
        </h2>
        <p className="text-sm text-gray-600">
          {step === 'connect' ? 'Authenticate with your Hedera wallet (HashPack)' : 'Tell us about you'}
        </p>
      </div>

      
      <div className="p-6 space-y-4 overflow-y-auto flex-1 mobile-modal-scroll">
        {error && (
          <div className="text-sm text-red-600 bg-red-50 border border-red-200 p-4 rounded-lg">
            {error}
          </div>
        )}

        {step === 'connect' && (
          <div className="space-y-4">
            {!connected ? (
              <>
              
                <div className="hidden sm:block">
                  <button
                    onClick={connectWallet}
                    disabled={loading}
                    className="w-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white py-3 px-6 rounded-xl font-semibold transition-colors flex items-center justify-center disabled:opacity-50"
                  >
                    <img src="/icon-white-trans.png" alt="HashPack" className="w-6 h-6 mr-2" />
                    {loading ? 'Connecting...' : 'Connect HashPack'}
                  </button>
                </div>
                
                <div className="block sm:hidden">
                  <button
                    onClick={connectWallet}
                    disabled={loading}
                    className="w-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white py-3 px-6 rounded-xl font-semibold transition-colors flex items-center justify-center disabled:opacity-50"
                  >
                    <img src="/icon-white-trans.png" alt="HashPack" className="w-6 h-6 mr-2" />
                    {loading ? 'Connecting...' : 'Connect HashPack'}
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div className="text-center text-sm text-gray-600">
                  Connected to account: <span className="font-mono font-medium">{accountId}</span>
                </div>
                <button
                  onClick={signAndVerify}
                  disabled={loading}
                  className="w-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white py-3 px-6 rounded-xl font-semibold transition-colors disabled:opacity-50"
                >
                  {loading ? 'Signing...' : 'Sign & Continue'}
                </button>
              </div>
            )}
          </div>
        )}

        {step === 'register' && (
          <div className="space-y-4">
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full p-2.5 border border-gray-300 outline-none rounded-lg text-sm"
              >
                <option value="farmer">Farmer</option>
                <option value="insurance_company">Insurance Company</option>
              </select>
            </div>

            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  First Name
                </label>
                <input
                  placeholder="John"
                  className="w-full p-2.5 border border-gray-300 outline-none rounded-lg text-sm"
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Last Name
                </label>
                <input
                  placeholder="Doe"
                  className="w-full p-2.5 border border-gray-300 outline-none rounded-lg text-sm"
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  required
                />
              </div>
            </div>

            
            {form.role === 'farmer' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Farm Name
                </label>
                <input
                  placeholder="Green Valley Farm"
                  className="w-full p-2.5 border border-gray-300 outline-none rounded-lg text-sm"
                  value={form.farmName}
                  onChange={(e) => setForm({ ...form, farmName: e.target.value })}
                />
              </div>
            )}

            {form.role === 'insurance_company' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Company Name
                </label>
                <input
                  placeholder="ABC Insurance Co."
                  className="w-full p-2.5 border border-gray-300 outline-none rounded-lg text-sm"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                />
              </div>
            )}

            
            <div className="pt-4 border-t border-gray-200 mt-6">
              <button
                onClick={submitRegistration}
                disabled={loading}
                className="w-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white py-2.5 px-6 rounded-lg font-semibold transition-colors disabled:opacity-50 text-sm"
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuthPage;
