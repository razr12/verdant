import { HashConnect } from 'hashconnect';

let hc;
let initData;
let state = { pairingTopic: null, accountId: null, network: null };
const STORAGE_KEYS = {
  pairingTopic: 'hashpack_pairing_topic',
  accountId: 'hashpack_account_id',
  network: 'hashpack_network'
};
let onDisconnectCallback = null;
let eventListenersSetup = false;

function sanitizeHashconnectCache() {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem('hashconnectData');
    if (!raw) return;
    let data;
    try { data = JSON.parse(raw); } catch { data = null; }
    const missingKey = !data || typeof data !== 'object' || !data.encryptionKey;
    const missingPairing = !data || !Array.isArray(data.pairingData);
    if (missingKey || missingPairing) {
      localStorage.removeItem('hashconnectData');
      try { sessionStorage.removeItem('hashconnectData'); } catch {}
      return;
    }
    if (raw.length > 5_000_000) {
      localStorage.removeItem('hashconnectData');
      try { sessionStorage.removeItem('hashconnectData'); } catch {}
    }
  } catch {}
}

export function setDisconnectCallback(callback) {
  onDisconnectCallback = callback;
}

function setupEventListeners() {
  if (!hc) {
    console.warn('HashConnect not initialized, skipping event listeners setup');
    return;
  }

  try {
    hc.connectionStateChange.on((connectionState) => {
      if (connectionState === 'DISCONNECTED' || connectionState === 'ERRORED') {
        if (onDisconnectCallback) {
          onDisconnectCallback();
        }
        state = { pairingTopic: null, accountId: null };
        try {
          localStorage.removeItem(STORAGE_KEYS.pairingTopic);
          localStorage.removeItem(STORAGE_KEYS.accountId);
          localStorage.removeItem(STORAGE_KEYS.network);
        } catch {}
      }
    });
  } catch (error) {
    console.warn('Failed to setup connectionStateChange listener:', error);
  }

  try {
    hc.accountChange.on((accountInfo) => {
      const newAccountId = accountInfo?.accountIds?.[0];
      if (newAccountId && newAccountId !== state.accountId) {
        if (onDisconnectCallback) {
          onDisconnectCallback();
        }
        state = { pairingTopic: null, accountId: null };
        try {
          localStorage.removeItem(STORAGE_KEYS.pairingTopic);
          localStorage.removeItem(STORAGE_KEYS.accountId);
          localStorage.removeItem(STORAGE_KEYS.network);
        } catch {}
      }
    });
  } catch (error) {
    console.warn('Failed to setup accountChange listener:', error);
  }
}

export async function restoreHashpack() {
  try {
    sanitizeHashconnectCache();
    if (!hc) hc = new HashConnect(true);
    if (!eventListenersSetup) {
      setupEventListeners();
      eventListenersSetup = true;
    }

    const appMetadata = {
      name: 'Verdant',
      description: 'Decentralized crop insurance',
      icon: (typeof window !== 'undefined' ? window.location.origin : '') + '/favicon.ico'
    };

    initData = await hc.init(appMetadata);

    const loaded = hc.loadLocalData && hc.loadLocalData();
    if (!loaded) return null;

    const pairings = Array.isArray(hc.hcData?.pairingData) ? hc.hcData.pairingData : [];
    for (const p of pairings) {
      try { await hc.connect(p.topic); } catch {}
    }

    const primary = pairings[0];
    const accountId = primary?.accountIds?.[0] || null;
    const network = localStorage.getItem(STORAGE_KEYS.network) || (process.env.REACT_APP_HEDERA_NETWORK || 'testnet');

    if (!primary || !primary.topic || !accountId) return null;

    state.pairingTopic = primary.topic;
    state.accountId = accountId;
    state.network = network;

    try {
      localStorage.setItem(STORAGE_KEYS.pairingTopic, state.pairingTopic);
      localStorage.setItem(STORAGE_KEYS.accountId, state.accountId);
      localStorage.setItem(STORAGE_KEYS.network, state.network);
    } catch {}

    return { accountId, restored: true };
  } catch {}
  return null;
}

export async function connectHashpack() {
  if (!hc) hc = new HashConnect(true);

  if (!eventListenersSetup) {
    setupEventListeners();
    eventListenersSetup = true;
  }

  const restored = await restoreHashpack();
  if (restored && restored.accountId) {
    return restored;
  }

  const appMetadata = {
    name: 'Verdant',
    description: 'Decentralized crop insurance',
    icon: (typeof window !== 'undefined' ? window.location.origin : '') + '/favicon.ico'
  };

  sanitizeHashconnectCache();
  initData = await hc.init(appMetadata);
  try { if (!hc.loadLocalData()) await hc.clearConnectionsAndData(); } catch {}
  const connectionState = await hc.connect();
  const network = (process.env.REACT_APP_HEDERA_NETWORK || 'testnet');
  const pairingString = hc.generatePairingString(connectionState, network, true);

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('HashPack pairing timeout')), 30000);
    hc.findLocalWallets();
    hc.connectToLocalWallet(pairingString);
    hc.pairingEvent.once((pairing) => {
      clearTimeout(timeout);
      state.pairingTopic = pairing.topic;
      state.accountId = pairing?.accountIds?.[0] || null;
      state.network = network;
      try {
        localStorage.setItem(STORAGE_KEYS.pairingTopic, state.pairingTopic || '');
        localStorage.setItem(STORAGE_KEYS.accountId, state.accountId || '');
        localStorage.setItem(STORAGE_KEYS.network, state.network || '');
      } catch {}
      if (!state.accountId) return reject(new Error('No accountId from HashPack'));
      resolve({ accountId: state.accountId });
    });
    try {
    } catch (e) {
      sanitizeHashconnectCache();
    }
  });
}

