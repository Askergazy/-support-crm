import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ticketApi } from '../api/ticketApi';
import type { FilterParams } from '../types/ticket';

export function useTickets(filters: FilterParams) {
  return useQuery({
    queryKey: ['tickets', filters],
    queryFn: () => ticketApi.getTickets(filters),
  });
}

export function useStatistics() {
  return useQuery({
    queryKey: ['statistics'],
    queryFn: ticketApi.getStatistics,
    refetchInterval: 30000,
  });
}

export function useTicketDetail(id: string | null) {
  return useQuery({
    queryKey: ['ticket', id],
    queryFn: () => (id ? ticketApi.getTicket(id) : null),
    enabled: !!id,
  });
}

export function useUpdateStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      ticketApi.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      queryClient.invalidateQueries({ queryKey: ['statistics'] });
      queryClient.invalidateQueries({ queryKey: ['ticket'] });
    },
  });
}

export function useAssignTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, assigned_to }: { id: string; assigned_to: string }) =>
      ticketApi.assignTicket(id, assigned_to),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      queryClient.invalidateQueries({ queryKey: ['ticket'] });
    },
  });
}

export function useAddNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, author, content }: { id: string; author: string; content: string }) =>
      ticketApi.addNote(id, author, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket'] });
    },
  });
}

export function useImportExcel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => ticketApi.importExcel(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      queryClient.invalidateQueries({ queryKey: ['statistics'] });
    },
  });
}

export function useImportGoogleSheets() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (url: string) => ticketApi.importGoogleSheets(url),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      queryClient.invalidateQueries({ queryKey: ['statistics'] });
    },
  });
}
