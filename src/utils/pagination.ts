import type {
  PageRequest,
  PageResponse,
} from '../types';

export const DEFAULT_PAGE_SIZE = 10;

export function emptyPage<T>(
  size: number = DEFAULT_PAGE_SIZE,
): PageResponse<T> {
  return {
    items: [],
    page: 0,
    size,
    totalElements: 0,
    totalPages: 0,
    first: true,
    last: true,
  };
}

export function pageParams(request: PageRequest): Record<string, string | number> {
  const params: Record<string, string | number> = {
    page: request.page,
    size: request.size,
  };
  if (request.search?.trim()) params.search = request.search.trim();
  if (request.sortBy) params.sortBy = request.sortBy;
  if (request.sortDirection) params.sortDirection = request.sortDirection;

  Object.entries(request.filters || {}).forEach(([key, value]) => {
    if (value) params[key] = value;
  });
  return params;
}
