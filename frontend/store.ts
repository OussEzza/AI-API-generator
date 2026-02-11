
import { create } from 'zustand';
import { ApiEndpoint } from './types';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

interface ApiStore {
  apis: ApiEndpoint[];
  isLoading: boolean;
  error: string | null;
  fetchApis: () => Promise<void>;
  deleteApi: (name: string) => Promise<void>;
  regenerateToken: (name: string) => Promise<string | null>;
  addApiToList: (api: ApiEndpoint) => void;
}

export const useApiStore = create<ApiStore>((set, get) => ({
  apis: [],
  isLoading: false,
  error: null,

  fetchApis: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await axios.get(`${API_BASE}/list`);
      set({ apis: response.data.apis, isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  deleteApi: async (name: string) => {
    try {
      await axios.delete(`${API_BASE}/delete/${name}`);
      set((state) => ({
        apis: state.apis.filter((a) => a.name !== name),
      }));
    } catch (err: any) {
      throw new Error(err.response?.data?.error || 'Failed to delete API');
    }
  },

  regenerateToken: async (name: string) => {
    try {
      const response = await axios.post(`${API_BASE}/regenerate-token/${name}`);
      const newToken = response.data.api_token;
      set((state) => ({
        apis: state.apis.map((a) => 
          a.name === name ? { ...a, api_token: newToken } : a
        ),
      }));
      return newToken;
    } catch (err: any) {
      throw new Error(err.response?.data?.error || 'Failed to regenerate token');
    }
  },

  addApiToList: (api: ApiEndpoint) => {
    set((state) => ({
      apis: [api, ...state.apis],
    }));
  },
}));
