import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import {
  readReloadDraft,
  useReloadDraft,
} from '../../hooks/useReloadDraft';

export type DataTableSortDirection = 'asc' | 'desc';

export interface DataTableFilterOption {
  value: string;
  label: string;
}

export interface DataTableFilter<T> {
  id: string;
  label: string;
  accessor: (row: T) => string | number | boolean | null | undefined;
  options: DataTableFilterOption[];
  allLabel?: string;
}

export interface DataTableColumn<T> {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  accessor?: (row: T) => string | number | null | undefined;
  sortable?: boolean;
  searchable?: boolean;
  align?: 'start' | 'center' | 'end';
  width?: string;
  mobilePrimary?: boolean;
  mobileHidden?: boolean;
  action?: boolean;
  className?: string | ((row: T) => string | undefined);
}

interface DataTableEmptyState {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export interface DataTableServerPagination {
  page: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSearchChange: (search: string) => void;
  onFiltersChange?: (filters: Record<string, string>) => void;
  onSortChange?: (sort: {
    columnId: string;
    direction: DataTableSortDirection;
  } | null) => void;
}

interface DataTableProps<T> {
  ariaLabel: string;
  columns: DataTableColumn<T>[];
  data: T[];
  getRowId: (row: T) => string;
  title?: ReactNode;
  description?: ReactNode;
  headerActions?: ReactNode;
  loading?: boolean;
  loadingLabel?: string;
  emptyState: DataTableEmptyState;
  searchPlaceholder?: string;
  enableSearch?: boolean;
  filters?: DataTableFilter<T>[];
  initialPageSize?: number;
  pageSizeOptions?: number[];
  showPagination?: boolean;
  defaultSort?: {
    columnId: string;
    direction?: DataTableSortDirection;
  };
  onRowClick?: (row: T) => void;
  getRowLabel?: (row: T) => string;
  className?: string;
  serverPagination?: DataTableServerPagination;
}

interface SortState {
  columnId: string;
  direction: DataTableSortDirection;
}

interface DataTableInputDraft {
  query: string;
  activeFilters: Record<string, string>;
}

const INTERACTIVE_SELECTOR = 'button, a, input, select, textarea, [role="button"]';

function compareValues(
  left: string | number | null | undefined,
  right: string | number | null | undefined,
) {
  if (left === right) return 0;
  if (left === null || left === undefined || left === '') return 1;
  if (right === null || right === undefined || right === '') return -1;
  if (typeof left === 'number' && typeof right === 'number') return left - right;
  return String(left).localeCompare(String(right), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

function isInteractiveTarget(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest(INTERACTIVE_SELECTOR));
}

export function DataTable<T>({
  ariaLabel,
  columns,
  data,
  getRowId,
  title,
  description,
  headerActions,
  loading = false,
  loadingLabel = 'Loading data…',
  emptyState,
  searchPlaceholder = 'Search',
  enableSearch = true,
  filters = [],
  initialPageSize = 10,
  pageSizeOptions = [10, 25, 50],
  showPagination = true,
  defaultSort,
  onRowClick,
  getRowLabel,
  className = '',
  serverPagination,
}: DataTableProps<T>) {
  const tableDraftKey = `mutex:data-table-inputs:${
    typeof window === 'undefined' ? '' : window.location.pathname
  }:${ariaLabel}`;
  const [initialInputDraft] = useState(() => readReloadDraft<DataTableInputDraft>(
    tableDraftKey,
    {
      query: '',
      activeFilters: {},
    },
  ));
  const [query, setQuery] = useState(initialInputDraft.query);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>(
    initialInputDraft.activeFilters,
  );
  const [sort, setSort] = useState<SortState | null>(
    defaultSort
      ? {
        columnId: defaultSort.columnId,
        direction: defaultSort.direction ?? 'asc',
      }
      : null,
  );
  const serverSearchChange = serverPagination?.onSearchChange;
  const serverFiltersChange = serverPagination?.onFiltersChange;
  const persistedInputDraft = useMemo<DataTableInputDraft>(() => ({
    query,
    activeFilters,
  }), [activeFilters, query]);
  useReloadDraft(tableDraftKey, persistedInputDraft);

  const searchableColumns = useMemo(
    () => columns.filter((column) => column.searchable !== false && column.accessor),
    [columns],
  );

  const processedData = useMemo(() => {
    if (serverPagination) return data;
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const searchFiltered = !normalizedQuery
      ? data
      : data.filter((row) => searchableColumns.some((column) => {
        const value = column.accessor?.(row);
        return value !== null
          && value !== undefined
          && String(value).toLocaleLowerCase().includes(normalizedQuery);
      }));
    const filtered = filters.length === 0
      ? searchFiltered
      : searchFiltered.filter((row) => filters.every((filter) => {
        const selectedValue = activeFilters[filter.id];
        if (!selectedValue) return true;
        const value = filter.accessor(row);
        return value !== null
          && value !== undefined
          && String(value) === selectedValue;
      }));

    if (!sort) return filtered;
    const sortColumn = columns.find((column) => column.id === sort.columnId);
    if (!sortColumn?.accessor) return filtered;

    return [...filtered].sort((left, right) => {
      const compared = compareValues(sortColumn.accessor?.(left), sortColumn.accessor?.(right));
      return sort.direction === 'asc' ? compared : -compared;
    });
  }, [
    activeFilters,
    columns,
    data,
    filters,
    query,
    searchableColumns,
    serverPagination,
    sort,
  ]);

  const effectivePageSize = serverPagination?.pageSize ?? pageSize;
  const totalPages = serverPagination
    ? Math.max(1, serverPagination.totalPages)
    : Math.max(1, Math.ceil(processedData.length / effectivePageSize));
  const currentPage = serverPagination
    ? Math.min(serverPagination.page, totalPages - 1)
    : Math.min(page, totalPages - 1);
  const pageStart = currentPage * effectivePageSize;
  const visibleRows = serverPagination
    ? processedData
    : showPagination
      ? processedData.slice(pageStart, pageStart + effectivePageSize)
      : processedData;
  const hasSearch = enableSearch && searchableColumns.length > 0;
  const hasFilters = filters.length > 0;
  const hasActiveFilters = Object.values(activeFilters).some(Boolean);
  const hasHeader = Boolean(title || description || headerActions);
  const hasToolbar = hasSearch || hasFilters || (!loading && data.length > 0);
  const shellClassName = [
    'data-table',
    onRowClick ? 'data-table--clickable' : '',
    className,
  ].filter(Boolean).join(' ');

  const updateSort = (column: DataTableColumn<T>) => {
    if (!column.sortable || !column.accessor) return;
    setPage(0);
    setSort((current) => {
      let next: SortState;
      if (current?.columnId !== column.id) {
        next = { columnId: column.id, direction: 'asc' };
      } else {
        next = {
          columnId: column.id,
          direction: current.direction === 'asc' ? 'desc' : 'asc',
        };
      }
      serverPagination?.onSortChange?.(next);
      return next;
    });
  };

  const activateRow = (
    event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>,
    row: T,
  ) => {
    if (!onRowClick || isInteractiveTarget(event.target)) return;
    if ('key' in event && event.key !== 'Enter' && event.key !== ' ') return;
    if ('key' in event) event.preventDefault();
    onRowClick(row);
  };

  useEffect(() => {
    if (!serverSearchChange) return;
    const timer = window.setTimeout(
      () => serverSearchChange(query.trim()),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [query, serverSearchChange]);

  useEffect(() => {
    serverFiltersChange?.(activeFilters);
  }, [activeFilters, serverFiltersChange]);

  const totalElements = serverPagination?.totalElements
    ?? processedData.length;
  const rangeStart = totalElements === 0 ? 0 : pageStart + 1;
  const rangeEnd = showPagination
    ? Math.min(pageStart + visibleRows.length, totalElements)
    : totalElements;
  const clearControls = () => {
    setQuery('');
    setActiveFilters({});
    setPage(0);
    serverPagination?.onFiltersChange?.({});
  };

  return (
    <section className={shellClassName} aria-label={ariaLabel} aria-busy={loading}>
      {hasHeader && (
        <header className="data-table__header">
          <div className="data-table__heading">
            {title && <h2>{title}</h2>}
            {description && <p>{description}</p>}
          </div>
          {headerActions && <div className="data-table__header-actions">{headerActions}</div>}
        </header>
      )}

      {hasToolbar && (
        <div className="data-table__toolbar">
          <div className="data-table__controls">
            {hasSearch && (
              <label className="data-table__search">
                <span className="sr-only">{`Search ${ariaLabel}`}</span>
                <Search size={17} aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  placeholder={searchPlaceholder}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(0);
                  }}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setPage(0);
                    }}
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
              </label>
            )}
            {hasFilters && (
              <div
                className="data-table__filters"
                role="group"
                aria-label={`Filter ${ariaLabel}`}
              >
                {filters.map((filter) => (
                  <label className="data-table__filter" key={filter.id}>
                    <span>{filter.label}</span>
                    <select
                      value={activeFilters[filter.id] || ''}
                      onChange={(event) => {
                        const value = event.target.value;
                        setActiveFilters((current) => ({
                          ...current,
                          [filter.id]: value,
                        }));
                        setPage(0);
                      }}
                    >
                      <option value="">{filter.allLabel || `All ${filter.label.toLocaleLowerCase()}`}</option>
                      {filter.options.map((option) => (
                        <option value={option.value} key={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            )}
          </div>
          <div className="data-table__toolbar-meta">
            {(query || hasActiveFilters) && (
              <button
                type="button"
                className="data-table__reset"
                onClick={clearControls}
              >
                <X size={15} aria-hidden="true" />
                Clear
              </button>
            )}
            {!loading && totalElements > 0 && (
              <span className="data-table__result-count" aria-live="polite">
                {serverPagination
                  ? `${totalElements} ${totalElements === 1 ? 'item' : 'items'}`
                  : processedData.length === data.length
                    ? `${data.length} ${data.length === 1 ? 'item' : 'items'}`
                  : `${processedData.length} of ${data.length} items`}
              </span>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="data-table__state" role="status">
          <span className="data-table__loader" aria-hidden="true" />
          <strong>{loadingLabel}</strong>
        </div>
      ) : processedData.length === 0 ? (
        <div className="data-table__state">
          {query || hasActiveFilters ? (
            <>
              <Search size={28} aria-hidden="true" />
              <strong>No matching results</strong>
              <p>Try a different search term or filter.</p>
              <button
                type="button"
                className="data-table__clear-filter"
                onClick={clearControls}
              >
                Clear search and filters
              </button>
            </>
          ) : (
            <>
              {emptyState.icon}
              <strong>{emptyState.title}</strong>
              {emptyState.description && <p>{emptyState.description}</p>}
              {emptyState.action}
            </>
          )}
        </div>
      ) : (
        <>
          <div className="data-table__desktop">
            <table>
              <caption className="sr-only">{ariaLabel}</caption>
              <thead>
                <tr>
                  {columns.map((column) => {
                    const activeSort = sort?.columnId === column.id ? sort.direction : undefined;
                    const ariaSort = activeSort
                      ? (activeSort === 'asc' ? 'ascending' : 'descending')
                      : column.sortable ? 'none' : undefined;
                    return (
                      <th
                        key={column.id}
                        scope="col"
                        aria-sort={ariaSort}
                        className={[
                          `data-table__cell--${column.align ?? 'start'}`,
                          column.action ? 'data-table__cell--actions' : '',
                        ].filter(Boolean).join(' ')}
                        style={column.width ? { width: column.width } : undefined}
                      >
                        {column.sortable && column.accessor ? (
                          <button
                            type="button"
                            className="data-table__sort"
                            onClick={() => updateSort(column)}
                          >
                            <span>{column.header}</span>
                            {activeSort === 'asc'
                              ? <ArrowUp size={14} aria-hidden="true" />
                              : activeSort === 'desc'
                                ? <ArrowDown size={14} aria-hidden="true" />
                                : <span className="data-table__sort-placeholder" aria-hidden="true" />}
                          </button>
                        ) : column.header}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => (
                  <tr
                    key={getRowId(row)}
                    tabIndex={onRowClick ? 0 : undefined}
                    aria-label={getRowLabel?.(row)}
                    onClick={onRowClick ? (event) => activateRow(event, row) : undefined}
                    onKeyDown={onRowClick ? (event) => activateRow(event, row) : undefined}
                  >
                    {columns.map((column) => {
                      const extraClassName = typeof column.className === 'function'
                        ? column.className(row)
                        : column.className;
                      return (
                        <td
                          key={column.id}
                          className={[
                            `data-table__cell--${column.align ?? 'start'}`,
                            column.action ? 'data-table__cell--actions' : '',
                            extraClassName,
                          ].filter(Boolean).join(' ')}
                        >
                          {column.cell(row)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="data-table__cards">
            {visibleRows.map((row) => (
              <article
                key={getRowId(row)}
                className={onRowClick ? 'data-table__card data-table__card--clickable' : 'data-table__card'}
                tabIndex={onRowClick ? 0 : undefined}
                aria-label={getRowLabel?.(row)}
                onClick={onRowClick ? (event) => activateRow(event, row) : undefined}
                onKeyDown={onRowClick ? (event) => activateRow(event, row) : undefined}
              >
                <div className="data-table__card-fields">
                  {columns.filter((column) => !column.mobileHidden && !column.action).map((column) => (
                    <div
                      key={column.id}
                      className={column.mobilePrimary
                        ? 'data-table__card-field data-table__card-field--primary'
                        : 'data-table__card-field'}
                    >
                      <span>{column.header}</span>
                      <div>{column.cell(row)}</div>
                    </div>
                  ))}
                </div>
                {columns.filter((column) => column.action && !column.mobileHidden).map((column) => (
                  <footer className="data-table__card-actions" key={column.id}>
                    {column.cell(row)}
                  </footer>
                ))}
              </article>
            ))}
          </div>
        </>
      )}

      {!loading && totalElements > 0 && showPagination && (
        <footer className="data-table__pagination">
          <label>
            <span>Rows per page</span>
            <select
              value={effectivePageSize}
              onChange={(event) => {
                const nextPageSize = Number(event.target.value);
                setPageSize(nextPageSize);
                setPage(0);
                serverPagination?.onPageSizeChange(nextPageSize);
              }}
            >
              {Array.from(new Set([...pageSizeOptions, initialPageSize]))
                .sort((left, right) => left - right)
                .map((size) => <option value={size} key={size}>{size}</option>)}
            </select>
          </label>
          <span className="data-table__range">{rangeStart}–{rangeEnd} of {totalElements}</span>
          <div className="data-table__page-actions">
            <button
              type="button"
              disabled={currentPage === 0}
              onClick={() => {
                const nextPage = Math.max(0, currentPage - 1);
                setPage(nextPage);
                serverPagination?.onPageChange(nextPage);
              }}
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages - 1}
              onClick={() => {
                const nextPage = Math.min(
                  totalPages - 1,
                  currentPage + 1,
                );
                setPage(nextPage);
                serverPagination?.onPageChange(nextPage);
              }}
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </footer>
      )}
    </section>
  );
}
