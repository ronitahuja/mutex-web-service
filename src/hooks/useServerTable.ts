import {
  useCallback,
  useMemo,
  useState,
} from 'react';
import type {
  DataTableServerPagination,
  DataTableSortDirection,
} from '../components/ui/DataTable';
import type {
  PageRequest,
  SortDirection,
} from '../types';
import { DEFAULT_PAGE_SIZE } from '../utils/pagination';

interface ServerTableOptions {
  initialPageSize?: number;
  initialSortBy?: string;
  initialSortDirection?: SortDirection;
}

export function useServerTable({
  initialPageSize = DEFAULT_PAGE_SIZE,
  initialSortBy,
  initialSortDirection = 'asc',
}: ServerTableOptions = {}) {
  const [request, setRequest] = useState<PageRequest>({
    page: 0,
    size: initialPageSize,
    sortBy: initialSortBy,
    sortDirection: initialSortBy ? initialSortDirection : undefined,
    filters: {},
  });

  const onPageChange = useCallback((page: number) => {
    setRequest((current) => ({ ...current, page }));
  }, []);

  const onPageSizeChange = useCallback((size: number) => {
    setRequest((current) => ({ ...current, page: 0, size }));
  }, []);

  const onSearchChange = useCallback((search: string) => {
    setRequest((current) => (
      current.search === search && current.page === 0
        ? current
        : { ...current, page: 0, search }
    ));
  }, []);

  const onFiltersChange = useCallback((filters: Record<string, string>) => {
    setRequest((current) => ({ ...current, page: 0, filters }));
  }, []);

  const onSortChange = useCallback((sort: {
    columnId: string;
    direction: DataTableSortDirection;
  } | null) => {
    setRequest((current) => ({
      ...current,
      page: 0,
      sortBy: sort?.columnId,
      sortDirection: sort?.direction,
    }));
  }, []);

  const resetToFirstPage = useCallback(() => {
    setRequest((current) => ({ ...current, page: 0 }));
  }, []);

  const setPageWithinTotal = useCallback((totalPages: number) => {
    setRequest((current) => {
      const lastPage = Math.max(0, totalPages - 1);
      return current.page > lastPage
        ? { ...current, page: lastPage }
        : current;
    });
  }, []);

  const controls = useMemo(
    () => ({
      forPage: (
        totalElements: number,
        totalPages: number,
      ): DataTableServerPagination => ({
        page: request.page,
        pageSize: request.size,
        totalElements,
        totalPages,
        onPageChange,
        onPageSizeChange,
        onSearchChange,
        onFiltersChange,
        onSortChange,
      }),
      resetToFirstPage,
      setPageWithinTotal,
    }),
    [
      onFiltersChange,
      onPageChange,
      onPageSizeChange,
      onSearchChange,
      onSortChange,
      request.page,
      request.size,
      resetToFirstPage,
      setPageWithinTotal,
    ],
  );

  return {
    request,
    controls,
  };
}
