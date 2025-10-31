import axios from 'axios';

const getDefaultBaseUrl = () => {
  try {
    if (typeof window !== 'undefined' && window.location && window.location.origin) {
      const url = new URL(window.location.origin);
      url.port = '3001';
      return `${url.origin}/api`;
    }
  } catch {}
  return 'http://localhost:3001/api';
};

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || getDefaultBaseUrl(),
  timeout: 10000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      try { localStorage.removeItem('token'); } catch {}
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  logout: async () => {
    await api.post('/auth/logout');
    localStorage.removeItem('authToken');
  },
};

export const requestNonce = async ({ accountId, publicKey }) => {
  const response = await api.post('/auth/nonce', { accountId, publicKey });
  return response.data;
};

export const verifyWallet = async ({ accountId, publicKey, nonce, signature }) => {
  const response = await api.post('/auth/verify', { accountId, publicKey, nonce, signature });
  return response.data;
};

export const registerWallet = async ({ tempToken, payload }) => {
  const response = await api.post('/auth/register-wallet', { tempToken, ...payload });
  return response.data;
};

export const policiesAPI = {
  getAll: async () => {
    const response = await api.get('/policies');
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/policies/${id}`);
    return response.data;
  },

  create: async (policyData) => {
    const response = await api.post('/policies', policyData);
    return response.data;
  },

  update: async (id, policyData) => {
    const response = await api.put(`/policies/${id}`, policyData);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/policies/${id}`);
    return response.data;
  },

  getByFarmer: async (farmerId) => {
    const response = await api.get(`/policies/farmer/${farmerId}`);
    return response.data;
  },

  getByInsuranceCompany: async (companyId) => {
    const response = await api.get(`/policies/company/${companyId}`);
    return response.data;
  },

  contract: {
    create: async (policyData) => {
      const response = await api.post('/policies/contract/create', policyData);
      return response.data;
    },

    purchase: async (policyId, purchaseData) => {
      const response = await api.post(`/policies/contract/purchase/${policyId}`, purchaseData);
      return response.data;
    },

    getById: async (policyId) => {
      const response = await api.get(`/policies/contract/${policyId}`);
      return response.data;
    },

    processClaim: async (claimData) => {
      const response = await api.post('/policies/contract/claim', claimData);
      return response.data;
    },

    getHealth: async () => {
      const response = await api.get('/policies/contract/health');
      return response.data;
    },
  },

  prepare: async (policyData) => {
    const response = await api.post('/policies/prepare', policyData);
    return response.data;
  },

  signAndCreate: async (signedData) => {
    const response = await api.post('/policies/sign-and-create', signedData);
    return response.data;
  },

  getHederaConfig: async () => {
    const response = await api.get('/policies/hedera/config');
    return response.data;
  },

  getEscrowWithdrawable: async () => {
    const response = await api.get('/policies/escrow/withdrawable');
    return response.data;
  },
};

export const claimsAPI = {
  getAll: async () => {
    const response = await api.get('/claims');
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/claims/${id}`);
    return response.data;
  },

  create: async (claimData) => {
    const response = await api.post('/claims', claimData);
    return response.data;
  },

  update: async (id, claimData) => {
    const response = await api.put(`/claims/${id}`, claimData);
    return response.data;
  },

  approve: async (id) => {
    const response = await api.post(`/claims/${id}/approve`);
    return response.data;
  },

  reject: async (id, reason) => {
    const response = await api.post(`/claims/${id}/reject`, { reason });
    return response.data;
  },

  getByFarmer: async (farmerId) => {
    const response = await api.get(`/claims/farmer/${farmerId}`);
    return response.data;
  },

  getByInsuranceCompany: async (companyId) => {
    const response = await api.get(`/claims/company/${companyId}`);
    return response.data;
  },
};

export const weatherAPI = {
  getCurrent: async (policyId) => {
    const response = await api.get(`/weather/current/${policyId}`);
    return response.data;
  },

  getHistory: async (policyId, days = 7) => {
    const response = await api.get(`/weather/history/${policyId}?days=${days}`);
    return response.data;
  },

  getForecast: async (policyId, days = 7) => {
    const response = await api.get(`/weather/forecast/${policyId}?days=${days}`);
    return response.data;
  },
};

export const iotAPI = {
  getCurrent: async (policyId) => {
    const response = await api.get(`/iot/current/${policyId}`);
    return response.data;
  },

  getHistory: async (policyId, days = 7) => {
    const response = await api.get(`/iot/history/${policyId}?days=${days}`);
    return response.data;
  },

  getRealTime: async (policyId) => {
    const response = await api.get(`/iot/realtime/${policyId}`);
    return response.data;
  },
};

export const dashboardAPI = {
  getFarmerStats: async (farmerId) => {
    const response = await api.get(`/dashboard/farmer/${farmerId}`);
    return response.data;
  },

  getInsuranceCompanyStats: async (companyId) => {
    const response = await api.get(`/dashboard/company/${companyId}`);
    return response.data;
  },

  getNotifications: async () => {
    const response = await api.get('/dashboard/notifications');
    return response.data;
  },
};

export const hederaAPI = {
  getTransaction: async (transactionId) => {
    const response = await api.get(`/hedera/transactions/${transactionId}`);
    return response.data;
  },

  createPolicy: async (policyData) => {
    const response = await api.post('/hedera/policies', policyData);
    return response.data;
  },

  processClaim: async (claimId) => {
    const response = await api.post(`/hedera/claims/${claimId}/process`);
    return response.data;
  },
};

export const getAvailablePolicies = async () => {
  const response = await api.get('/policies/available');
  return response.data;
};

export const getPurchasedPolicies = async () => {
  const response = await api.get('/policies/purchased');
  return response.data;
};

export const getPolicies = async () => {
  const response = await api.get('/policies');
  return response.data;
};

export const getClaims = async () => {
  const response = await api.get('/claims');
  return response.data;
};

export const createClaim = async (claimData) => {
  const response = await api.post('/claims', claimData);
  return response.data;
};

export const deletePolicy = async (id) => {
  const response = await api.delete(`/policies/${id}`);
  return response.data;
};

export const getPolicyAnalytics = async () => {
  const response = await api.get('/policies/analytics');
  return response.data;
};

export const getFarmerDashboard = async () => {
  const response = await api.get('/dashboard/farmer');
  return response.data;
};

export const getInsurerDashboard = async () => {
  const response = await api.get('/dashboard/insurer');
  return response.data;
};

export const getFinancialSummary = async () => {
  const response = await api.get('/dashboard/financial-summary');
  return response.data;
};

export const getFinancialTransactions = async () => {
  const response = await api.get('/dashboard/financial-transactions');
  return response.data;
};

export const getPaymentMethodsStats = async () => {
  const response = await api.get('/dashboard/payment-methods-stats');
  return response.data;
};

export const getRegulatoryInfo = async () => {
  const response = await api.get('/dashboard/regulatory-info');
  return response.data;
};

export const getInsurerStats = async () => {
  const response = await api.get('/dashboard/insurer-stats');
  return response.data;
};

export const userAPI = {
  getMe: async () => {
    const response = await api.get('/users/me');
    return response.data;
  },
  updateMe: async (payload) => {
    const response = await api.put('/users/me', payload);
    return response.data;
  }
};

export default api;
