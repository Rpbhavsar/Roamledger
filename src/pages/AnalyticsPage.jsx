import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { CalendarRange, CreditCard, PieChart as PieIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORY_MAP, PAYMENT_MAP } from '../utils/constants';
import { formatMoney, getMonthKey } from '../utils/format';
import {
  Card,
  EmptyState,
  MetricCard,
  PageIntro,
  SectionHeader,
} from '../components/ui/Primitives';

const RANGE_OPTIONS = [
  { id: 'all', label: 'All Time' },
  { id: 'month', label: 'This Month' },
  { id: 'last-month', label: 'Last Month' },
  { id: 'year', label: 'This Year' },
];

export default function AnalyticsPage() {
  const { userData, currency } = useApp();
  const allExpenses = userData.expenses || [];
  const trips = userData.trips || [];
  const [range, setRange] = useState('all');

  const expenses = useMemo(() => {
    if (range === 'all') return allExpenses;
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previousMonth = `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, '0')}`;
    const currentYear = String(now.getFullYear());
    return allExpenses.filter((entry) => {
      const month = getMonthKey(entry.date);
      if (range === 'month') return month === currentMonth;
      if (range === 'last-month') return month === previousMonth;
      if (range === 'year') return entry.date?.slice(0, 4) === currentYear;
      return true;
    });
  }, [allExpenses, range]);

  const summary = useMemo(() => {
    let income = 0;
    let personal = 0;
    let general = 0;
    let trip = 0;
    const catTotals = {};
    const activeDays = new Set();

    expenses.forEach((e) => {
      const amt = Number(e.amount) || 0;
      if (e.scope === 'income') {
        income += amt;
        return;
      }
      if (e.date) activeDays.add(e.date);
      if (e.scope === 'personal') personal += amt;
      else if (e.scope === 'general') general += amt;
      else if (e.scope === 'trip') trip += amt;
      catTotals[e.category] = (catTotals[e.category] || 0) + amt;
    });

    const totalOut = personal + general + trip;
    const savingsRate = income > 0 ? Math.round(((income - totalOut) / income) * 100) : 0;
    const averageDaily = activeDays.size > 0 ? totalOut / activeDays.size : 0;

    const topCategories = Object.entries(catTotals)
      .map(([id, value]) => ({
        id,
        name: CATEGORY_MAP[id]?.label || id,
        value,
        color: CATEGORY_MAP[id]?.color || '#5C6470',
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);

    const topCategory = topCategories[0] || null;

    return {
      income,
      personal,
      general,
      trip,
      totalOut,
      savingsRate,
      averageDaily,
      topCategories,
      topCategory,
    };
  }, [expenses]);

  const scopePie = useMemo(() => {
    return [
      { name: 'Personal', value: summary.personal, color: '#2558B0' },
      { name: 'General & Bills', value: summary.general, color: '#2C3A47' },
      { name: 'Trips', value: summary.trip, color: '#C85A32' },
    ].filter((s) => s.value > 0);
  }, [summary]);

  const monthlyTrend = useMemo(() => {
    const map = {};
    expenses.forEach((e) => {
      const m = getMonthKey(e.date);
      if (!m) return;
      if (!map[m]) map[m] = { key: m, Income: 0, Personal: 0, General: 0, Trips: 0 };
      const amt = Number(e.amount) || 0;
      if (e.scope === 'income') map[m].Income += amt;
      else if (e.scope === 'personal') map[m].Personal += amt;
      else if (e.scope === 'general') map[m].General += amt;
      else if (e.scope === 'trip') map[m].Trips += amt;
    });
    return Object.values(map)
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-6)
      .map((item) => {
        const [y, m] = item.key.split('-').map(Number);
        const label = new Date(y, m - 1, 1).toLocaleDateString('en-US', {
          month: 'short',
          year: '2-digit',
        });
        return { ...item, label };
      });
  }, [expenses]);

  const tripComparison = useMemo(() => {
    return trips.map((t) => {
      const actual = expenses
        .filter((e) => e.scope === 'trip' && e.tripId === t.id)
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      return {
        name: t.name.length > 16 ? `${t.name.slice(0, 14)}…` : t.name,
        Budget: Number(t.budget) || 0,
        Actual: actual,
      };
    });
  }, [trips, expenses]);

  const paymentData = useMemo(() => {
    const map = {};
    expenses.forEach((entry) => {
      if (entry.scope === 'income') return;
      const key = entry.paymentMethod || 'other';
      map[key] = (map[key] || 0) + (Number(entry.amount) || 0);
    });
    return Object.entries(map)
      .map(([id, value], index) => ({
        id,
        name: PAYMENT_MAP[id]?.label || id,
        value,
        color: ['#0F6E56', '#2558B0', '#C85A32', '#B87216', '#6E3B7B'][index % 5],
      }))
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const yearlyTrend = useMemo(() => {
    const map = {};
    expenses.forEach((entry) => {
      const year = entry.date?.slice(0, 4);
      if (!year) return;
      if (!map[year]) map[year] = { year, Income: 0, Expenses: 0 };
      if (entry.scope === 'income') map[year].Income += Number(entry.amount) || 0;
      else map[year].Expenses += Number(entry.amount) || 0;
    });
    return Object.values(map).sort((a, b) => a.year.localeCompare(b.year));
  }, [expenses]);

  if (expenses.length === 0) {
    return (
      <EmptyState
        icon={PieIcon}
        title="No data to analyze yet"
        description="Once you log trip expenses, personal spending, or income, your charts and insights will appear here automatically."
      />
    );
  }

  return (
    <div className="space-y-6 animate-fade">
      <PageIntro
        eyebrow="Financial analytics"
        title="Understand every movement"
        description="Explore income, spending, categories, payment methods, and trip performance."
        actions={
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
        }
      />

      {/* Highlights Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard
          label="Total Spending"
          value={formatMoney(summary.totalOut, currency)}
          detail="For selected period"
          tone="terra"
        />
        <MetricCard
          label="Average Daily Spending"
          value={formatMoney(summary.averageDaily, currency)}
          detail="Across active dates"
          tone="blue"
        />
        <MetricCard
          label="Total Income"
          value={formatMoney(summary.income, currency)}
          detail="Recorded income"
          tone="emerald"
        />
        <MetricCard
          label="Savings Rate"
          value={summary.income > 0 ? `${summary.savingsRate}%` : '—'}
          detail="Income retained"
          tone="plum"
        />
        <MetricCard
          label="Top Category"
          value={summary.topCategory?.name || '—'}
          detail={
            summary.topCategory
              ? formatMoney(summary.topCategory.value, currency)
              : 'No spending'
          }
          tone="slate"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <SectionHeader
            title="Payment Method Analysis"
            description="Spending distribution by payment channel"
            className="mb-4"
            action={<CreditCard className="w-4 h-4 text-cobalt" />}
          />
          {paymentData.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={paymentData} dataKey="value" innerRadius={50} outerRadius={78}>
                      {paymentData.map((item) => (
                        <Cell key={item.id} fill={item.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatMoney(value, currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {paymentData.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.name}
                    </span>
                    <span className="font-mono">{formatMoney(item.value, currency)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-ink-soft">No payment data yet.</div>
          )}
        </Card>

        <Card>
          <SectionHeader
            title="Yearly Expense Trend"
            description="Income and spending across recorded years"
            className="mb-4"
            action={<CalendarRange className="w-4 h-4 text-pine" />}
          />
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yearlyTrend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE7DF" vertical={false} />
                <XAxis dataKey="year" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v) => formatMoney(v, currency)} />
                <Bar dataKey="Income" fill="#0F6E56" radius={[5, 5, 0, 0]} />
                <Bar dataKey="Expenses" fill="#C85A32" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Row 1: Monthly Trend + Spend Split Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <SectionHeader
            title="Monthly Cashflow Breakdown"
            description="Up to last 6 recorded months"
            className="mb-4"
          />
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE7DF" vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#5C6470', fontSize: 12 }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#8A919C', fontSize: 11 }}
                  tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)}
                />
                <Tooltip formatter={(v) => formatMoney(v, currency)} />
                <Bar dataKey="Income" fill="#0F6E56" radius={[5, 5, 0, 0]} maxBarSize={22} />
                <Bar dataKey="General" fill="#2C3A47" radius={[5, 5, 0, 0]} maxBarSize={22} />
                <Bar dataKey="Personal" fill="#2558B0" radius={[5, 5, 0, 0]} maxBarSize={22} />
                <Bar dataKey="Trips" fill="#C85A32" radius={[5, 5, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-4 mt-3 pt-3 border-t border-line text-[11px] font-semibold text-ink-muted">
            {[
              { label: 'Income', color: '#0F6E56' },
              { label: 'General & Bills', color: '#2C3A47' },
              { label: 'Personal', color: '#2558B0' },
              { label: 'Trips', color: '#C85A32' },
            ].map((l) => (
              <span key={l.label} className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: l.color }} />
                {l.label}
              </span>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5 flex flex-col">
          <SectionHeader
            title="Personal vs General vs Trips"
            description="Share of total spending"
            className="mb-4"
          />
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={scopePie}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={4}
                >
                  {scopePie.map((s) => (
                    <Cell key={s.name} fill={s.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatMoney(v, currency)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-2">
            {scopePie.map((s) => {
              const share = summary.totalOut > 0 ? Math.round((s.value / summary.totalOut) * 100) : 0;
              return (
                <div key={s.name} className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-ink">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                    {s.name}
                  </span>
                  <span className="font-mono text-ink-muted">
                    {formatMoney(s.value, currency)} ({share}%)
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Row 2: Top Categories + Trip Budget vs Actual */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <SectionHeader
            title="Top Spending Categories"
            description="Across personal, general, and trips"
            className="mb-4"
          />
          <div className="space-y-3">
            {summary.topCategories.map((c) => {
              const pct = summary.totalOut > 0 ? Math.round((c.value / summary.totalOut) * 100) : 0;
              return (
                <div key={c.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink">{c.name}</span>
                    <span className="font-mono text-ink-muted">
                      {formatMoney(c.value, currency)} · {pct}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-alt overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.max(4, pct)}%`, backgroundColor: c.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <SectionHeader
            title="Trip Budget vs Actual Spend"
            description="Compare planned budgets against reality"
            className="mb-4"
          />
          {tripComparison.length === 0 ? (
            <div className="py-12 text-center text-xs text-ink-soft">
              Create a trip to compare budget vs actual spending.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={tripComparison} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAE7DF" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#5C6470', fontSize: 11 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#8A919C', fontSize: 11 }}
                    tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)}
                  />
                  <Tooltip formatter={(v) => formatMoney(v, currency)} />
                  <Bar dataKey="Budget" fill="#D5D2C8" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="Actual" fill="#C85A32" radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
