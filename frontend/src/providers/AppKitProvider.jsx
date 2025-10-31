import React from 'react';
import { createAppKit } from '@reown/appkit/react';
import { WagmiProvider } from 'wagmi';
import { mainnet, arbitrum } from '@reown/appkit/networks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi';

const queryClient = new QueryClient();

const projectId = process.env.REACT_APP_WC_PROJECT_ID || 'c7e7e4812c9c58e02c555ad3bf8dc89c';

const metadata = {
  name: 'Verdant',
  description: 'Decentralized Crop Insurance',
  url: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000',
  icons: [typeof window !== 'undefined' ? `${window.location.origin}/lg.png` : '']
};

const networks = [mainnet, arbitrum];

const wagmiAdapter = new WagmiAdapter({ networks, projectId, ssr: true });

createAppKit({
  adapters: [wagmiAdapter],
  networks,
  projectId,
  metadata,
  features: { analytics: false }
});

export const AppKitProvider = ({ children }) => {
  return (
    <WagmiProvider config={wagmiAdapter.wagmiConfig}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
};








