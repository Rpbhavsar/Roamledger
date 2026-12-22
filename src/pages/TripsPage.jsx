import React, { useMemo, useState } from 'react';
import {
  Plane,
  Plus,
  MapPin,
  Calendar,
  Users,
  ArrowLeft,
  Pencil,
  Trash2,
  CheckCircle2,
  ArrowRight,
  Search,
  Download,
  Undo2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../context/AppContext';
import {
  CATEGORY_MAP,
  getTripDisplayStatus,
  PAYMENT_MAP,
  TRIP_ACCENTS,
  TRIP_CATEGORIES,
  TRIP_STATUS_MAP,
} from '../utils/constants';
import { formatDate, formatDateRange, formatMoney } from '../utils/format';
import { calculateTripBalances, getExpenseShares } from '../utils/settlements';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  PageIntro,
  ProgressBar,
} from '../components/ui/Primitives';

export default function TripsPage({
  selectedTripId,
  onSelectTrip,
  onOpenAddTrip,
  onEditTrip,
  onOpenAddEntry,
  onEditEntry,
}) {
  const {
    userData,
    currency,
    deleteTrip,
    deleteExpense,
    addSettlement,
    deleteSettlement,
    exportExpensesCsv,
    tripsLoading,
    tripsError,
    refreshTrips,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState('all');
  const [detailTab, setDetailTab] = useState('expenses');
  const [expSearch, setExpSearch] = useState('');
  const [expCategory, setExpCategory] = useState('all');
  const [confirmDeleteTrip, setConfirmDeleteTrip] = useState(null);
  const [confirmDeleteExp, setConfirmDeleteExp] = useState(null);

  const trips = userData.trips || [];
  const allExpenses = userData.expenses || [];
  const allSettlements = userData.settlements || [];

  const selectedTrip = useMemo(
    () => trips.find((t) => t.id === selectedTripId) || null,
    [trips, selectedTripId]
  );

  // Single trip computations
  const tripExpenses = useMemo(() => {
    if (!selectedTrip) return [];
    return allExpenses
      .filter((e) => e.scope === 'trip' && e.tripId === selectedTrip.id)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [allExpenses, selectedTrip]);

  const tripSettlements = useMemo(() => {
    if (!selectedTrip) return [];
    return allSettlements
      .filter((s) => s.tripId === selectedTrip.id)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [allSettlements, selectedTrip]);

  const budgetHistory = useMemo(
    () =>
      [...(selectedTrip?.budgetHistory || [])].sort((a, b) =>
        (b.createdAt || b.date || '').localeCompare(a.createdAt || a.date || '')
      ),
    [selectedTrip]
  );

  const tripBalances = useMemo(() => {
    if (!selectedTrip) return null;
    return calculateTripBalances(selectedTrip, tripExpenses, tripSettlements);
  }, [selectedTrip, tripExpenses, tripSettlements]);

  const filteredTripExpenses = useMemo(() => {
    const q = expSearch.trim().toLowerCase();
    return tripExpenses.filter((e) => {
      if (expCategory !== 'all' && e.category !== expCategory) return false;
      if (q && !`${e.title} ${e.notes || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tripExpenses, expSearch, expCategory]);

  const categoryBreakdown = useMemo(() => {
    const totals = {};
    tripExpenses.forEach((e) => {
      totals[e.category] = (totals[e.category] || 0) + (Number(e.amount) || 0);
    });
    return Object.entries(totals)
      .map(([id, value]) => ({
        id,
        name: CATEGORY_MAP[id]?.label || id,
        value,
        color: CATEGORY_MAP[id]?.color || '#5C6470',
      }))
      .sort((a, b) => b.value - a.value);
  }, [tripExpenses]);

  const dailySpendData = useMemo(() => {
    const map = {};
    tripExpenses.forEach((e) => {
      const d = e.date || 'Unknown';
      map[d] = (map[d] || 0) + (Number(e.amount) || 0);
    });
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, amount]) => ({
        label: formatDate(date, 'short'),
        amount,
      }));
  }, [tripExpenses]);

  // --- SINGLE TRIP DETAIL VIEW ---
  if (selectedTrip) {
    const accent = TRIP_ACCENTS.find((a) => a.id === selectedTrip.accent) || TRIP_ACCENTS[0];
    const status = TRIP_STATUS_MAP[getTripDisplayStatus(selectedTrip)] || TRIP_STATUS_MAP.ongoing;
    const memberMap = Object.fromEntries((selectedTrip.members || []).map((m) => [m.id, m]));
    const selfMember = selectedTrip.members?.find((m) => m.isSelf);
    const selfShare = selfMember ? tripBalances?.owed[selfMember.id] || 0 : tripBalances?.totalSpent || 0;
    const selfNet = selfMember ? tripBalances?.net[selfMember.id] || 0 : 0;
    const remainingBudget = (Number(selectedTrip.budget) || 0) - (tripBalances?.totalSpent || 0);

    return (
      <div className="space-y-6 animate-fade">
        {tripsLoading && (
          <div className="rounded-xl border border-line bg-white px-4 py-3 text-xs font-semibold text-ink-muted">
            Loading trips...
          </div>
        )}
        {tripsError && (
          <div className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 flex items-center justify-between gap-3 text-xs font-medium text-[#A22D2D]">
            <span>{tripsError}</span>
            <button type="button" onClick={refreshTrips} className="font-bold underline">
              Retry
            </button>
          </div>
        )}
        {/* Back + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => onSelectTrip(null)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            All Trips
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                exportExpensesCsv(
                  tripExpenses,
                  selectedTrip.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
                )
              }
              disabled={tripExpenses.length === 0}
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={() => onEditTrip(selectedTrip)}>
              <Pencil className="w-3.5 h-3.5" />
              Edit Trip
            </Button>
            <Button
              variant="dangerSoft"
              size="sm"
              onClick={() => setConfirmDeleteTrip(selectedTrip)}
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </Button>
            <Button
              variant="terra"
              size="sm"
              onClick={() => onOpenAddEntry('trip', selectedTrip.id)}
            >
              <Plus className="w-3.5 h-3.5" />
              Add Trip Expense
            </Button>
          </div>
        </div>

        {/* Hero Trip Banner */}
        <div
          className="rounded-2xl border overflow-hidden"
          style={{ backgroundColor: accent.soft, borderColor: `${accent.color}30` }}
        >
          {selectedTrip.coverImage && (
            <div className="h-40 sm:h-48 overflow-hidden">
              <img
                src={selectedTrip.coverImage}
                alt={`${selectedTrip.name} cover`}
                className="w-full h-full object-cover"
              />

            </div>
          )}
          <div className="p-6">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-2xl font-extrabold text-ink tracking-tight">
                  {selectedTrip.name}
                </h2>
                <Badge bg={status.badgeBg} color={status.badgeText}>
                  {status.label}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-2 text-xs font-medium text-ink-muted">
                {selectedTrip.destination && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" style={{ color: accent.color }} />
                    {selectedTrip.destination}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDateRange(selectedTrip.startDate, selectedTrip.endDate)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  {(selectedTrip.members || []).map((m) => m.name).join(', ')}
                </span>
              </div>
              {selectedTrip.notes && (
                <p className="text-xs text-ink-muted mt-2.5 max-w-2xl">{selectedTrip.notes}</p>
              )}
            </div>

            <div className="min-w-[200px] bg-white/80 backdrop-blur-xs border border-white rounded-xl p-3.5">
              <div className="flex items-baseline justify-between text-xs mb-1.5">
                <span className="text-ink-muted font-semibold">Trip Budget</span>
                <span className="font-mono font-bold text-ink">
                  {selectedTrip.budget > 0
                    ? `${Math.round(((tripBalances?.totalSpent || 0) / selectedTrip.budget) * 100)}%`
                    : '—'}
                </span>
              </div>
              <ProgressBar
                value={tripBalances?.totalSpent || 0}
                max={selectedTrip.budget || 1}
                color={accent.color}
                autoAlert
              />
              <div className="flex items-center justify-between text-[11px] font-mono text-ink-muted mt-1.5">
                <span>{formatMoney(tripBalances?.totalSpent || 0, currency)} spent</span>
                <span>{formatMoney(selectedTrip.budget || 0, currency)}</span>
              </div>
              {budgetHistory[0]?.type === 'increase' && (
                <div className="mt-2 text-[11px] font-semibold text-pine">
                  Latest increase: +{formatMoney(budgetHistory[0].change, currency)}
                </div>
              )}
            </div>
          </div>

          {budgetHistory.length > 0 && (
            <Card padding="p-4">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div>
                  <h3 className="text-sm font-bold text-ink">Trip Budget History</h3>
                  <p className="text-[11px] text-ink-soft">
                    Every budget change is saved with its date and amount.
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-semibold text-ink-muted">Current Budget</div>
                  <div className="text-base font-extrabold font-mono text-ink">
                    {formatMoney(selectedTrip.budget || 0, currency)}
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                {budgetHistory.map((record) => (
                  <div
                    key={record.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-canvas border border-line"
                  >
                    <div>
                      <div className="text-xs font-semibold text-ink">
                        {record.type === 'initial'
                          ? 'Initial budget'
                          : record.type === 'increase'
                            ? 'Budget increased'
                            : 'Budget decreased'}
                      </div>
                      <div className="text-[11px] text-ink-soft">
                        {formatDate(record.date, 'full')}
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`text-xs font-bold font-mono ${
                          record.change > 0 ? 'text-pine' : 'text-danger'
                        }`}
                      >
                        {record.change > 0 ? '+' : ''}
                        {formatMoney(record.change, currency)}
                      </div>
                      <div className="text-[11px] font-mono text-ink-muted">
                        {formatMoney(record.newBudget, currency)} total
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
          </div>
        </div>

        {/* Stat Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <Card padding="p-4">
            <div className="text-[11px] font-semibold text-ink-muted">Total Trip Spend</div>
            <div className="text-xl font-extrabold font-mono text-ink mt-1">
              {formatMoney(tripBalances?.totalSpent || 0, currency)}
            </div>
          </Card>
          <Card padding="p-4">
            <div className="text-[11px] font-semibold text-ink-muted">Your Fair Share</div>
            <div className="text-xl font-extrabold font-mono text-ink mt-1">
              {formatMoney(selfShare, currency)}
            </div>
          </Card>
          <Card padding="p-4">
            <div className="text-[11px] font-semibold text-ink-muted">Budget Remaining</div>
            <div
              className={`text-xl font-extrabold font-mono mt-1 ${
                remainingBudget >= 0 ? 'text-pine' : 'text-danger'
              }`}
            >
              {selectedTrip.budget > 0 ? formatMoney(remainingBudget, currency) : 'No limit'}
            </div>
          </Card>
          <Card padding="p-4">
            <div className="text-[11px] font-semibold text-ink-muted">Your Split Status</div>
            <div
              className={`text-xl font-extrabold font-mono mt-1 ${
                selfNet > 0.5
                  ? 'text-pine'
                  : selfNet < -0.5
                    ? 'text-danger'
                    : 'text-ink-muted'
              }`}
            >
              {selfNet > 0.5
                ? `+${formatMoney(selfNet, currency)}`
                : selfNet < -0.5
                  ? `-${formatMoney(Math.abs(selfNet), currency)}`
                  : 'Settled'}
            </div>
          </Card>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-2 border-b border-line">
          {[
            { id: 'expenses', label: `Expenses (${tripExpenses.length})` },
            {
              id: 'settle',
              label: `Split & Settle (${tripBalances?.transfers?.length || 0})`,
            },
            { id: 'breakdown', label: 'Breakdown' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setDetailTab(t.id)}
              className={`px-4 py-2.5 text-sm font-bold border-b-2 transition-colors ${
                detailTab === t.id
                  ? 'border-terra text-terra'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: EXPENSES */}
        {detailTab === 'expenses' && (
          <Card padding="p-0" className="overflow-hidden">
            <div className="p-4 border-b border-line flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search trip expenses..."
                  value={expSearch}
                  onChange={(e) => setExpSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-canvas text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-pine/25 focus:border-pine"
                />
              </div>
              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value)}
                className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-pine/25"
              >
                <option value="all">All Categories</option>
                {TRIP_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            {filteredTripExpenses.length === 0 ? (
              <div className="p-10">
                <EmptyState
                  icon={Plane}
                  title="No expenses logged for this trip yet"
                  description="Add flights, stays, food, cabs, or solo purchases."
                  action={
                    <Button
                      variant="terra"
                      size="sm"
                      onClick={() => onOpenAddEntry('trip', selectedTrip.id)}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add First Trip Expense
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="divide-y divide-line">
                {filteredTripExpenses.map((exp) => {
                  const cat = CATEGORY_MAP[exp.category];
                  const payer = memberMap[exp.paidBy]?.name || 'You';
                  const shares = getExpenseShares(exp, selectedTrip.members);
                  const participantCount = Object.keys(shares).length;
                  return (
                    <div
                      key={exp.id}
                      className="px-5 py-3.5 flex items-center gap-3.5 hover:bg-canvas/60 transition-colors"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat?.color || '#5C6470' }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-ink truncate">
                            {exp.title}
                          </span>
                          <Badge
                            bg={exp.splitMode === 'personal' ? '#F1EFE9' : '#EBF1FB'}
                            color={exp.splitMode === 'personal' ? '#5C6470' : '#2558B0'}
                          >
                            {exp.splitMode === 'personal'
                              ? 'Solo'
                              : exp.splitMode === 'custom'
                                ? 'Custom Split'
                                : `Split ÷ ${participantCount}`}
                          </Badge>
                        </div>
                        <div className="text-xs text-ink-soft mt-0.5">
                          Paid by <span className="font-semibold text-ink-muted">{payer}</span> ·{' '}
                          {cat?.label || exp.category} · {PAYMENT_MAP[exp.paymentMethod]?.label || exp.paymentMethod} ·{' '}
                          {formatDate(exp.date, 'full')}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-extrabold font-mono text-ink">
                          {formatMoney(exp.amount, currency)}
                        </div>
                        <div className="flex items-center justify-end gap-1 mt-1">
                          <button
                            onClick={() => onEditEntry(exp)}
                            className="p-1 rounded-lg text-ink-soft hover:text-ink hover:bg-[#EAE7DF]"
                            aria-label="Edit expense"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteExp(exp)}
                            className="p-1 rounded-lg text-ink-soft hover:text-danger hover:bg-danger-soft"
                            aria-label="Delete expense"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        )}

        {/* TAB 2: SPLIT & SETTLE */}
        {detailTab === 'settle' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Suggested Settlements */}
            <Card>
              <h3 className="text-sm font-bold text-ink">Smart Settlement Plan</h3>
              <p className="text-xs text-ink-soft mt-0.5 mb-4">
                Fewest transfers needed to square up every traveler.
              </p>

              {(tripBalances?.transfers || []).length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center rounded-xl bg-pine-soft/60 border border-pine/20">
                  <CheckCircle2 className="w-8 h-8 text-pine mb-2" />
                  <div className="text-sm font-bold text-pine-dark">All settled up!</div>
                  <div className="text-xs text-pine/80 mt-0.5">
                    Nobody owes anything on this trip.
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {tripBalances.transfers.map((tr, idx) => (
                    <div
                      key={`${tr.fromId}-${tr.toId}-${idx}`}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-canvas border border-line"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-bold text-ink flex-wrap">
                          <span>{tr.fromName}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-terra" />
                          <span>{tr.toName}</span>
                        </div>
                        <div className="text-xs font-mono font-bold text-terra mt-0.5">
                          {formatMoney(tr.amount, currency)}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        onClick={() =>
                          addSettlement({
                            tripId: selectedTrip.id,
                            fromId: tr.fromId,
                            toId: tr.toId,
                            amount: tr.amount,
                            notes: `Settled balance (${tr.fromName} → ${tr.toName})`,
                          })
                        }
                      >
                        Mark Settled
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {/* Recorded Settlements History */}
              {tripSettlements.length > 0 && (
                <div className="mt-6 pt-4 border-t border-line">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-ink-soft mb-2.5">
                    Recorded Settlements ({tripSettlements.length})
                  </h4>
                  <div className="space-y-2">
                    {tripSettlements.map((st) => (
                      <div
                        key={st.id}
                        className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-xl bg-pine-soft/50 border border-pine/15"
                      >
                        <div>
                          <span className="font-bold text-pine-dark">
                            {memberMap[st.fromId]?.name || 'Member'} paid{' '}
                            {memberMap[st.toId]?.name || 'Member'}
                          </span>
                          <span className="text-ink-muted ml-2">
                            {formatDate(st.date, 'full')}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-pine">
                            {formatMoney(st.amount, currency)}
                          </span>
                          <button
                            onClick={() => deleteSettlement(st.id)}
                            className="text-ink-soft hover:text-danger"
                            title="Undo settlement"
                          >
                            <Undo2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            {/* Per-Member Balance Table */}
            <Card>
              <h3 className="text-sm font-bold text-ink">Traveler Balances</h3>
              <p className="text-xs text-ink-soft mt-0.5 mb-4">
                Compare what each traveler paid vs their actual share.
              </p>

              <div className="space-y-2.5">
                {(selectedTrip.members || []).map((m) => {
                  const paid = tripBalances?.paid[m.id] || 0;
                  const owed = tripBalances?.owed[m.id] || 0;
                  const net = tripBalances?.net[m.id] || 0;
                  return (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-xl border border-line flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-bold text-ink">
                          {m.name} {m.isSelf && <span className="text-[11px] text-pine">(you)</span>}
                        </div>
                        <div className="text-[11px] text-ink-soft font-mono mt-0.5">
                          Paid {formatMoney(paid, currency)} · Share {formatMoney(owed, currency)}
                        </div>
                      </div>
                      <Badge
                        bg={net > 0.5 ? '#E6F4EF' : net < -0.5 ? '#FCECEC' : '#F1EFE9'}
                        color={net > 0.5 ? '#0F6E56' : net < -0.5 ? '#C23B3B' : '#5C6470'}
                      >
                        {net > 0.5
                          ? `Gets ${formatMoney(net, currency)}`
                          : net < -0.5
                            ? `Owes ${formatMoney(Math.abs(net), currency)}`
                            : 'Even'}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {/* TAB 3: BREAKDOWN */}
        {detailTab === 'breakdown' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <h3 className="text-sm font-bold text-ink mb-4">Spending by Category</h3>
              {categoryBreakdown.length === 0 ? (
                <div className="py-10 text-center text-xs text-ink-soft">
                  Add trip expenses to see the category breakdown.
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <div className="w-48 h-48 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryBreakdown}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={52}
                          outerRadius={80}
                          paddingAngle={3}
                        >
                          {categoryBreakdown.map((entry) => (
                            <Cell key={entry.id} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => formatMoney(v, currency)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    {categoryBreakdown.map((c) => (
                      <div key={c.id} className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-2 font-medium text-ink">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: c.color }}
                          />
                          {c.name}
                        </span>
                        <span className="font-mono font-bold text-ink">
                          {formatMoney(c.value, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            <Card>
              <h3 className="text-sm font-bold text-ink mb-4">Daily Trip Spending</h3>
              {dailySpendData.length === 0 ? (
                <div className="py-10 text-center text-xs text-ink-soft">
                  Add trip expenses to see daily totals.
                </div>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dailySpendData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EAE7DF" vertical={false} />
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#5C6470', fontSize: 11 }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#8A919C', fontSize: 11 }}
                      />
                      <Tooltip formatter={(v) => formatMoney(v, currency)} />
                      <Bar dataKey="amount" fill={accent.color} radius={[6, 6, 0, 0]} maxBarSize={34} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>
        )}

        <ConfirmDialog
          open={Boolean(confirmDeleteTrip)}
          onClose={() => setConfirmDeleteTrip(null)}
          title="Delete this trip?"
          message={`Deleting "${confirmDeleteTrip?.name}" will also remove all its linked trip expenses and settlements.`}
          confirmLabel="Delete Trip"
          onConfirm={() => {
            deleteTrip(confirmDeleteTrip.id);
            onSelectTrip(null);
          }}
        />
        <ConfirmDialog
          open={Boolean(confirmDeleteExp)}
          onClose={() => setConfirmDeleteExp(null)}
          title="Remove expense?"
          message={`Remove "${confirmDeleteExp?.title}" from this trip?`}
          confirmLabel="Remove"
          onConfirm={() => deleteExpense(confirmDeleteExp.id)}
        />
      </div>
    );
  }

  // --- TRIPS GALLERY VIEW ---
  const filteredTrips = trips.filter(
    (t) => statusFilter === 'all' || getTripDisplayStatus(t) === statusFilter
  );

  return (
    <div className="space-y-6 animate-fade">
      <PageIntro
        eyebrow="Travel ledger"
        title="Plan journeys with clarity"
        description="Track trip budgets, shared expenses, and settlements in one place."
        actions={
          <Button variant="terra" size="sm" onClick={onOpenAddTrip}>
            <Plus className="w-4 h-4" />
            New Trip
          </Button>
        }
      />

      {tripsLoading && (
        <div className="rounded-xl border border-line bg-white px-4 py-3 text-xs font-semibold text-ink-muted">
          Loading trips...
        </div>
      )}
      {tripsError && (
        <div className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 flex items-center justify-between gap-3 text-xs font-medium text-[#A22D2D]">
          <span>{tripsError}</span>
          <button type="button" onClick={refreshTrips} className="font-bold underline">
            Retry
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'all', label: `All (${trips.length})` },
            { id: 'ongoing', label: 'Ongoing' },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'completed', label: 'Completed' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setStatusFilter(f.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                statusFilter === f.id
                  ? 'bg-ink text-white'
                  : 'bg-white border border-line text-ink-muted hover:text-ink'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

      </div>

      {filteredTrips.length === 0 ? (
        <EmptyState
          icon={Plane}
          title={trips.length === 0 ? 'Plan your first trip' : 'No trips in this status'}
          description="Create a solo getaway or group adventure with shared expense splitting and live budgets."
          action={
            <Button variant="terra" onClick={onOpenAddTrip}>
              <Plus className="w-4 h-4" />
              Create Trip
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredTrips.map((trip) => {
            const tExps = allExpenses.filter((e) => e.scope === 'trip' && e.tripId === trip.id);
            const tStl = allSettlements.filter((s) => s.tripId === trip.id);
            const bal = calculateTripBalances(trip, tExps, tStl);
            const accent = TRIP_ACCENTS.find((a) => a.id === trip.accent) || TRIP_ACCENTS[0];
            const status =
              TRIP_STATUS_MAP[getTripDisplayStatus(trip)] || TRIP_STATUS_MAP.ongoing;
            const self = trip.members?.find((m) => m.isSelf);
            const selfNet = self ? bal.net[self.id] || 0 : 0;

            return (
              <div
                key={trip.id}
                onClick={() => {
                  setDetailTab('expenses');
                  onSelectTrip(trip.id);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelectTrip(trip.id);
                }}
                className="group bg-white border border-line rounded-2xl overflow-hidden hover:border-line-strong hover:shadow-[0_14px_36px_rgba(20,24,31,0.08)] hover:-translate-y-1 transition-all flex flex-col"
              >
                {trip.coverImage ? (
                  <div className="h-32 overflow-hidden">
                    <img
                      src={trip.coverImage}
                      alt={`${trip.name} cover`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="h-2" style={{ backgroundColor: accent.color }} />
                )}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-extrabold text-ink group-hover:text-terra transition-colors">
                        {trip.name}
                      </h3>
                      <Badge bg={status.badgeBg} color={status.badgeText}>
                        {status.label}
                      </Badge>
                    </div>
                    <div className="space-y-1 mt-2 text-xs text-ink-muted">
                      {trip.destination && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" style={{ color: accent.color }} />
                          {trip.destination}
                        </div>
                      )}
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDateRange(trip.startDate, trip.endDate)}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        {trip.members?.length || 1} traveler
                        {(trip.members?.length || 1) === 1 ? '' : 's'} · {tExps.length} expense
                        {tExps.length === 1 ? '' : 's'}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-3 border-t border-line">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-semibold text-ink-muted">Spent</span>
                      <span className="font-mono font-bold text-ink">
                        {formatMoney(bal.totalSpent, currency)}
                        {trip.budget > 0 && (
                          <span className="text-ink-soft font-normal">
                            {' '}
                            / {formatMoney(trip.budget, currency)}
                          </span>
                        )}
                      </span>
                    </div>
                    {trip.budget > 0 && (
                      <ProgressBar
                        value={bal.totalSpent}
                        max={trip.budget}
                        color={accent.color}
                        height="h-1.5"
                        autoAlert
                      />
                    )}

                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <span
                        className={`font-semibold ${
                          selfNet > 0.5
                            ? 'text-pine'
                            : selfNet < -0.5
                              ? 'text-danger'
                              : 'text-ink-soft'
                        }`}
                      >
                        {selfNet > 0.5
                          ? `You get ${formatMoney(selfNet, currency)}`
                          : selfNet < -0.5
                            ? `You owe ${formatMoney(Math.abs(selfNet), currency)}`
                            : 'All even'}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-ink group-hover:translate-x-0.5 transition-transform">
                        Open
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
