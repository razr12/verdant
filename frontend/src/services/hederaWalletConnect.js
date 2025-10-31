import DAppConnector from '@hashgraph/hedera-wallet-connect/dist/lib/dapp';
import { WalletConnectModal } from '@walletconnect/modal';
import { LedgerId } from '@hashgraph/sdk';

let connector;

export async function initHWC() {
  if (connector) return connector;
  const metadata = {
    name: 'Verdant',
    description: 'Decentralized Crop Insurance',
    url: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000',
    icons: [typeof window !== 'undefined' ? `${window.location.origin}/lg.png` : '']
  };
  const projectId = process.env.REACT_APP_WC_PROJECT_ID || 'c7e7e4812c9c58e02c555ad3bf8dc89c';
  connector = new DAppConnector(
    metadata,               // dApp metadata
    LedgerId.TESTNET,       // network
    projectId,              // WC project id
    undefined,              // methods (use defaults)
    undefined,              // events (use defaults)
    ['hedera:testnet']      // chains for explorer filtering
  );
  await connector.init();
  return connector;
}

export async function connectHWC() {
  const c = await initHWC();
  const { uri, approval } = await c.connectURI();
  if (!uri) throw new Error('Failed to create WalletConnect URI');
  const projectId = process.env.REACT_APP_WC_PROJECT_ID || 'c7e7e4812c9c58e02c555ad3bf8dc89c';
  const modal = new WalletConnectModal({
    projectId,
    chains: ['hedera:testnet'],
    explorerRecommendedWalletIds: ['hashpack','blade','kabila'],
    enableExplorer: true
  });
  try {
    modal.openModal({ uri });
    const session = await approval();
    modal.closeModal();
    await c.onSessionConnected(session);
    return session;
  } finally {
    try { modal.closeModal(); } catch {}
  }
}

export function getHederaAccountFromSession(session) {
  const accounts = session?.namespaces?.hedera?.accounts || [];
  const first = accounts[0];
  if (!first) return null;
  return first.split(':')[2] || null;
}

export async function signMessageHWC(accountId, message) {
  const c = await initHWC();
  const signerAccountId = `hedera:testnet:${accountId}`;
  const res = await c.signMessage({ signerAccountId, message });
  return res;
}

export function hasHWC() {
  return !!connector;
}

export async function prepareHWC() {
  const c = await initHWC();
  const { uri, approval } = await c.connectURI();
  return { uri, approval, connector: c };
}

export function openWCModalWithHashPack(uri) {
  const projectId = process.env.REACT_APP_WC_PROJECT_ID || 'c7e7e4812c9c58e02c555ad3bf8dc89c';
  const modal = new WalletConnectModal({ projectId, explorerRecommendedWalletIds: 'ALL', enableExplorer: true });
  modal.openModal({ uri });
  return modal;
}

export function openHashPackDeepLink(uri) {
  try { window.location.href = `hashpack://wc?uri=${encodeURIComponent(uri)}`; } catch {}
}


