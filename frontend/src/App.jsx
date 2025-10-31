import React, { useState, useEffect } from 'react';
import './styles/mobile-form.css';
import './styles/ui-tweaks.css';
import './utils/safeStorage';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ToastProvider, ToastViewport } from './components/ui/Toast';
import { setDisconnectCallback, disconnectHashpack } from './services/hashpack';

import Sidebar from './components/layout/Sidebar';
import NavbarFarmer from './components/NavbarFarmer';
import NavbarInsurer from './components/NavbarInsurer';
import HomePage from './pages/HomePage';
import AuthPage from './pages/AuthPage';
import FarmerDashboard from './pages/FarmerDashboard';
import InsuranceCompanyDashboard from './pages/InsuranceCompanyDashboard';
import CreatePolicyPage from './pages/CreatePolicyPage';
import CropMonitoringPage from './pages/CropMonitoringPage';
import FarmerMyPolicies from './pages/FarmerMyPolicies';
import FarmerBuyPolicy from './pages/FarmerBuyPolicy';
import FarmerPayouts from './pages/FarmerPayouts';
import FarmerProfile from './pages/FarmerProfile';
import InsurerPolicies from './pages/InsurerPolicies';
import InsurerFarmers from './pages/InsurerFarmers';
import InsurerFinances from './pages/InsurerFinances';
import InsurerProfile from './pages/InsurerProfile';
import MobileDesktopNotice from './pages/MobileDesktopNotice';

const useAuth = () => {
  const [user, setUser] = useState(null);
  const [walletConnected, setWalletConnected] = useState(false);
  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    setDisconnectCallback(disconnectWallet);
  }, []); // Only run once on mount

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userJson = localStorage.getItem('user');
    const walletStatus = localStorage.getItem('walletConnected');

    setUser(null);
    setWalletConnected(false);
    setUserRole(null);

    if (token && userJson) {
      try {
        const parsed = JSON.parse(userJson);
        setUser(parsed);
        setUserRole(parsed.role);
        setWalletConnected(true);
        
        localStorage.setItem('userRole', parsed.role);
        localStorage.setItem('walletConnected', 'true');
      } catch (error) {
        console.error('Failed to parse user from localStorage:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('userRole');
        localStorage.removeItem('walletConnected');
      }
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('userRole');
      localStorage.removeItem('walletConnected');
    }
  }, []); // Only run once on mount

  const login = (nextUser) => {
    setUser(nextUser);
    setUserRole(nextUser.role);
    setWalletConnected(true);
    try {
      localStorage.setItem('user', JSON.stringify(nextUser));
      localStorage.setItem('userRole', nextUser.role);
      localStorage.setItem('walletConnected', 'true');
    } catch {}
  };

  const logout = () => {
    setUser(null);
    setUserRole(null);
    setWalletConnected(false); // Clear wallet connection state
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('walletConnected'); // Clear wallet connection from localStorage
    localStorage.removeItem('userRole'); // Clear userRole as well - user needs to reconnect wallet
  };

  const connectWallet = () => {
    setWalletConnected(true);
  };

  const disconnectWallet = () => {
    setWalletConnected(false);
    localStorage.removeItem('walletConnected');
  };

  return { user, login, logout, walletConnected, connectWallet, disconnectWallet, userRole };
};

