import React, { useState } from 'react';
import { Home, FileText, ShoppingCart, BadgeDollarSign, User, Bell, LogOut, Menu, X, CheckCircle2, AlertTriangle, BellRing } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { dashboardAPI, getPurchasedPolicies, getClaims } from '../services/api';

const NavItem = ({ to, icon: Icon, label, active, onClick, className = '' }) => (
  <Link
    to={to}
    onClick={onClick}
    className={`flex items-center space-x-2 px-3 py-2 text-sm font-medium transition-colors w-full md:w-auto whitespace-nowrap ${active ? 'text-gray-800 font-semibold' : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'} ${className}`}
  >
    <Icon className="md:w-4 md:h-4 w-5 h-5" />
    <span>{label}</span>
  </Link>
);

const NavbarFarmer = ({ onLogout }) => {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const isActive = (path) => location.pathname === path;

  React.useEffect(() => {
    if (!showNotifications) return;
    const onDocClick = () => setShowNotifications(false);
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, [showNotifications]);

  React.useEffect(() => {
    if (!open) return;
    const originalBody = document.body.style.overflow;
    const originalHtml = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalBody;
      document.documentElement.style.overflow = originalHtml;
    };
  }, [open]);

  const loadNotifications = async () => {
    try {
      const [purchasesResp, claimsResp] = await Promise.all([
        getPurchasedPolicies(),
        getClaims()
      ]);
      const purchases = purchasesResp?.data || [];
      const claims = claimsResp?.data || [];
      const items = [];
      purchases.forEach(p => {
        items.push({ id: `purchase-${p.purchaseId || p.id}`, type: 'policy_purchased', title: `You purchased ${p.policyName || p.policyNumber || 'Policy'}`, date: p.purchaseDate || p.updatedAt || p.createdAt });
      });
      claims.forEach(c => {
        const label = c.status === 'paid' ? 'Claim paid' : c.status === 'approved' ? 'Claim approved' : c.status === 'pending' ? 'Claim submitted' : 'Claim updated';
        items.push({ id: `claim-${c.id}`, type: `claim_${c.status}`, title: `${label}`, date: c.createdAt || c.incidentDate });
      });
      const feed = items.filter(i => i.date).sort((a, b) => (new Date(b.date)) - (new Date(a.date))).slice(0, 20).map(i => ({ ...i, date: new Date(i.date) }));
      setNotifications(feed);
    } catch (e) {
      setNotifications([]);
    }
  };

  const renderIcon = (type) => {
    if (type === 'policy_purchased') return <ShoppingCart className="w-4 h-4 text-green-600" />;
    if (type === 'claim_paid') return <CheckCircle2 className="w-4 h-4 text-green-600" />;
    if (type === 'claim_approved') return <CheckCircle2 className="w-4 h-4 text-blue-600" />;
    if (type === 'claim_pending') return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
    return <BellRing className="w-4 h-4 text-gray-400" />;
  };

  return (
    <>
    <header className="sticky top-0 z-[100] w-full bg-white border-b border-gray-200" onClick={() => showNotifications && setShowNotifications(false)}>
      <div className="relative max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between">
        <div className="flex items-center">
          <button className="md:hidden p-2 mr-4" onClick={() => setOpen(!open)}>
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button onClick={() => {
            onLogout(); // Logout user
          }} className="flex items-center space-x-2 text-2xl font-bold hover:text-gray-600 transition-colors">
            <img src="/lg.png" alt="Verdant logo" className="w-8 h-8" />
            <span className="verdant-brand text-2xl md:text-2xl">
              Verdant
            </span>
          </button>
        </div>
        {/* Desktop right-aligned links + actions */}
        <div className="hidden md:flex items-center space-x-2 ml-auto">
          <nav className="flex items-center space-x-2">
            <NavItem to="/farmer-dashboard" icon={Home} label="Dashboard" active={isActive('/farmer-dashboard')} />
            <NavItem to="/farmer/my-policies" icon={FileText} label="My Policies" active={isActive('/farmer/my-policies')} />
            <NavItem to="/farmer/buy-policy" icon={ShoppingCart} label="Buy Policy" active={isActive('/farmer/buy-policy')} />
            <NavItem to="/farmer/payouts" icon={BadgeDollarSign} label="Payouts" active={isActive('/farmer/payouts')} />
            <NavItem to="/farmer/profile" icon={User} label="Profile" active={isActive('/farmer/profile')} />
          </nav>
          <div className="flex items-center space-x-2">
            <div className="relative">
              <button className="p-2 md:hover:bg-gray-100" onClick={(e) => { e.stopPropagation(); if (!showNotifications) loadNotifications(); setShowNotifications(!showNotifications); }}><Bell className="w-5 h-5 text-gray-600" /></button>
              {showNotifications && (
                <div className="absolute right-0 top-full md:top-full md:mt-2 mt-2 max-w-[calc(100vw-1rem)] w-80 md:w-96 bg-white border border-gray-200 rounded-lg shadow-lg z-50" onClick={(e) => e.stopPropagation()}>
                  <div className="p-3 border-b text-sm font-semibold text-gray-800">Notifications</div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length > 0 ? notifications.map(n => (
                      <div key={n.id} className="px-4 py-2.5 border-b last:border-b-0">
                        <div className="flex items-start gap-3">
                          <div className="mt-1">{renderIcon(n.type)}</div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm text-gray-800 truncate">{n.title}</div>
                            <div className="text-xs text-gray-500">{n.date ? new Date(n.date).toLocaleString() : ''}</div>
                          </div>
                        </div>
                      </div>
                    )) : (
                      <div className="px-3 py-6 text-center text-sm text-gray-500">No notifications</div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <button onClick={onLogout} className="p-2 md:hover:bg-gray-100"><LogOut className="w-5 h-5 text-gray-600" /></button>
          </div>
        </div>

        {/* Mobile actions (unchanged) */}
        <div className="flex items-center space-x-2 md:hidden absolute right-3 top-1/2 -translate-y-1/2">
          <div className="relative">
            <button className="p-2 md:hover:bg-gray-100" onClick={(e) => { e.stopPropagation(); if (!showNotifications) loadNotifications(); setShowNotifications(!showNotifications); }}><Bell className="w-5 h-5 text-gray-600" /></button>
            {showNotifications && (
              <div className="absolute right-0 top-10 max-w-[calc(100vw-1rem)] w-80 md:w-96 bg-white border border-gray-200 rounded-lg shadow-lg z-50" onClick={(e) => e.stopPropagation()}>
                <div className="p-3 border-b text-sm font-semibold text-gray-800">Notifications</div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length > 0 ? notifications.map(n => (
                    <div key={n.id} className="px-4 py-2.5 border-b last:border-b-0">
                      <div className="flex items-start gap-3">
                        <div className="mt-1">{renderIcon(n.type)}</div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-gray-800 truncate">{n.title}</div>
                          <div className="text-xs text-gray-500">{n.date ? new Date(n.date).toLocaleString() : ''}</div>
                        </div>
                      </div>
                    </div>
                  )) : (
                    <div className="px-3 py-6 text-center text-sm text-gray-500">No notifications</div>
                  )}
                </div>
              </div>
            )}
          </div>
          <button onClick={onLogout} className="p-2 md:hover:bg-gray-100"><LogOut className="w-5 h-5 text-gray-600" /></button>
        </div>
      </div>
    </header>
    {open && (
      <div className="md:hidden fixed inset-0 z-40 bg-white w-screen h-screen overflow-hidden flex flex-col" onClick={() => setOpen(false)}>
        <div className="flex-1 flex" onClick={(e) => e.stopPropagation()}>
          <div className="h-[80%] w-full px-6 sm:px-8 space-y-6 flex flex-col justify-center mt-[-50px]">
            <NavItem to="/farmer-dashboard" icon={Home} label="Dashboard" active={isActive('/farmer-dashboard')} onClick={() => setOpen(false)} className="text-xl py-1" />
            <NavItem to="/farmer/my-policies" icon={FileText} label="My Policies" active={isActive('/farmer/my-policies')} onClick={() => setOpen(false)} className="text-xl py-1" />
            <NavItem to="/farmer/buy-policy" icon={ShoppingCart} label="Buy Policy" active={isActive('/farmer/buy-policy')} onClick={() => setOpen(false)} className="text-xl py-1" />
            <NavItem to="/farmer/payouts" icon={BadgeDollarSign} label="Payouts" active={isActive('/farmer/payouts')} onClick={() => setOpen(false)} className="text-xl py-1" />
            <NavItem to="/farmer/profile" icon={User} label="Profile" active={isActive('/farmer/profile')} onClick={() => setOpen(false)} className="text-xl py-1" />
          </div>
        </div>
      </div>
    )}
    </>
  );
}

export default NavbarFarmer;


