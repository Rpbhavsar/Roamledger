import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  AlertTriangle,
  CalendarDays,
  Landmark,
  Plus,
  ReceiptText,
  Target,
  TrendingDown,
  TrendingUp,
  WalletCards,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { CATEGORY_MAP } from '../utils/constants';
import { formatMoney } from '../utils/format';
import { generateFinancialInsights } from '../utils/insights';
import { dashboardApi } from '../utils/api';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  MetricCard,
  PageIntro,
  SectionHeader,
} from '../components/ui/Primitives';

const RANGE_OPTIONS = [
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'last-month', label: 'Last Month' },
  { id: 'year', label: 'This Year' },
  { id: 'custom', label: 'Custom Range' },
];

function getRangeDates(range, customStart, customEnd) {
  const now = new Date();
  const start = new Date(now);
  const end = new Date(now);
  if (range === 'week') start.setDate(now.getDate() - now.getDay());
  if (range === 'month') start.setDate(1);
  if (range === 'last-month') {
    start.setMonth(now.getMonth() - 1, 1);
    end.setMonth(now.getMonth(), 0);
  }
  if (range === 'year') start.setMonth(0, 1);
  if (range === 'custom') {
    return {
      start: customStart ? new Date(`${customStart}T00:00:00`) : start,
      end: customEnd ? new Date(`${customEnd}T23:59:59`) : end,
    };
  }
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function toDate(value) {
  return new Date(`${value}T00:00:00`);
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const CATEGORY_NAME_MAP = {
  Food: 'dining',
  Travel: 'travel',
  Shopping: 'shopping',
  Entertainment: 'entertainment',
  Bills: 'bills',
  Health: 'health',
  Education: 'education',
  Salary: 'salary',
  Freelance: 'freelance',
  Other: 'personal_other',
};

function getWeekStartKey(value) {
  const date = toDate(value);
  date.setDate(date.getDate() - date.getDay());
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function DashboardPage({ onOpenAddEntry, onNavigate, onOpenTripDetail }) {
  const {
    activeAccount,
    userData,
    currency,
    dashboardRefreshKey,
  } = useApp();
  const [range, setRange] = useState('month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [trendGranularity, setTrendGranularity] = useState('daily');
  const [dashboardSummary, setDashboardSummary] = useState({
    totalIncome: 0,
    totalExpenses: 0,
    netBalance: 0,
    currentMonthIncome: 0,
    currentMonthExpenses: 0,
    totalTransactionCount: 0,
  });
  const [monthlyData, setMonthlyData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');
  const [dashboardRequest, setDashboardRequest] = useState(0);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setDashboardLoading(true);
      setDashboardError('');
      const { start, end } = getRangeDates(range, customStart, customEnd);
      const filters = {
        dateFrom: toDateKey(start),
        dateTo: toDateKey(end),
      };
      try {
        const [summaryResult, categoryResult, monthlyResult, recentResult] =
          await Promise.all([
            dashboardApi.summary(filters),
            dashboardApi.categories(filters),
            dashboardApi.monthly(12),
            dashboardApi.recentTransactions(6),
          ]);
        if (!active) return;
        setDashboardSummary(summaryResult.summary);
        setCategoryData(categoryResult.categories || []);
        setMonthlyData(monthlyResult.months || []);
        setRecentTransactions(recentResult.transactions || []);
      } catch (error) {
        if (active) {
          setDashboardError(error.message || 'Unable to load dashboard data.');
        }
      } finally {
        if (active) setDashboardLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, [range, customStart, customEnd, dashboardRefreshKey, dashboardRequest]);

  const filtered = useMemo(() => {
    const { start, end } = getRangeDates(range, customStart, customEnd);
    return (userData.expenses || []).filter((expense) => {
      const date = toDate(expense.date);
      return date >= start && date <= end;
    });
  }, [userData.expenses, range, customStart, customEnd]);

  const metrics = useMemo(() => {
    const chartCategories = categoryData
      .map((item) => {
        const id = CATEGORY_NAME_MAP[item.categoryName] || 'personal_other';
        return {
          id,
          name: CATEGORY_MAP[id]?.label || item.categoryName,
          value: Number(item.total) || 0,
          color: CATEGORY_MAP[id]?.color || '#5C6470',
        };
      })
      .sort((a, b) => b.value - a.value);
    return {
      income: dashboardSummary.totalIncome,
      expenses: dashboardSummary.totalExpenses,
      balance: dashboardSummary.netBalance,
      savings: dashboardSummary.netBalance,
      highestCategory: chartCategories[0] || null,
      categoryData: chartCategories,
    };
  }, [categoryData, dashboardSummary]);

  const trendData = useMemo(() => {
    if (trendGranularity === 'monthly') {
      return monthlyData.map((item) => ({
        date: item.month,
        income: item.income,
        expense: item.expense,
        label: new Date(`${item.month}-01T00:00:00`).toLocaleDateString('en-US', {
          month: 'short',
          year: '2-digit',
        }),
      }));
    }

    const map = {};
    filtered.forEach((entry) => {
      const key =
        trendGranularity === 'weekly'
          ? getWeekStartKey(entry.date)
          : entry.date || '';
      if (!map[key]) map[key] = { date: key, income: 0, expense: 0 };
      if (entry.scope === 'income') map[key].income += Number(entry.amount) || 0;
      else map[key].expense += Number(entry.amount) || 0;
    });

    return Object.values(map)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((item) => ({
        ...item,
        label: new Date(`${item.date}T00:00:00`).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        }),
      }));
  }, [filtered, monthlyData, trendGranularity]);

  const insights = useMemo(
    () => generateFinancialInsights(userData.expenses || [], userData.budgets || {}, currency),
    [userData.expenses, userData.budgets, currency]
  );

  const monthlyBudget = Number(userData.budgets?.monthlyOverall) || 0;
  const monthSpent = dashboardSummary.currentMonthExpenses;
  const budgetPct = monthlyBudget > 0 ? Math.round((monthSpent / monthlyBudget) * 100) : 0;
  const budgetAlertVisible =
    userData.preferences?.budgetAlerts !== false && budgetPct >= 80;
  const recent = recentTransactions;
  const recentTrips = [...(userData.trips || [])]
    .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))
    .slice(0, 4);

  const kpis = [
    {
      label: 'Total Balance',
      value: metrics.balance,
      icon: WalletCards,
      tone: 'emerald',
      detail: 'For the selected range',
    },
    {
      label: 'Total Income',
      value: metrics.income,
      icon: ArrowUpRight,
      tone: 'blue',
      detail: 'Recorded income',
    },
    {
      label: 'Total Expenses',
      value: metrics.expenses,
      icon: ArrowDownRight,
      tone: 'terra',
      detail: 'All spending types',
    },
    {
      label: 'Monthly Savings',
      value: metrics.savings,
      icon: TrendingUp,
      tone: 'plum',
      detail: 'Income minus expenses',
    },
  ];

  return (
    <div className="space-y-6 animate-fade">
      <PageIntro
        eyebrow="Financial overview"
        title="Every journey has a story."
        description={`Welcome back, ${activeAccount?.name?.split(' ')[0]}. Here is the shape of your money right now.`}
        actions={
          <>
            <select
              value={range}
              onChange={(event) => setRange(event.target.value)}
              className="rounded-xl border border-line bg-white px-3 py-2.5 text-xs font-semibold"
            >
              {RANGE_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
            {range === 'custom' && (
              <>
                <input
                  type="date"
                  value={customStart}
                  onChange={(event) => setCustomStart(event.target.value)}
                  className="rounded-xl border border-line bg-white px-3 py-2.5 text-xs"
                />

                {dashboardLoading && (
                  <div className="rounded-xl border border-line bg-white px-4 py-3 text-xs font-semibold text-ink-muted">
                    Loading dashboard...
                  </div>
                )}
                {dashboardError && (
                  <div className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 flex items-center justify-between gap-3 text-xs font-medium text-[#A22D2D]">
                    <span>{dashboardError}</span>
                    <button
                      type="button"
                      onClick={() => setDashboardRequest((value) => value + 1)}
                      className="font-bold underline"
                    >
                      Retry
                    </button>
                  </div>
                )}
                <input
                  type="date"
                  value={customEnd}
                  onChange={(event) => setCustomEnd(event.target.value)}
                  className="rounded-xl border border-line bg-white px-3 py-2.5 text-xs"
                />
              </>
            )}
            <Button onClick={() => onOpenAddEntry('personal')}>
              <Plus className="w-4 h-4" />
              Quick Add
            </Button>
          </>
        }
      />

      {budgetAlertVisible && (
        <div
          className={`flex items-start gap-3 rounded-2xl border px-4 py-3 ${
            budgetPct > 100
              ? 'bg-danger-soft border-danger/25 text-[#8E2626]'
              : 'bg-amber-soft border-amber/25 text-[#8A5410]'
          }`}
        >
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <div>
            <div className="text-sm font-bold">
              {budgetPct > 100 ? 'Monthly budget exceeded' : 'Monthly budget warning'}
            </div>
            <div className="text-xs mt-0.5">
              {budgetPct > 100
                ? `You are ${budgetPct - 100}% over your monthly limit.`
                : `You have used ${budgetPct}% of your monthly limit.`}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <MetricCard
              key={item.label}
              label={item.label}
              value={formatMoney(item.value, currency, { showSign: item.value > 0 })}
              detail={item.detail}
              icon={Icon}
              tone={item.tone}
              className={
                item.label === 'Total Balance'
                  ? 'sm:col-span-2 xl:col-span-2'
                  : ''
              }
            />
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card className="xl:col-span-8">
          <SectionHeader
            title="Income vs Expense"
            description="Daily performance for the selected range"
            className="mb-5"
            action={
              <div className="flex items-center gap-2">
              <select
                value={trendGranularity}
                onChange={(event) => setTrendGranularity(event.target.value)}
                className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-semibold"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
              <Badge bg="#E6F4EF" color="#0F6E56">
                <CalendarDays className="w-3 h-3" />
                {RANGE_OPTIONS.find((option) => option.id === range)?.label}
              </Badge>
              </div>
            }
          />

          {trendData.length ? (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0F6E56" stopOpacity={0.24} />
                      <stop offset="95%" stopColor="#0F6E56" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAE7DF" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(value) => `${Math.round(value / 1000)}k`} />
                  <Tooltip formatter={(value) => formatMoney(value, currency)} />
                  <Area type="monotone" dataKey="income" stroke="#0F6E56" fill="url(#incomeFill)" />
                  <Area type="monotone" dataKey="expense" stroke="#C85A32" fill="transparent" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState icon={TrendingDown} title="No chart data" description="Add entries in this date range." />
          )}
        </Card>

        <Card className="xl:col-span-4">
          <SectionHeader
            title="Spending by Category"
            description="Highest categories in this range"
            className="mb-4"
          />
          {metrics.categoryData.length ? (
            <>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={metrics.categoryData} dataKey="value" innerRadius={52} outerRadius={82}>
                      {metrics.categoryData.map((item) => (
                        <Cell key={item.id} fill={item.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatMoney(value, currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {metrics.categoryData.slice(0, 4).map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.name}
                    </span>
                    <span className="font-mono">{formatMoney(item.value, currency)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState icon={ReceiptText} title="No spending yet" description="Category data will appear here." />
          )}
        </Card>
      </div>

      <Card padding="p-6">
        <SectionHeader
          title="AI Financial Insights"
          description="Rule-based analysis of your recorded data"
          className="mb-5"
          action={
            <div className="w-10 h-10 rounded-xl bg-pine-soft text-pine flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
          }
        />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {insights.map((insight) => (
            <div
              key={`${insight.title}-${insight.description}`}
              className={`p-4 rounded-xl border ${
                insight.tone === 'danger'
                  ? 'bg-danger-soft border-danger/20'
                  : insight.tone === 'warning'
                    ? 'bg-amber-soft border-amber/20'
                    : insight.tone === 'success'
                      ? 'bg-pine-soft border-pine/20'
                      : 'bg-canvas border-line'
              }`}
            >
              <div className="text-sm font-bold text-ink">{insight.title}</div>
              <div className="text-xs text-ink-muted mt-1.5 leading-relaxed">
                {insight.description}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pine-soft text-pine flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-ink-soft">Budget Utilization</div>
              <div className="text-xl font-extrabold font-mono">{budgetPct}%</div>
            </div>
          </div>
          <div className="mt-4 h-2.5 rounded-full bg-surface-alt overflow-hidden">
            <div
              className={`h-full rounded-full ${budgetPct > 100 ? 'bg-danger' : budgetPct >= 80 ? 'bg-amber' : 'bg-pine'}`}
              style={{ width: `${Math.min(100, budgetPct)}%` }}
            />
          </div>
          <p className="text-xs text-ink-muted mt-3">
            {formatMoney(monthSpent, currency)} of {formatMoney(monthlyBudget, currency)}
          </p>
        </Card>

        <Card>
          <div className="text-xs text-ink-soft">Highest Spending Category</div>
          <div className="text-xl font-extrabold mt-2">
            {metrics.highestCategory?.name || 'No spending'}
          </div>
          <div className="text-sm font-mono text-terra mt-1">
            {metrics.highestCategory ? formatMoney(metrics.highestCategory.value, currency) : '—'}
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cobalt-soft text-cobalt flex items-center justify-center">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-ink-soft">Available Balance</div>
              <div className="text-xl font-extrabold font-mono">{formatMoney(metrics.balance, currency)}</div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card padding="p-0">
          <div className="p-5 border-b border-line flex items-center justify-between">
            <h3 className="text-base font-extrabold">Recent Transactions</h3>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('expenses')}>
              View all
            </Button>
          </div>
          {recent.length ? (
            <div className="divide-y divide-line">
              {recent.map((entry) => (
                <div key={entry.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold">{entry.title}</div>
                    <div className="text-[11px] text-ink-soft">{entry.date} · {CATEGORY_MAP[entry.category]?.label || entry.category}</div>
                  </div>
                  <div className={`font-mono text-sm font-bold ${entry.scope === 'income' ? 'text-pine' : 'text-danger'}`}>
                    {entry.scope === 'income' ? '+' : '-'}{formatMoney(entry.amount, currency)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={ReceiptText} title="No transactions" description="Your recent entries will appear here." />
          )}
        </Card>

        <Card padding="p-0">
          <div className="p-5 border-b border-line flex items-center justify-between">
            <h3 className="text-base font-extrabold">Recent Trips</h3>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('trips')}>
              View all
            </Button>
          </div>
          {recentTrips.length ? (
            <div className="divide-y divide-line">
              {recentTrips.map((trip) => (
                <button
                  key={trip.id}
                  onClick={() => onOpenTripDetail(trip.id)}
                  className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-canvas"
                >
                  <div>
                    <div className="text-sm font-bold">{trip.name}</div>
                    <div className="text-[11px] text-ink-soft">{trip.destination || 'Destination TBD'} · {trip.startDate}</div>
                  </div>
                  <Badge bg="#E6F4EF" color="#0F6E56">{trip.status || 'active'}</Badge>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState icon={CalendarDays} title="No trips" description="Create a trip to see it here." />
          )}
        </Card>
      </div>
    </div>
  );
}