const AppContent = () => {
  const { user, login, logout: authLogout, walletConnected, connectWallet, userRole } = useAuth();
  const [showAuth, setShowAuth] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.pathname === '/' && user && userRole) {
      const token = localStorage.getItem('token');
      const userJson = localStorage.getItem('user');

      if (token && userJson && !walletConnected) {
        connectWallet();
      }
    }
  }, [location.pathname, user, userRole, walletConnected, connectWallet]);



  const logout = () => {
    authLogout();

    disconnectHashpack(); // Disconnect from HashPack (this will call disconnectWallet via callback)
    navigate('/', { replace: true }); // Navigate to home
  };

  const isDashboardRoute = location.pathname.includes('/dashboard') ||
                          location.pathname.includes('/policies') ||
                          location.pathname.includes('/monitoring') ||
                          location.pathname.includes('/claims') ||
                          location.pathname.includes('/analytics') ||
                          location.pathname.includes('/payments') ||
                          location.pathname.includes('/risk') ||
                          location.pathname.includes('/settings') ||
                          location.pathname.includes('/farmer/') ||
                          location.pathname.includes('/insurer/') ||
                          location.pathname.includes('/create-policy') ||
                          location.pathname.includes('/buy-policy') ||
                          location.pathname.includes('/payouts') ||
                          location.pathname.includes('/farmers') ||
                          location.pathname.includes('/finances') ||
                          location.pathname.includes('/profile');
  const isHome = location.pathname === '/';

  const handleLoginClick = () => {
    setShowAuth(true);
  };

  const handleAuthClose = () => {
    setShowAuth(false);
  };

  useEffect(() => {
    if (!user) return;

    if (location.pathname === '/' && user.role) {
      const isMobile = typeof navigator !== 'undefined' && /iphone|ipad|ipod|android/i.test(navigator.userAgent);
      if (isMobile) {
        navigate('/mobile-desktop', { replace: true });
      } else {
        const target = user.role === 'insurance_company' ? '/insurance-dashboard' : '/farmer-dashboard';
        navigate(target, { replace: true });
      }
      setShowAuth(false);
    }
  }, [user, location.pathname, navigate]);

  useEffect(() => {
    const isMobile = typeof navigator !== 'undefined' && /iphone|ipad|ipod|android/i.test(navigator.userAgent);
    if (!isMobile) return;
    const isDashboardRoute = location.pathname.includes('/dashboard') ||
                          location.pathname.includes('/policies') ||
                          location.pathname.includes('/monitoring') ||
                          location.pathname.includes('/claims') ||
                          location.pathname.includes('/analytics') ||
                          location.pathname.includes('/payments') ||
                          location.pathname.includes('/risk') ||
                          location.pathname.includes('/settings') ||
                          location.pathname.includes('/farmer/') ||
                          location.pathname.includes('/insurer/') ||
                          location.pathname.includes('/create-policy') ||
                          location.pathname.includes('/buy-policy') ||
                          location.pathname.includes('/payouts') ||
                          location.pathname.includes('/farmers') ||
                          location.pathname.includes('/finances') ||
                          location.pathname.includes('/profile');
    if (isDashboardRoute && location.pathname !== '/mobile-desktop') {
      navigate('/mobile-desktop', { replace: true });
    }
  }, [location.pathname, navigate]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation */}
      {!isHome && (
        user ? (
          user.role === 'insurance_company' ? (
            <NavbarInsurer onLogout={logout} />
          ) : (
            <NavbarFarmer onLogout={logout} />
          )
        ) : userRole ? (
          userRole === 'insurance_company' ? (
            <NavbarInsurer onLogout={logout} />
          ) : (
            <NavbarFarmer onLogout={logout} />
          )
        ) : (
          null
        )
      )}

      {/* Main Content */}
      <div className="flex">
        {/* Sidebar for dashboard routes (legacy sidebar when no user) */}
        {isDashboardRoute && !user && !userRole && (
          <Sidebar
            user={user || { role: 'farmer', name: 'Wallet User' }}
            onLogout={logout}
            currentPath={location.pathname}
          />
        )}

        {/* Main content area */}
        <main className={`flex-1 ${isDashboardRoute && !user && !userRole ? 'ml-64' : ''}`}>
          <AnimatePresence mode="wait">
            <Routes>
              <Route path="/" element={<HomePage onLoginClick={handleLoginClick} walletConnected={walletConnected} user={user} userRole={userRole} />} />
              <Route path="/farmer-dashboard" element={<FarmerDashboard />} />
              <Route path="/insurance-dashboard" element={<InsuranceCompanyDashboard />} />
              <Route path="/create-policy" element={<CreatePolicyPage />} />
              <Route path="/monitoring" element={<CropMonitoringPage />} />

              {/* Farmer Routes */}
              <Route path="/farmer/my-policies" element={<FarmerMyPolicies />} />
              <Route path="/farmer/buy-policy" element={<FarmerBuyPolicy />} />
              <Route path="/farmer/payouts" element={<FarmerPayouts />} />
              <Route path="/farmer/profile" element={<FarmerProfile />} />

              {/* Insurer Routes */}
              <Route path="/insurer/policies" element={<InsurerPolicies />} />
              <Route path="/insurer/create-policy" element={<CreatePolicyPage />} />
              <Route path="/insurer/farmers" element={<InsurerFarmers />} />
              <Route path="/insurer/finances" element={<InsurerFinances />} />
              <Route path="/insurer/profile" element={<InsurerProfile />} />

              {/* Mobile desktop recommendation */}
              <Route path="/mobile-desktop" element={<MobileDesktopNotice />} />

              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </AnimatePresence>
        </main>
      </div>


      {/* Auth Modal */}
      <AnimatePresence>
        {showAuth && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={handleAuthClose}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <AuthPage
                onLogin={login}
                onClose={handleAuthClose}
                onWalletConnect={connectWallet}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const App = () => {
  return (
    <Router>
      <ToastProvider>
        <AppContent />
        <ToastViewport />
      </ToastProvider>
    </Router>
  );
};

export default App;
