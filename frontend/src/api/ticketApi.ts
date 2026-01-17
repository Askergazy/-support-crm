import axios from 'axios';
import type { Ticket, Statistics, FilterParams } from '../types/ticket';

const API_BASE = '/api';

export const ticketApi = {
  getStatistics: async (): Promise<Statistics> => {
    const { data } = await axios.get(`${API_BASE}/statistics`);
    return data;
  },

  getTickets: async (filters: FilterParams): Promise<Ticket[]> => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.append(key, value);
    });
    const { data } = await axios.get(`${API_BASE}/tickets?${params}`);
    return data || [];
  },

  getTicket: async (id: string): Promise<Ticket> => {
    const { data } = await axios.get(`${API_BASE}/tickets/${id}`);
    return data;
  },

  updateStatus: async (id: string, status: string): Promise<void> => {
    await axios.put(`${API_BASE}/tickets/${id}/status`, { status });
  },

  assignTicket: async (id: string, assigned_to: string): Promise<void> => {
    await axios.put(`${API_BASE}/tickets/${id}/assign`, { assigned_to });
  },

  addNote: async (id: string, author: string, content: string): Promise<void> => {
    await axios.post(`${API_BASE}/tickets/${id}/notes`, { author, content });
  },

  importExcel: async (file: File): Promise<void> => {
    const formData = new FormData();
    formData.append('file', file);
    await axios.post(`${API_BASE}/import`, formData);
  },

  importGoogleSheets: async (sheet_url: string): Promise<void> => {
    await axios.post(`${API_BASE}/import/google-sheets`, { sheet_url });
  },
};
