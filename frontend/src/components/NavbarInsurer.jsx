import React, { useState } from 'react';
import { Home, FileText, Plus, Users2, BadgeDollarSign, User, Bell, LogOut, Menu, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { dashboardAPI, getPolicies } from '../services/api';
import { ShoppingCart, CheckCircle2, AlertTriangle, BellRing } from 'lucide-react';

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

const NavbarInsurer = ({ onLogout }) => {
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
      const resp = await dashboardAPI.getNotifications();
      let list = [];
      if (resp?.success && Array.isArray(resp.data) && resp.data.length > 0) {
        list = resp.data.map(i => ({ ...i, date: i.date ? new Date(i.date) : null }));
      } else {
        const policiesResp = await getPolicies();
        const policies = policiesResp?.data || [];
        list = policies
          .flatMap(p => {
            const events = [];
            if (p.createdAt) {
              events.push({ id: `policy-${p.id}`, type: 'policy_created', title: `Policy created: ${p.policyName || p.policyNumber || 'Policy'}`, date: new Date(p.createdAt) });
            }
            if (Number(p.soldQuantity || 0) > 0 && p.updatedAt) {
              events.push({ id: `policy-sold-${p.id}`, type: 'policy_purchased_generic', title: `Policy purchased x${p.soldQuantity} — ${p.policyName || p.policyNumber || 'Policy'}`, date: new Date(p.updatedAt) });
            }
            return events;
          })
          .sort((a, b) => b.date - a.date)
          .slice(0, 20);
      }
      setNotifications(list);
    } catch (e) {
      try {
        const policiesResp = await getPolicies();
        const policies = policiesResp?.data || [];
        const list = policies
          .flatMap(p => {
            const events = [];
            if (p.createdAt) {
              events.push({ id: `policy-${p.id}`, type: 'policy_created', title: `Policy created: ${p.policyName || p.policyNumber || 'Policy'}`, date: new Date(p.createdAt) });
            }
            if (Number(p.soldQuantity || 0) > 0 && p.updatedAt) {
              events.push({ id: `policy-sold-${p.id}`, type: 'policy_purchased_generic', title: `Policy purchased x${p.soldQuantity} — ${p.policyName || p.policyNumber || 'Policy'}`, date: new Date(p.updatedAt) });
            }
            return events;
          })
          .sort((a, b) => b.date - a.date)
          .slice(0, 20);
        setNotifications(list);
      } catch {
        setNotifications([]);
      }
    }
  };

  const renderIcon = (type) => {
    if (type === 'policy_created') return <FileText className="w-4 h-4 text-gray-400" />;
    if (type === 'policy_purchased' || type === 'policy_purchased_generic') return <ShoppingCart className="w-4 h-4 text-green-600" />;
    if (type === 'claim_paid' || type === 'claim_paid'.toString()) return <CheckCircle2 className="w-4 h-4 text-green-600" />;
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
            <NavItem to="/insurance-dashboard" icon={Home} label="Dashboard" active={isActive('/insurance-dashboard')} />
            <NavItem to="/insurer/policies" icon={FileText} label="Policies" active={isActive('/insurer/policies')} />
            <NavItem to="/insurer/create-policy" icon={Plus} label="Create Policy" active={isActive('/insurer/create-policy')} />
            <NavItem to="/insurer/farmers" icon={Users2} label="Farmers" active={isActive('/insurer/farmers')} />
            <NavItem to="/insurer/finances" icon={BadgeDollarSign} label="Finances" active={isActive('/insurer/finances')} />
            <NavItem to="/insurer/profile" icon={User} label="Profile" active={isActive('/insurer/profile')} />
          </nav>
          <div className="flex items-center space-x-2">
            <div className="relative">
              <button
                className="p-2 md:hover:bg-gray-100"
                onClick={(e) => { e.stopPropagation(); if (!showNotifications) loadNotifications(); setShowNotifications(!showNotifications); }}
              >
                <Bell className="w-5 h-5 text-gray-600" />
              </button>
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
            <button
              className="p-2 md:hover:bg-gray-100"
              onClick={(e) => { e.stopPropagation(); if (!showNotifications) loadNotifications(); setShowNotifications(!showNotifications); }}
            >
              <Bell className="w-5 h-5 text-gray-600" />
            </button>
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
            <NavItem to="/insurance-dashboard" icon={Home} label="Dashboard" active={isActive('/insurance-dashboard')} onClick={() => setOpen(false)} className="text-xl py-1" />
            <NavItem to="/insurer/policies" icon={FileText} label="Policies" active={isActive('/insurer/policies')} onClick={() => setOpen(false)} className="text-xl py-1" />
            <NavItem to="/insurer/create-policy" icon={Plus} label="Create Policy" active={isActive('/insurer/create-policy')} onClick={() => setOpen(false)} className="text-xl py-1" />
            <NavItem to="/insurer/farmers" icon={Users2} label="Farmers" active={isActive('/insurer/farmers')} onClick={() => setOpen(false)} className="text-xl py-1" />
            <NavItem to="/insurer/finances" icon={BadgeDollarSign} label="Finances" active={isActive('/insurer/finances')} onClick={() => setOpen(false)} className="text-xl py-1" />
            <NavItem to="/insurer/profile" icon={User} label="Profile" active={isActive('/insurer/profile')} onClick={() => setOpen(false)} className="text-xl py-1" />
          </div>
        </div>
      </div>
    )}
    </>
  );
}

export default NavbarInsurer;


