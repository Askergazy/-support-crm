import { useState, useCallback } from 'react';
import type { FilterParams, SortOrder } from '../types/ticket';

export function useFilters() {
  const [filters, setFilters] = useState<FilterParams>({});
  const [sortBy, setSortBy] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const updateFilter = useCallback((key: keyof FilterParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  }, []);

  const handleSort = useCallback((column: string) => {
    if (sortBy === column) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  }, [sortBy]);

  const clearFilters = useCallback(() => {
    setFilters({});
    setSortBy('');
    setSortOrder('desc');
  }, []);

  const getFilterParams = useCallback((): FilterParams => {
    return {
      ...filters,
      sort_by: sortBy || undefined,
      sort_order: sortBy ? sortOrder : undefined,
    };
  }, [filters, sortBy, sortOrder]);

  return {
    filters,
    sortBy,
    sortOrder,
    updateFilter,
    handleSort,
    clearFilters,
    getFilterParams,
  };
}