export async function startMobilePairing() {
  if (!hc) hc = new HashConnect(true);
  if (!eventListenersSetup) {
    setupEventListeners();
    eventListenersSetup = true;
  }

  const appMetadata = {
    name: 'Verdant',
    description: 'Decentralized crop insurance',
    icon: (typeof window !== 'undefined' ? window.location.origin : '') + '/favicon.ico'
  };

  sanitizeHashconnectCache();
  initData = await hc.init(appMetadata);
  try { if (!hc.loadLocalData()) await hc.clearConnectionsAndData(); } catch {}
  const connectionState = await hc.connect();
  const network = (process.env.REACT_APP_HEDERA_NETWORK || 'testnet');
  const pairingString = hc.generatePairingString(connectionState, network, false);

  const encoded = encodeURIComponent(pairingString);
  const deepLink = `hashpack://hashconnect?value=${encoded}`;
  const deepLinkAlt = `hashpack://app?action=pairing&value=${encoded}`;
  const universalLink = `https://www.hashpack.app/hashconnect?value=${encoded}`;

  return { pairingString, deepLink, deepLinkAlt, universalLink };
}

export function waitForPairing(timeoutMs = 120000) {
  if (!hc) throw new Error('HashConnect not initialized');
  return new Promise((resolve, reject) => {
    const to = setTimeout(() => reject(new Error('Pairing timeout')), timeoutMs);
    hc.pairingEvent.once((pairing) => {
      clearTimeout(to);
      state.pairingTopic = pairing.topic;
      state.accountId = pairing?.accountIds?.[0] || null;
      state.network = process.env.REACT_APP_HEDERA_NETWORK || 'testnet';
      try {
        localStorage.setItem(STORAGE_KEYS.pairingTopic, state.pairingTopic || '');
        localStorage.setItem(STORAGE_KEYS.accountId, state.accountId || '');
        localStorage.setItem(STORAGE_KEYS.network, state.network || '');
      } catch {}
      if (!state.accountId) return reject(new Error('No accountId from HashPack'));
      resolve({ accountId: state.accountId });
    });
  });
}

export async function getSigner(accountId) {
  if (!hc || !state.pairingTopic) throw new Error('Not paired with HashPack');

  console.log('🔑 Getting HashPack signer for account:', accountId);

  try {
    const provider = hc.getProvider(state.network || 'testnet', state.pairingTopic, accountId);
    const signer = hc.getSigner(provider);
    console.log('✅ HashPack signer obtained');
    return signer;
  } catch (error) {
    console.error('❌ Failed to get HashPack signer:', error);
    throw error;
  }
}

export async function signAndExecuteTransaction(transaction, accountId) {
  if (!hc || !state.pairingTopic) throw new Error('Not paired with HashPack');

  console.log('🔐 Signing and executing transaction with HashPack...');
  console.log('📝 Transaction type:', transaction.constructor.name);
  console.log('🆔 Account ID:', accountId);

  try {
    const signer = await getSigner(accountId);

    const frozenTx = await transaction.freezeWithSigner(signer);
    console.log('✅ Transaction frozen with signer');

    const response = await frozenTx.executeWithSigner(signer);
    console.log('✅ Transaction executed with signer');

    const txId = (response && response.transactionId && response.transactionId.toString)
      ? response.transactionId.toString()
      : (response && response.transactionId) ? response.transactionId : undefined;

    return {
      response,
      receipt: null,
      transactionId: txId,
      status: 'submitted'
    };

  } catch (error) {
    console.error('❌ HashPack transaction execution error:', error);
    throw error;
  }
}

export async function signMessage({ accountId, message }) {
  if (!hc || !state.pairingTopic) throw new Error('Not paired with HashPack');
  const res = await hc.sign(state.pairingTopic, accountId, message);
  return res; // { userSignature: base64/hex... }
}

export async function disconnectHashpack() {
  if (hc && state.pairingTopic) {
    try {
      await hc.disconnect(state.pairingTopic);
    } catch (error) {
    }
  }
  state = { pairingTopic: null, accountId: null };
  if (onDisconnectCallback) {
    onDisconnectCallback();
  }
  try {
    localStorage.removeItem(STORAGE_KEYS.pairingTopic);
    localStorage.removeItem(STORAGE_KEYS.accountId);
    localStorage.removeItem(STORAGE_KEYS.network);
  } catch {}
}

export function isConnected() {
  return !!(hc && state.pairingTopic && state.accountId);
}

export function getCurrentAccountId() {
  return state.accountId;
}

export async function getEvmAddress(accountId) {
  console.log('📤 Sending account ID to backend, backend will get real EVM address from transaction:', accountId);
  return null;
}


