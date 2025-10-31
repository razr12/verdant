import SignClient from '@walletconnect/sign-client';

let client;
let session;

export async function initWC() {
  if (client) return client;
  const projectId = process.env.REACT_APP_WC_PROJECT_ID || 'c7e7e4812c9c58e02c555ad3bf8dc89c';
  client = await SignClient.init({ projectId, metadata: {
    name: 'Verdant',
    description: 'Decentralized Crop Insurance',
    url: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000',
    icons: [typeof window !== 'undefined' ? `${window.location.origin}/lg.png` : '']
  }});
  return client;
}

export async function connectHederaWC() {
  const c = await initWC();
  const requiredNamespaces = {
    hedera: {
      chains: ['hedera:testnet'],
      methods: [
        'hedera_signAndExecute',
        'hedera_sign',
        'hedera_execute',
        'hedera_signMessage'
      ],
      events: ['chainChanged', 'accountsChanged']
    }
  };

  const { uri, approval } = await c.connect({ requiredNamespaces });
  if (uri) {
    try { window.location.href = uri; } catch {}
    setTimeout(() => {
      try { window.location.href = `hashpack://wc?uri=${encodeURIComponent(uri)}`; } catch {}
    }, 800);
  }
  session = await Promise.race([
    approval(),
    new Promise((_, reject) => setTimeout(() => reject(new Error('No approval from wallet')), 90000))
  ]);
  return session;
}

export function getWCAccount() {
  if (!session) return null;
  const accounts = session.namespaces?.hedera?.accounts || [];
  const first = accounts[0];
  if (!first) return null;
  const parts = first.split(':');
  return parts[2] || null;
}


