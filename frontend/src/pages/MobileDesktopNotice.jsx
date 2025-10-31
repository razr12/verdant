import React from 'react';
import { MonitorSmartphone } from 'lucide-react';

const MobileDesktopNotice = () => {
  const isMobile = typeof navigator !== 'undefined' && /iphone|ipad|ipod|android/i.test(navigator.userAgent);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] sm:min-h-[calc(100vh-4rem)] bg-verdant-soft pt-6 pb-10">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="border border-gray-200 bg-white rounded-xl p-6 sm:p-8 text-center">
          <div className="flex items-center justify-center mb-4">
            <img src="/lg.png" alt="Verdant" className="w-10 h-10 mr-2" />
            <h1 className="text-2xl font-bold text-gray-900">Verdant</h1>
          </div>
          <div className="flex items-center justify-center mb-3">
            <MonitorSmartphone className="w-6 h-6 text-gray-500 mr-2" />
            <h2 className="text-xl font-semibold text-gray-800">Desktop experience recommended</h2>
          </div>
          <p className="text-gray-600 mb-6">
            For the best experience and full functionality, please continue on a desktop device.
            Mobile wallets are supported for authentication, but policy management works best on desktop.
          </p>

          <div className="text-sm text-gray-500">
            Please open Verdant on a desktop device to continue.
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
            <div className="border border-gray-200 bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold text-gray-800 mb-1">For Farmers</h3>
              <p className="text-sm text-gray-600">View and purchase policies, manage claims, and track payouts on desktop.</p>
            </div>
            <div className="border border-gray-200 bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold text-gray-800 mb-1">For Insurers</h3>
              <p className="text-sm text-gray-600">Create policies, review farmers, and process claims on desktop.</p>
            </div>
          </div>

          {isMobile && (
            <p className="mt-6 text-xs text-gray-400">You are viewing this notice because you are on a mobile device.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default MobileDesktopNotice;


