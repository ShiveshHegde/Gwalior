import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Create axios instance with interceptors
const apiClient = axios.create({
  baseURL: API,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('vaultpeer_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('vaultpeer_token');
      localStorage.removeItem('vaultpeer_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  register: async (data) => {
    const response = await apiClient.post('/auth/register', data);
    return response.data;
  },
  login: async (data) => {
    const response = await apiClient.post('/auth/login', data);
    return response.data;
  },
  getMe: async () => {
    const response = await apiClient.get('/auth/me');
    return response.data;
  },
};

// Listings APIs
export const listingsAPI = {
  create: async (data) => {
    const response = await apiClient.post('/listings', data);
    return response.data;
  },
  getAll: async (params = {}) => {
    const response = await apiClient.get('/listings', { params });
    return response.data;
  },
  getOne: async (id) => {
    const response = await apiClient.get(`/listings/${id}`);
    return response.data;
  },
  getMyListings: async () => {
    const response = await apiClient.get('/provider/listings');
    return response.data;
  },
  updateStatus: async (id, status) => {
    const response = await apiClient.patch(`/listings/${id}/status?status=${status}`);
    return response.data;
  },
};

// Contracts APIs
export const contractsAPI = {
  create: async (data) => {
    const response = await apiClient.post('/contracts', data);
    return response.data;
  },
  getAll: async () => {
    const response = await apiClient.get('/contracts');
    return response.data;
  },
  getOne: async (id) => {
    const response = await apiClient.get(`/contracts/${id}`);
    return response.data;
  },
};

// Files APIs
export const filesAPI = {
  upload: async (data) => {
    const response = await apiClient.post('/files', data);
    return response.data;
  },
  getAll: async (contractId) => {
    const response = await apiClient.get(`/files/${contractId}`);
    return response.data;
  },
  download: async (contractId, fileId) => {
    const response = await apiClient.get(`/files/${contractId}/${fileId}/download`);
    return response.data;
  },
  delete: async (contractId, fileId) => {
    const response = await apiClient.delete(`/files/${contractId}/${fileId}`);
    return response.data;
  },
};

// Payments APIs
export const paymentsAPI = {
  createCheckout: async (data) => {
    const response = await apiClient.post('/payments/create-checkout', data);
    return response.data;
  },
  getStatus: async (sessionId) => {
    const response = await apiClient.get(`/payments/status/${sessionId}`);
    return response.data;
  },
};

// Provider APIs
export const providerAPI = {
  getStats: async () => {
    const response = await apiClient.get('/provider/stats');
    return response.data;
  },
  getEarnings: async () => {
    const response = await apiClient.get('/provider/earnings');
    return response.data;
  },
  getStorageSummary: async () => {
    // Secure endpoint: returns only aggregated metrics, no client/file data
    const response = await apiClient.get('/provider/storage-summary');
    return response.data;
  },
  getAllocations: async () => {
    // Secure endpoint: returns allocation statistics without client details
    const response = await apiClient.get('/provider/allocations');
    return response.data;
  },
};

// Client APIs
export const clientAPI = {
  getStats: async () => {
    const response = await apiClient.get('/client/stats');
    return response.data;
  },
};

export default apiClient;
