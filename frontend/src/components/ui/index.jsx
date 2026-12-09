import React, { useMemo, useState } from 'react';
import {
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react';

export const PageHeader = ({ eyebrow, title, description, actions, className = '' }) => (
  <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#E5EAF0] ${className}`}>
    <div className="min-w-0">
      {eyebrow && (
        <p className="text-[12px] font-semibold uppercase tracking-wider text-[#087F8C] mb-1">
          {eyebrow}
        </p>
      )}
      <h1 className="text-[26px] sm:text-[28px] font-bold text-[#172B4D] leading-tight tracking-tight">
        {title}
      </h1>
      {description && (
        <p className="text-[14px] text-[#697586] mt-1 max-w-2xl leading-relaxed">
          {description}
        </p>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
  </div>
);

export const Card = ({ children, className = '' }) => (
  <div className={`bg-white border border-[#E5EAF0] rounded-xl shadow-[0_1px_2px_rgba(23,43,77,0.04)] ${className}`}>
    {children}
  </div>
);

export const CardHeader = ({ title, subtitle, actions, className = '' }) => (
  <div className={`px-5 py-4 border-b border-[#E5EAF0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 ${className}`}>
    <div>
      <h2 className="text-[16px] sm:text-[17px] font-bold text-[#172B4D] leading-snug">{title}</h2>
      {subtitle && <p className="text-[13px] text-[#697586] mt-0.5">{subtitle}</p>}
    </div>
    {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

export const CardBody = ({ children, className = '' }) => (
  <div className={`p-5 ${className}`}>{children}</div>
);

const STAT_TONES = {
  teal: 'bg-[#DDF5EE] text-[#087F8C]',
  navy: 'bg-[#EEF2F8] text-[#172B4D]',
  success: 'bg-[#DCFCE7] text-[#15803D]',
  warning: 'bg-[#FEF3C7] text-[#B45309]',
  error: 'bg-[#FEE2E2] text-[#B91C1C]',
};

export const StatCard = ({ label, value, subtext, icon: Icon, tone = 'teal', className = '' }) => (
  <div className={`bg-white border border-[#E5EAF0] rounded-xl p-5 shadow-[0_1px_2px_rgba(23,43,77,0.04)] flex items-start justify-between gap-4 ${className}`}>
    <div className="min-w-0">
      <p className="text-[12px] font-semibold uppercase tracking-wide text-[#697586] truncate">
        {label}
      </p>
      <p className="text-[26px] font-bold text-[#172B4D] mt-1.5 leading-none tabular-nums">
        {value}
      </p>
      {subtext && (
        <p className="text-[12px] text-[#697586] mt-2 truncate">{subtext}</p>
      )}
    </div>
    {Icon && (
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${STAT_TONES[tone] || STAT_TONES.teal}`}>
        <Icon className="w-5 h-5" />
      </div>
    )}
  </div>
);

const BTN_VARIANTS = {
  primary: 'bg-[#087F8C] hover:bg-[#066671] text-white border border-transparent shadow-xs',
  secondary: 'bg-[#172B4D] hover:bg-[#0F1E36] text-white border border-transparent shadow-xs',
  outline: 'bg-white hover:bg-[#F7F9FC] text-[#202938] border border-[#E5EAF0]',
  ghost: 'bg-transparent hover:bg-[#F7F9FC] text-[#697586] hover:text-[#202938] border border-transparent',
  danger: 'bg-[#DC2626] hover:bg-[#B91C1C] text-white border border-transparent shadow-xs',
};

const BTN_SIZES = {
  sm: 'h-8 px-3 text-[13px] rounded-lg',
  md: 'h-10 px-4 text-[14px] rounded-lg',
  lg: 'h-11 px-5 text-[14px] rounded-xl',
};

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) => (
  <button
    type={type}
    disabled={disabled || loading}
    className={`inline-flex items-center justify-center gap-2 font-semibold transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#087F8C]/25 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
      BTN_VARIANTS[variant] || BTN_VARIANTS.primary
    } ${BTN_SIZES[size] || BTN_SIZES.md} ${className}`}
    {...props}
  >
    {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
    {children}
  </button>
);

const BADGE_TONES = {
  teal: 'bg-[#EDF9F8] text-[#087F8C] border-[#B5E8DD]',
  navy: 'bg-[#EEF2F8] text-[#172B4D] border-[#C7D3E6]',
  mint: 'bg-[#DDF5EE] text-[#066671] border-[#B5E8DD]',
  success: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
  warning: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  error: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]',
  neutral: 'bg-[#F7F9FC] text-[#697586] border-[#E5EAF0]',
};

export const Badge = ({ children, tone = 'neutral', className = '' }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-semibold border ${
      BADGE_TONES[tone] || BADGE_TONES.neutral
    } ${className}`}
  >
    {children}
  </span>
);

export const Input = ({ label, error, hint, className = '', id, ...props }) => (
  <div className="space-y-1.5">
    {label && (
      <label htmlFor={id} className="block text-[13px] font-semibold text-[#202938]">
        {label}
      </label>
    )}
    <input
      id={id}
      className={`w-full h-10 px-3.5 rounded-lg bg-white border text-[14px] text-[#202938] placeholder:text-[#94A3B8] transition-colors focus:outline-none focus:ring-2 focus:ring-[#087F8C]/20 focus:border-[#087F8C] ${
        error ? 'border-[#DC2626]' : 'border-[#E5EAF0]'
      } ${className}`}
      {...props}
    />
    {error && <p className="text-[12px] font-medium text-[#B91C1C]">{error}</p>}
    {!error && hint && <p className="text-[12px] text-[#697586]">{hint}</p>}
  </div>
);

export const Select = ({ label, error, children, className = '', id, ...props }) => (
  <div className="space-y-1.5">
    {label && (
      <label htmlFor={id} className="block text-[13px] font-semibold text-[#202938]">
        {label}
      </label>
    )}
    <select
      id={id}
      className={`w-full h-10 px-3 rounded-lg bg-white border text-[14px] text-[#202938] transition-colors focus:outline-none focus:ring-2 focus:ring-[#087F8C]/20 focus:border-[#087F8C] ${
        error ? 'border-[#DC2626]' : 'border-[#E5EAF0]'
      } ${className}`}
      {...props}
    >
      {children}
    </select>
    {error && <p className="text-[12px] font-medium text-[#B91C1C]">{error}</p>}
  </div>
);

export const Alert = ({ tone = 'info', title, children, className = '' }) => {
  const styles = {
    info: 'bg-[#EDF9F8] border-[#B5E8DD] text-[#08525B]',
    success: 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]',
    warning: 'bg-[#FEF3C7] border-[#FDE68A] text-[#B45309]',
    error: 'bg-[#FEE2E2] border-[#FECACA] text-[#B91C1C]',
  };
  const icons = {
    info: Info,
    success: CheckCircle2,
    warning: AlertTriangle,
    error: AlertCircle,
  };
  const Icon = icons[tone] || Info;
  return (
    <div className={`p-3.5 rounded-xl border text-[13px] flex items-start gap-2.5 ${styles[tone] || styles.info} ${className}`}>
      <Icon className="w-4 h-4 shrink-0 mt-0.5" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
};

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="py-12 px-6 text-center">
    {Icon && (
      <div className="w-12 h-12 rounded-xl bg-[#F7F9FC] border border-[#E5EAF0] text-[#697586] flex items-center justify-center mx-auto mb-3">
        <Icon className="w-6 h-6" />
      </div>
    )}
    <h3 className="text-[16px] font-bold text-[#172B4D]">{title}</h3>
    {description && <p className="text-[13px] text-[#697586] mt-1 max-w-md mx-auto">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const SkeletonRows = ({ rows = 4 }) => (
  <div className="space-y-3 p-5 animate-pulse">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="h-10 bg-[#F1F5F9] rounded-lg" />
    ))}
  </div>
);

export const DataTable = ({
  columns = [],
  data = [],
  loading = false,
  searchable = true,
  searchPlaceholder = 'Search records...',
  filterSlot = null,
  pageSize = 10,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  emptyIcon = null,
}) => {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = Array.isArray(data) ? [...data] : [];
    if (q) {
      list = list.filter((row) =>
        columns.some((col) => {
          const v = typeof col.accessor === 'function' ? col.accessor(row) : row?.[col.key];
          return String(v ?? '').toLowerCase().includes(q);
        })
      );
    }
    if (sortKey) {
      list.sort((a, b) => {
        const va = a?.[sortKey] ?? '';
        const vb = b?.[sortKey] ?? '';
        if (typeof va === 'number' && typeof vb === 'number') {
          return sortDir === 'asc' ? va - vb : vb - va;
        }
        return sortDir === 'asc'
          ? String(va).localeCompare(String(vb))
          : String(vb).localeCompare(String(va));
      });
    }
    return list;
  }, [data, columns, query, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  return (
    <Card className="overflow-hidden">
      {(searchable || filterSlot) && (
        <div className="px-5 py-3.5 border-b border-[#E5EAF0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAFCFF]">
          {searchable && (
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#697586] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-white border border-[#E5EAF0] text-[13px] text-[#202938] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#087F8C]/20 focus:border-[#087F8C]"
              />
            </div>
          )}
          {filterSlot && <div className="flex flex-wrap items-center gap-2">{filterSlot}</div>}
        </div>
      )}

      {loading ? (
        <SkeletonRows rows={5} />
      ) : paged.length === 0 ? (
        <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F9FC] border-b border-[#E5EAF0]">
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className={`px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-[#697586] whitespace-nowrap ${
                        col.sortable ? 'cursor-pointer select-none hover:text-[#172B4D]' : ''
                      } ${col.headerClassName || ''}`}
                      onClick={() => col.sortable && toggleSort(col.key)}
                    >
                      <span className="inline-flex items-center gap-1">
                        {col.label}
                        {col.sortable && <ArrowUpDown className="w-3 h-3 opacity-60" />}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF0] text-[14px] text-[#202938]">
                {paged.map((row, idx) => (
                  <tr key={row.id ?? row.ticket_id ?? idx} className="hover:bg-[#F7F9FC]/80 transition-colors">
                    {columns.map((col) => (
                      <td key={col.key} className={`px-4 py-3.5 align-middle ${col.cellClassName || ''}`}>
                        {col.render ? col.render(row) : row?.[col.key]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filtered.length > pageSize && (
            <div className="px-5 py-3 border-t border-[#E5EAF0] flex items-center justify-between text-[13px] text-[#697586] bg-[#FAFCFF]">
              <span>
                Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of {filtered.length}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-[#E5EAF0] bg-white hover:bg-[#F7F9FC] disabled:opacity-40 cursor-pointer"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2 font-semibold text-[#172B4D]">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg border border-[#E5EAF0] bg-white hover:bg-[#F7F9FC] disabled:opacity-40 cursor-pointer"
                  aria-label="Next page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
};
