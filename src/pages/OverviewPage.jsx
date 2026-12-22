import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Plane,
  Wallet,
  Target,
  ArrowRight,
  Plus,
  Sparkles,
  Calendar,
  MapPin,
  Users,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../context/AppContext';
import {
  CATEGORY_MAP,
  TRIP_ACCENTS,
  TRIP_STATUS_MAP,
} from '../utils/constants';
import {
  currentMonthKey,
  formatDate,
  formatDateRange,
  formatMoney,
  getMonthKey,
} from '../utils/format';
import { calculateTripBalances } from '../utils/settlements';
import { Badge, Button, Card, EmptyState, ProgressBar } from '../components/ui/Primitives';

export default function OverviewPage({
  onNavigate,
  onOpenAddEntry,
  onOpenAddTrip,
  onOpenTripDetail,
  onEditEntry,
}) {
  const { activeAccount, userData, currency, loadSampleDataIntoAccount } = useApp();
  const [recentFilter, setRecentFilter] = useState('all');

  const trips = userData.trips || [];
  const expenses = userData.expenses || [];
  const settlements = userData.settlements || [];
  const monthlyBudget = Number(userData.budgets?.monthlyOverall) || 0;
  const thisMonth = currentMonthKey();

  const stats = useMemo(() => {
    let monthIncome = 0;
    let monthPersonalGeneral = 0;
    let monthTrip = 0;
    let totalTripAll = 0;

    expenses.forEach((e) => {
      const m = getMonthKey(e.date);
      const amt = Number(e.amount) || 0;
      if (e.scope === 'trip') totalTripAll += amt;

      if (m === thisMonth) {
        if (e.scope === 'income') monthIncome += amt;
        else if (e.scope === 'personal' || e.scope === 'general') monthPersonalGeneral += amt;
        else if (e.scope === 'trip') monthTrip += amt;
      }
    });

    const netCashflow = monthIncome - monthPersonalGeneral - monthTrip;
    const budgetRemaining = monthlyBudget - monthPersonalGeneral;

    return {
      monthIncome,
      monthPersonalGeneral,
      monthTrip,
      totalTripAll,
      netCashflow,
      budgetRemaining,
    };
  }, [expenses, thisMonth, monthlyBudget]);

  // 4-month cashflow trend
  const trendData = useMemo(() => {
    const months = [];
    const now = new Date();
    for (let i = 3; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      months.push({ key, label, Income: 0, Daily: 0, Trips: 0 });
    }
    const map = Object.fromEntries(months.map((m) => [m.key, m]));
    expenses.forEach((e) => {
      const bucket = map[getMonthKey(e.date)];
      if (!bucket) return;
      const amt = Number(e.amount) || 0;
      if (e.scope === 'income') bucket.Income += amt;
      else if (e.scope === 'trip') bucket.Trips += amt;
      else bucket.Daily += amt;
    });
    return months;
  }, [expenses]);

  const featuredTrip = useMemo(
    () =>
      trips.find((t) => t.status === 'active') ||
      trips.find((t) => t.status === 'planning') ||
      trips[0] ||
      null,
    [trips]
  );

  const featuredTripStats = useMemo(() => {
    if (!featuredTrip) return null;
    const tExps = expenses.filter((e) => e.scope === 'trip' && e.tripId === featuredTrip.id);
    const tStl = settlements.filter((s) => s.tripId === featuredTrip.id);
    return calculateTripBalances(featuredTrip, tExps, tStl);
  }, [featuredTrip, expenses, settlements]);

  const tripNameMap = useMemo(
    () => Object.fromEntries(trips.map((t) => [t.id, t.name])),
    [trips]
  );

  const recentEntries = useMemo(() => {
    return [...expenses]
      .filter((e) => {
        if (recentFilter === 'all') return true;
        if (recentFilter === 'daily') return e.scope === 'personal' || e.scope === 'general';
        return e.scope === recentFilter;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .slice(0, 7);
  }, [expenses, recentFilter]);

  const isBrandNew = trips.length === 0 && expenses.length === 0;

  if (isBrandNew) {
    return (
      <div className="space-y-6 animate-fade">
        <Card className="bg-ink text-white border-ink p-8 relative overflow-hidden">
          <div
            className="pointer-events-none absolute -right-20 -top-20 w-72 h-72 rounded-full opacity-25 blur-3xl"
            style={{ background: 'radial-gradient(circle, #0F6E56, transparent 70%)' }}
          />
          <div className="relative z-10 max-w-xl">
            <Badge bg="rgba(92,201,167,0.18)" color="#6FE0BD">
              Saved ID · {activeAccount?.travelerCode}
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-3 tracking-tight">
              Welcome, {activeAccount?.name?.split(' ')[0]}!
            </h2>
            <p className="text-sm text-white/70 mt-2 leading-relaxed">
              Your Traveler ID is created and saved privately on this device. Start by planning a
              trip, recording your first personal or general expense, or loading realistic sample
              data to explore the full workspace.
            </p>
            <div className="flex flex-wrap gap-2.5 mt-6">
              <Button variant="terra" onClick={onOpenAddTrip}>
                <Plane className="w-4 h-4" />
                Create First Trip
              </Button>
              <Button onClick={() => onOpenAddEntry('personal')}>
                <Plus className="w-4 h-4" />
                Add Expense
              </Button>
              <Button
                variant="secondary"
                className="bg-white/10 text-white border-white/15 hover:bg-white/20"
                onClick={loadSampleDataIntoAccount}
              >
                <Sparkles className="w-4 h-4" />
                Load Sample Data
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const featuredAccent =
    TRIP_ACCENTS.find((a) => a.id === featuredTrip?.accent) || TRIP_ACCENTS[0];
  const featuredStatus = featuredTrip ? TRIP_STATUS_MAP[featuredTrip.status] : null;
  const selfMember = featuredTrip?.members?.find((m) => m.isSelf);
  const selfNet = selfMember && featuredTripStats ? featuredTripStats.net[selfMember.id] || 0 : 0;

  return (
    <div className="space-y-6 animate-fade">
      {/* Greeting Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink">
              Good to see you, {activeAccount?.name?.split(' ')[0]}
            </h2>
            <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-pine-soft text-pine">
              {activeAccount?.travelerCode}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
            Snapshot for {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} across your trips &amp; everyday ledger.
          </p>
        </div>

        <div className="hidden lg:flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onOpenAddTrip}>
            <Plane className="w-3.5 h-3.5 text-terra" />
            New Trip
          </Button>
          <Button size="sm" onClick={() => onOpenAddEntry()}>
            <Plus className="w-3.5 h-3.5" />
            Add Entry
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink-muted">Monthly Net Flow</span>
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                stats.netCashflow >= 0 ? 'bg-pine-soft text-pine' : 'bg-danger-soft text-danger'
              }`}
            >
              {stats.netCashflow >= 0 ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
            </div>
          </div>
          <div
            className={`text-2xl font-extrabold tabular-nums mt-3 ${
              stats.netCashflow >= 0 ? 'text-pine' : 'text-danger'
            }`}
          >
            {formatMoney(stats.netCashflow, currency, { showSign: true })}
          </div>
          <div className="text-[11px] text-ink-soft mt-1 tabular-nums">
            Income: {formatMoney(stats.monthIncome, currency)}
          </div>
        </Card>

        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink-muted">Personal &amp; General</span>
            <div className="w-8 h-8 rounded-xl bg-cobalt-soft text-cobalt flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold tabular-nums text-ink mt-3">
            {formatMoney(stats.monthPersonalGeneral, currency)}
          </div>
          <div className="text-[11px] text-ink-soft mt-1">
            Spent this month outside trips
          </div>
        </Card>

        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink-muted">Trip Spending</span>
            <div className="w-8 h-8 rounded-xl bg-terra-soft text-terra flex items-center justify-center">
              <Plane className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold tabular-nums text-ink mt-3">
            {formatMoney(stats.monthTrip, currency)}
          </div>
          <div className="text-[11px] text-ink-soft mt-1 tabular-nums">
            All trips combined: {formatMoney(stats.totalTripAll, currency)}
          </div>
        </Card>

        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink-muted">Monthly Budget Left</span>
            <div className="w-8 h-8 rounded-xl bg-amber-soft text-amber flex items-center justify-center">
              <Target className="w-4 h-4" />
            </div>
          </div>
          <div
            className={`text-2xl font-extrabold tabular-nums mt-3 ${
              stats.budgetRemaining >= 0 ? 'text-ink' : 'text-danger'
            }`}
          >
            {formatMoney(stats.budgetRemaining, currency)}
          </div>
          <div className="mt-2">
            <ProgressBar
              value={stats.monthPersonalGeneral}
              max={monthlyBudget || 1}
              color="#0F6E56"
              height="h-1.5"
              autoAlert
            />
          </div>
        </Card>
      </div>

      {/* Middle Row: Featured Trip + Trend Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Cashflow Trend Chart */}
        <Card className="lg:col-span-7 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-ink">4-Month Cashflow</h3>
              <p className="text-xs text-ink-soft">
                Income vs everyday bills vs trip spending
              </p>
            </div>
            <button
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-pine hover:underline"
            >
              Full analytics
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE7DF" vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#5C6470', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#8A919C', fontSize: 11 }}
                  tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)}
                />
                <Tooltip
                  cursor={{ fill: '#F7F6F2' }}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E6E4DC',
                    boxShadow: '0 6px 20px rgba(20,24,31,0.08)',
                    fontSize: '12px',
                  }}
                  formatter={(value) => formatMoney(value, currency)}
                />
                <Bar dataKey="Income" fill="#0F6E56" radius={[6, 6, 0, 0]} maxBarSize={24} />
                <Bar dataKey="Daily" fill="#2558B0" radius={[6, 6, 0, 0]} maxBarSize={24} />
                <Bar dataKey="Trips" fill="#C85A32" radius={[6, 6, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-5 mt-3 pt-3 border-t border-line text-[11px] font-semibold text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-pine" /> Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-cobalt" /> Personal &amp; General
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-terra" /> Trips
            </span>
          </div>
        </Card>

        {/* Featured Trip Card */}
        <Card className="lg:col-span-5 flex flex-col justify-between">
          {featuredTrip ? (
            <>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink-soft">
                    Featured Trip
                  </span>
                  {featuredStatus && (
                    <Badge bg={featuredStatus.badgeBg} color={featuredStatus.badgeText}>
                      {featuredStatus.label}
                    </Badge>
                  )}
                </div>

                <div
                  className="p-4 rounded-2xl border"
                  style={{
                    backgroundColor: featuredAccent.soft,
                    borderColor: `${featuredAccent.color}30`,
                  }}
                >
                  <h3 className="text-lg font-extrabold text-ink">{featuredTrip.name}</h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-ink-muted">
                    {featuredTrip.destination && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" style={{ color: featuredAccent.color }} />
                        {featuredTrip.destination}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDateRange(featuredTrip.startDate, featuredTrip.endDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {featuredTrip.members?.length || 1} travelers
                    </span>
                  </div>

                  <div className="mt-4 pt-3 border-t border-black/5">
                    <div className="flex items-baseline justify-between mb-1.5">
                      <span className="text-xs font-semibold text-ink-muted">Spent vs Budget</span>
                      <span className="text-xs font-mono font-bold text-ink">
                        {formatMoney(featuredTripStats?.totalSpent || 0, currency)} /{' '}
                        {formatMoney(featuredTrip.budget || 0, currency)}
                      </span>
                    </div>
                    <ProgressBar
                      value={featuredTripStats?.totalSpent || 0}
                      max={featuredTrip.budget || 1}
                      color={featuredAccent.color}
                      autoAlert
                    />
                  </div>
                </div>

                {/* Your Split Balance inside Trip */}
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-canvas border border-line">
                    <div className="text-[11px] text-ink-muted font-medium">Total Paid by You</div>
                    <div className="text-sm font-bold font-mono text-ink mt-0.5">
                      {formatMoney(
                        selfMember ? featuredTripStats?.paid[selfMember.id] || 0 : 0,
                        currency
                      )}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-canvas border border-line">
                    <div className="text-[11px] text-ink-muted font-medium">Your Split Balance</div>
                    <div
                      className={`text-sm font-bold font-mono mt-0.5 ${
                        selfNet > 0.5
                          ? 'text-pine'
                          : selfNet < -0.5
                            ? 'text-danger'
                            : 'text-ink-muted'
                      }`}
                    >
                      {selfNet > 0.5
                        ? `Gets ${formatMoney(selfNet, currency)}`
                        : selfNet < -0.5
                          ? `Owes ${formatMoney(Math.abs(selfNet), currency)}`
                          : 'Settled'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-4">
                <Button
                  variant="terra"
                  size="sm"
                  className="flex-1"
                  onClick={() => onOpenTripDetail(featuredTrip.id)}
                >
                  Open Trip Ledger
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onOpenAddEntry('trip', featuredTrip.id)}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Expense
                </Button>
              </div>
            </>
          ) : (
            <EmptyState
              icon={Plane}
              title="No trips yet"
              description="Plan a group or solo trip to track budgets and splits."
              action={
                <Button variant="terra" size="sm" onClick={onOpenAddTrip}>
                  <Plus className="w-3.5 h-3.5" />
                  Create Trip
                </Button>
              }
            />
          )}
        </Card>
      </div>

      {/* Recent Activity */}
      <Card padding="p-0" className="overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-ink">Recent Activity</h3>
            <p className="text-xs text-ink-soft">Latest entries across all ledgers</p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'all', label: 'All' },
              { id: 'trip', label: 'Trips' },
              { id: 'daily', label: 'Personal & General' },
              { id: 'income', label: 'Income' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setRecentFilter(f.id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                  recentFilter === f.id
                    ? 'bg-ink text-white'
                    : 'bg-surface-alt text-ink-muted hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {recentEntries.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-soft">
            No entries match this filter yet.
          </div>
        ) : (
          <div className="divide-y divide-line">
            {recentEntries.map((entry) => {
              const cat = CATEGORY_MAP[entry.category];
              const isIncome = entry.scope === 'income';
              return (
                <button
                  key={entry.id}
                  onClick={() => onEditEntry(entry)}
                  className="w-full px-5 py-3.5 flex items-center gap-3.5 hover:bg-canvas/70 transition-colors text-left"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat?.color || '#5C6470' }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-ink truncate">
                        {entry.title}
                      </span>
                      <Badge
                        bg={
                          entry.scope === 'trip'
                            ? '#FCEEE8'
                            : entry.scope === 'income'
                              ? '#E6F4EF'
                              : entry.scope === 'general'
                                ? '#F1EFE9'
                                : '#EBF1FB'
                        }
                        color={
                          entry.scope === 'trip'
                            ? '#C85A32'
                            : entry.scope === 'income'
                              ? '#0F6E56'
                              : entry.scope === 'general'
                                ? '#2C3A47'
                                : '#2558B0'
                        }
                      >
                        {entry.scope === 'trip'
                          ? tripNameMap[entry.tripId] || 'Trip'
                          : entry.scope.charAt(0).toUpperCase() + entry.scope.slice(1)}
                      </Badge>
                    </div>
                    <div className="text-xs text-ink-soft mt-0.5">
                      {cat?.label || entry.category} · {formatDate(entry.date, 'full')}
                    </div>
                  </div>
                  <div
                    className={`text-sm font-bold font-mono tabular-nums shrink-0 ${
                      isIncome ? 'text-pine' : 'text-ink'
                    }`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatMoney(entry.amount, currency)}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="px-5 py-3 border-t border-line bg-canvas/50 flex items-center justify-between text-xs">
          <button
            onClick={() => onNavigate('expenses')}
            className="font-semibold text-pine hover:underline"
          >
            View all personal &amp; general
          </button>
          <button
            onClick={() => onNavigate('trips')}
            className="font-semibold text-terra hover:underline"
          >
            Manage all trips
          </button>
        </div>
      </Card>
    </div>
  );
}
