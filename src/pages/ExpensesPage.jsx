import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Download,
  Repeat,
  ReceiptText,
  Wallet,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CATEGORY_MAP,
  GENERAL_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_MAP,
  PAYMENT_METHODS,
  PERSONAL_CATEGORIES,
} from '../utils/constants';
import {
  formatDate,
  formatMoney,
  getMonthKey,
  getMonthLabel,
} from '../utils/format';
import {
  Badge,
  Button,
  Card,
  CategoryIcon,
  ConfirmDialog,
  EmptyState,
  PageIntro,
} from '../components/ui/Primitives';

export default function ExpensesPage({ onOpenAddEntry, onEditEntry }) {
  const {
    userData,
    currency,
    deleteExpense,
    exportExpensesCsv,
    transactionsLoading,
    transactionsError,
    refreshTransactions,
  } = useApp();

  const [scopeTab, setScopeTab] = useState('all'); // all | personal | general | income
  const [monthFilter, setMonthFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [recurringOnly, setRecurringOnly] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const nonTripEntries = useMemo(
    () =>
      (userData.expenses || [])
        .filter((e) => e.scope !== 'trip')
        .sort((a, b) => (b.date || '').localeCompare(a.date || '')),
    [userData.expenses]
  );

  const availableMonths = useMemo(() => {
    const set = new Set();
    nonTripEntries.forEach((e) => {
      const m = getMonthKey(e.date);
      if (m) set.add(m);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [nonTripEntries]);

  const categoryOptions = useMemo(() => {
    if (scopeTab === 'personal') return PERSONAL_CATEGORIES;
    if (scopeTab === 'general') return GENERAL_CATEGORIES;
    if (scopeTab === 'income') return INCOME_CATEGORIES;
    return [...PERSONAL_CATEGORIES, ...GENERAL_CATEGORIES, ...INCOME_CATEGORIES];
  }, [scopeTab]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const result = nonTripEntries.filter((e) => {
      if (scopeTab !== 'all' && e.scope !== scopeTab) return false;
      if (monthFilter !== 'all' && getMonthKey(e.date) !== monthFilter) return false;
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (methodFilter !== 'all' && e.paymentMethod !== methodFilter) return false;
      if (recurringOnly && !e.recurring) return false;
      if (dateFrom && e.date < dateFrom) return false;
      if (dateTo && e.date > dateTo) return false;
      if (q && !`${e.title} ${e.notes || ''} ${CATEGORY_MAP[e.category]?.label || ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    return result.sort((a, b) => {
      if (sortBy === 'amount-desc') return Number(b.amount) - Number(a.amount);
      if (sortBy === 'amount-asc') return Number(a.amount) - Number(b.amount);
      if (sortBy === 'date-asc') return (a.date || '').localeCompare(b.date || '');
      return (b.date || '').localeCompare(a.date || '');
    });
  }, [
    nonTripEntries,
    scopeTab,
    monthFilter,
    categoryFilter,
    methodFilter,
    recurringOnly,
    dateFrom,
    dateTo,
    search,
    sortBy,
  ]);

  const totals = useMemo(() => {
    let income = 0;
    let personal = 0;
    let general = 0;
    filtered.forEach((e) => {
      const amt = Number(e.amount) || 0;
      if (e.scope === 'income') income += amt;
      else if (e.scope === 'general') general += amt;
      else personal += amt;
    });
    return { income, personal, general, net: income - personal - general };
  }, [filtered]);

  useEffect(() => {
    setPage(1);
  }, [
    scopeTab,
    monthFilter,
    categoryFilter,
    methodFilter,
    recurringOnly,
    dateFrom,
    dateTo,
    search,
    sortBy,
  ]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleEntries = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5 animate-fade">
      <PageIntro
        eyebrow="Money movement"
        title="Transactions"
        description="Search, filter, and review every income and expense."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => exportExpensesCsv(filtered, `ledger-${scopeTab}`)}
              disabled={filtered.length === 0}
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </Button>
            <Button
              size="sm"
              onClick={() => onOpenAddEntry(scopeTab === 'all' ? 'personal' : scopeTab)}
            >
              <Plus className="w-3.5 h-3.5" />
              Add Entry
            </Button>
          </>
        }
      />

      {transactionsLoading && (
        <div className="rounded-xl border border-line bg-white px-4 py-3 text-xs font-semibold text-ink-muted">
          Loading transactions...
        </div>
      )}
      {transactionsError && (
        <div className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 flex items-center justify-between gap-3 text-xs font-medium text-[#A22D2D]">
          <span>{transactionsError}</span>
          <button type="button" onClick={refreshTransactions} className="font-bold underline">
            Retry
          </button>
        </div>
      )}

      {/* Scope Filter Tabs + Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'all', label: 'All Entries' },
            { id: 'personal', label: 'Personal' },
            { id: 'general', label: 'General & Bills' },
            { id: 'income', label: 'Income' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setScopeTab(tab.id);
                setCategoryFilter('all');
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                scopeTab === tab.id
                  ? 'bg-ink text-white'
                  : 'bg-white border border-line text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card padding="p-5">
          <div className="text-[11px] font-semibold text-ink-muted">Income</div>
          <div className="text-lg sm:text-xl font-extrabold font-mono text-pine mt-1">
            {formatMoney(totals.income, currency, { showSign: totals.income > 0 })}
          </div>
        </Card>
        <Card padding="p-5">
          <div className="text-[11px] font-semibold text-ink-muted">Personal Spend</div>
          <div className="text-lg sm:text-xl font-extrabold font-mono text-cobalt mt-1">
            {formatMoney(totals.personal, currency)}
          </div>
        </Card>
        <Card padding="p-5">
          <div className="text-[11px] font-semibold text-ink-muted">General &amp; Bills</div>
          <div className="text-lg sm:text-xl font-extrabold font-mono text-[#2C3A47] mt-1">
            {formatMoney(totals.general, currency)}
          </div>
        </Card>
        <Card padding="p-5">
          <div className="text-[11px] font-semibold text-ink-muted">Filtered Net</div>
          <div
            className={`text-lg sm:text-xl font-extrabold font-mono mt-1 ${
              totals.net >= 0 ? 'text-pine' : 'text-danger'
            }`}
          >
            {formatMoney(totals.net, currency, { showSign: true })}
          </div>
        </Card>
      </div>

      {/* Filters + Ledger Table */}
      <Card padding="p-0" className="overflow-hidden">
        <div className="p-4 border-b border-line space-y-3">
          <div className="flex flex-col md:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search title, category, or notes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-canvas text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-pine/25 focus:border-pine"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-pine/25"
              >
                <option value="all">All Months</option>
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {getMonthLabel(m)}
                  </option>
                ))}
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-pine/25"
              >
                <option value="all">All Categories</option>
                {categoryOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>

              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-pine/25"
              >
                <option value="all">All Payments</option>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setRecurringOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  recurringOnly
                    ? 'bg-pine-soft border-pine text-pine'
                    : 'bg-white border-line text-ink-muted hover:text-ink'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                Recurring
              </button>

              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label="From date"
                className="rounded-xl border border-line bg-white px-3 py-2 text-xs"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="To date"
                className="rounded-xl border border-line bg-white px-3 py-2 text-xs"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="date-desc">Newest first</option>
                <option value="date-asc">Oldest first</option>
                <option value="amount-desc">Highest amount</option>
                <option value="amount-asc">Lowest amount</option>
              </select>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10">
            <EmptyState
              icon={Wallet}
              title={nonTripEntries.length === 0 ? 'No personal or general entries yet' : 'No matching entries'}
              description="Track salaries, rent, groceries, dining, subscriptions, and everyday personal costs."
              action={
                <Button size="sm" onClick={() => onOpenAddEntry('personal')}>
                  <Plus className="w-3.5 h-3.5" />
                  Add Expense
                </Button>
              }
            />
          </div>
        ) : (
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-canvas/70 text-xs font-bold uppercase tracking-wider text-ink-soft">
                  <th className="py-4 px-5">Entry</th>
                  <th className="py-4 px-4 hidden md:table-cell">Category</th>
                  <th className="py-4 px-4 hidden sm:table-cell">Date</th>
                  <th className="py-4 px-4 hidden lg:table-cell">Payment</th>
                  <th className="py-4 px-5 text-right">Amount</th>
                  <th className="py-4 px-4 text-right w-20">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {visibleEntries.map((entry) => {
                  const cat = CATEGORY_MAP[entry.category];
                  const isIncome = entry.scope === 'income';
                  return (
                    <tr
                      key={entry.id}
                      className="hover:bg-canvas/60 transition-colors"
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-ink">{entry.title}</span>
                          <Badge
                            bg={
                              entry.scope === 'income'
                                ? '#E6F4EF'
                                : entry.scope === 'general'
                                  ? '#F1EFE9'
                                  : '#EBF1FB'
                            }
                            color={
                              entry.scope === 'income'
                                ? '#0F6E56'
                                : entry.scope === 'general'
                                  ? '#2C3A47'
                                  : '#2558B0'
                            }
                          >
                            {entry.scope.charAt(0).toUpperCase() + entry.scope.slice(1)}
                          </Badge>
                          {entry.recurring && (
                            <span
                              className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-pine"
                              title="Recurring monthly"
                            >
                              <Repeat className="w-3 h-3" />
                            </span>
                          )}
                          {entry.receiptImage && (
                            <button
                              type="button"
                              onClick={() =>
                                window.open(entry.receiptImage, '_blank', 'noopener,noreferrer')
                              }
                              className="inline-flex items-center gap-1 text-[10px] font-semibold text-pine"
                              title="Open receipt"
                            >
                              <ReceiptText className="w-3 h-3" />
                              Receipt
                            </button>
                          )}
                        </div>
                        {entry.notes && (
                          <div className="text-xs text-ink-soft mt-0.5 line-clamp-1">
                            {entry.notes}
                          </div>
                        )}
                        <div className="text-[11px] text-ink-soft mt-0.5 sm:hidden">
                          {cat?.label || entry.category} · {formatDate(entry.date, 'short')}
                        </div>
                      </td>
                      <td className="py-4 px-4 hidden md:table-cell">
                        <span className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted">
                          <CategoryIcon
                            category={entry.category}
                            color={cat?.color || '#5C6470'}
                            size="sm"
                          />
                          {cat?.label || entry.category}
                        </span>
                      </td>
                      <td className="py-4 px-4 hidden sm:table-cell text-xs text-ink-muted whitespace-nowrap">
                        {formatDate(entry.date, 'full')}
                      </td>
                      <td className="py-4 px-4 hidden lg:table-cell text-xs text-ink-muted">
                        {PAYMENT_MAP[entry.paymentMethod]?.label || entry.paymentMethod}
                      </td>
                      <td
                        className={`py-4 px-5 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                          isIncome ? 'text-pine' : 'text-ink'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatMoney(entry.amount, currency)}
                      </td>
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onEditEntry(entry)}
                            className="p-1.5 rounded-lg text-ink-soft hover:text-ink hover:bg-[#EAE7DF]"
                            aria-label="Edit entry"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setConfirmDelete(entry)}
                            className="p-1.5 rounded-lg text-ink-soft hover:text-danger hover:bg-danger-soft"
                            aria-label="Delete entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > 0 && (
          <>
            <div className="md:hidden divide-y divide-line">
              {visibleEntries.map((entry) => {
                const cat = CATEGORY_MAP[entry.category];
                const isIncome = entry.scope === 'income';
                return (
                  <div key={entry.id} className="p-4 flex items-start gap-3">
                    <CategoryIcon
                      category={entry.category}
                      color={cat?.color || '#5C6470'}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-ink truncate">
                            {entry.title}
                          </div>
                          <div className="text-[11px] text-ink-soft mt-0.5">
                            {cat?.label || entry.category} · {formatDate(entry.date, 'short')}
                          </div>
                        </div>
                        <div
                          className={`font-mono text-sm font-bold shrink-0 ${
                            isIncome ? 'text-pine' : 'text-ink'
                          }`}
                        >
                          {isIncome ? '+' : '-'}
                          {formatMoney(entry.amount, currency)}
                        </div>
                      </div>
                      {entry.notes && (
                        <p className="text-xs text-ink-soft mt-1 line-clamp-1">
                          {entry.notes}
                        </p>
                      )}
                      <div className="flex items-center justify-end gap-1 mt-2">
                        <button
                          onClick={() => onEditEntry(entry)}
                          className="p-1.5 rounded-lg text-ink-soft hover:text-ink hover:bg-[#EAE7DF]"
                          aria-label="Edit entry"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setConfirmDelete(entry)}
                          className="p-1.5 rounded-lg text-ink-soft hover:text-danger hover:bg-danger-soft"
                          aria-label="Delete entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {pageCount > 1 && (
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-line">
                <div className="text-xs text-ink-soft">
                  Showing {(page - 1) * pageSize + 1}–
                  {Math.min(page * pageSize, filtered.length)} of {filtered.length}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                    disabled={page === 1}
                    className="p-2 rounded-lg border border-line text-ink-muted disabled:opacity-40"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 text-xs font-semibold text-ink-muted">
                    {page} / {pageCount}
                  </span>
                  <button
                    onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
                    disabled={page === pageCount}
                    className="p-2 rounded-lg border border-line text-ink-muted disabled:opacity-40"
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

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Delete this entry?"
        message={`Remove "${confirmDelete?.title}" (${formatMoney(confirmDelete?.amount || 0, currency)}) from your ledger?`}
        confirmLabel="Delete"
        onConfirm={async () => {
          await deleteExpense(confirmDelete.id);
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}
