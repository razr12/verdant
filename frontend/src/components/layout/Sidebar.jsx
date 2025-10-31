import React from 'react';
import { motion } from 'framer-motion';
import { 
  Shield, 
  TrendingUp, 
  BarChart3, 
  Settings, 
  User, 
  FileText, 
  DollarSign,
  AlertTriangle,
  Home,
  Crop,
  Monitor,
  Wallet,
  HelpCircle,
  LogOut
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/Avatar';

const Sidebar = ({ user, onLogout, currentPath }) => {
  const navigation = [
    {
      name: 'Dashboard',
      href: '/dashboard',
      icon: Home,
      current: currentPath === '/dashboard'
    },
    {
      name: 'Policies',
      href: '/policies',
      icon: Shield,
      current: currentPath.startsWith('/policies')
    },
    {
      name: 'Crop Monitoring',
      href: '/monitoring',
      icon: Monitor,
      current: currentPath.startsWith('/monitoring')
    },
    {
      name: 'Claims',
      href: '/claims',
      icon: FileText,
      current: currentPath.startsWith('/claims')
    },
    {
      name: 'Analytics',
      href: '/analytics',
      icon: BarChart3,
      current: currentPath.startsWith('/analytics')
    },
    {
      name: 'Payments',
      href: '/payments',
      icon: DollarSign,
      current: currentPath.startsWith('/payments')
    },
    {
      name: 'Risk Assessment',
      href: '/risk',
      icon: AlertTriangle,
      current: currentPath.startsWith('/risk')
    },
    {
      name: 'Settings',
      href: '/settings',
      icon: Settings,
      current: currentPath.startsWith('/settings')
    },
  ];

  const secondaryNavigation = [
    {
      name: 'Help Center',
      href: '/help',
      icon: HelpCircle,
      current: currentPath.startsWith('/help')
    },
    {
      name: 'Documentation',
      href: '/docs',
      icon: FileText,
      current: currentPath.startsWith('/docs')
    },
  ];

  return (
    <div className="flex h-full w-64 flex-col bg-white border-r border-neutral-200">
      {/* Logo */}
      <div className="flex h-16 items-center justify-center border-b border-neutral-200">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="flex items-center space-x-3"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gray-800">
            <Shield className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-bold text-gray-800">
            <span className="verdant-brand">Verdant</span>
          </span>
        </motion.div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        <div className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <motion.a
                key={item.name}
                href={item.href}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: navigation.indexOf(item) * 0.1 }}
                className={`group flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 ${
                  item.current
                    ? 'bg-gray-800 text-white'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-800'
                }`}
              >
                <Icon className={`mr-3 h-5 w-5 transition-colors ${
                  item.current ? 'text-white' : 'text-neutral-400 group-hover:text-primary-500'
                }`} />
                {item.name}
              </motion.a>
            );
          })}
        </div>

        {/* Secondary Navigation */}
        <div className="pt-6 border-t border-neutral-200">
          <div className="space-y-2">
            {secondaryNavigation.map((item) => {
              const Icon = item.icon;
              return (
                <motion.a
                  key={item.name}
                  href={item.href}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: (navigation.length + secondaryNavigation.indexOf(item)) * 0.1 }}
                  className={`group flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900`}
                >
                  <Icon className="mr-3 h-5 w-5 text-neutral-400 group-hover:text-neutral-600" />
                  {item.name}
                </motion.a>
              );
            })}
          </div>
        </div>
      </nav>

      {/* User Profile */}
      {user && (
        <div className="border-t border-neutral-200 p-4">
          <div className="flex items-center space-x-3 p-3 rounded-xl bg-gray-50">
            <Avatar className="h-10 w-10">
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback>
                {user.name.split(' ').map(n => n[0]).join('')}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-neutral-900 truncate">{user.name}</p>
              <p className="text-xs text-neutral-500 capitalize">{user.role === 'farmer' ? 'Farmer' : 'Insurance Company'}</p>
            </div>
          </div>
          
          <div className="mt-3 space-y-2">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-neutral-700 hover:bg-neutral-100"
            >
              <User className="mr-2 h-4 w-4" />
              Profile
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onLogout}
              className="w-full justify-start text-red-600 hover:bg-red-50"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sidebar;

