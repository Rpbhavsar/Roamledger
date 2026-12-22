import React, { useMemo, useState } from 'react';
import {
  Target,
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Check,
  X,
  Plane,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GENERAL_CATEGORIES, PERSONAL_CATEGORIES, TRIP_ACCENTS } from '../utils/constants';
import { currentMonthKey, formatMoney, getMonthKey } from '../utils/format';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  MetricCard,
  PageIntro,
  ProgressBar,
} from '../components/ui/Primitives';

const BUDGETABLE_CATEGORIES = [...GENERAL_CATEGORIES, ...PERSONAL_CATEGORIES];

export default function BudgetsPage({ onOpenTripDetail }) {
  const {
    userData,
    currency,
    updateMonthlyBudget,
    updateCategoryBudget,
    deleteBudget,
    budgetsLoading,
    budgetsError,
    refreshBudgets,
  } = useApp();

  const [editingOverall, setEditingOverall] = useState(false);
  const [overallDraft, setOverallDraft] = useState('');
  const [editingCatId, setEditingCatId] = useState(null);
  const [catDraft, setCatDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const thisMonth = currentMonthKey();
  const previousMonth = (() => {
    const [year, month] = thisMonth.split('-').map(Number);
    const date = new Date(year, month - 2, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  })();
  const monthlyBudget = Number(userData.budgets?.monthlyOverall) || 0;
  const catBudgets = userData.budgets?.categories || {};

  const { monthSpent, previousMonthSpent, byCategory } = useMemo(() => {
    let total = 0;
    let previousTotal = 0;
    const map = {};
    (userData.expenses || []).forEach((e) => {
      if (e.scope !== 'personal' && e.scope !== 'general') return;
      const amt = Number(e.amount) || 0;
      const month = getMonthKey(e.date);
      if (month === thisMonth) {
        total += amt;
        map[e.category] = (map[e.category] || 0) + amt;
      } else if (month === previousMonth) {
        previousTotal += amt;
      }
    });
    return { monthSpent: total, previousMonthSpent: previousTotal, byCategory: map };
  }, [userData.expenses, thisMonth, previousMonth]);

  const remaining = monthlyBudget - monthSpent;
  const pct = monthlyBudget > 0 ? Math.round((monthSpent / monthlyBudget) * 100) : 0;
  const monthChange =
    previousMonthSpent > 0
      ? Math.round(((monthSpent - previousMonthSpent) / previousMonthSpent) * 100)
      : null;

  const tripSummaries = useMemo(() => {
    return (userData.trips || []).map((t) => {
      const spent = (userData.expenses || [])
        .filter((e) => e.scope === 'trip' && e.tripId === t.id)
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      return { ...t, spent };
    });
  }, [userData.trips, userData.expenses]);

  const startOverallEdit = () => {
    setOverallDraft(String(monthlyBudget || ''));
    setEditingOverall(true);
  };

  const saveOverall = async () => {
    setBusy(true);
    const result = await updateMonthlyBudget(overallDraft);
    setBusy(false);
    if (result?.ok === false) return;
    setEditingOverall(false);
  };

  const saveCatBudget = async (catId) => {
    setBusy(true);
    const result = await updateCategoryBudget(catId, catDraft);
    setBusy(false);
    if (result?.ok === false) return;
    setEditingCatId(null);
  };

  return (
    <div className="space-y-6 animate-fade">
      <PageIntro
        eyebrow="Budget planner"
        title="Plan with confidence"
        description="Set monthly limits, monitor category caps, and stay ahead of overspending."
      />

      {budgetsLoading && (
        <div className="rounded-xl border border-line bg-white px-4 py-3 text-xs font-semibold text-ink-muted">
          Loading budgets...
        </div>
      )}
      {budgetsError && (
        <div className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 flex items-center justify-between gap-3 text-xs font-medium text-[#A22D2D]">
          <span>{budgetsError}</span>
          <button type="button" onClick={refreshBudgets} className="font-bold underline">
            Retry
          </button>
        </div>
      )}

      {/* Overall Monthly Budget Card */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-pine" />
              <h2 className="text-lg font-extrabold text-ink">
                Monthly Personal &amp; General Budget
              </h2>
            </div>
            <p className="text-xs text-ink-muted">
              Covers everyday spending and recurring bills for{' '}
              {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}.
              Trip expenses are tracked separately below.
            </p>
          </div>

          {!editingOverall ? (
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={startOverallEdit}>
                <Pencil className="w-3.5 h-3.5" />
                Edit Cap
              </Button>
              {monthlyBudget > 0 && (
                <Button
                  variant="dangerSoft"
                  size="sm"
                  onClick={() => setConfirmDelete({ category: null, label: 'monthly budget' })}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                step="any"
                value={overallDraft}
                onChange={(e) => setOverallDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveOverall();
                  if (e.key === 'Escape') setEditingOverall(false);
                }}
                autoFocus
                className="w-32 rounded-xl border border-pine px-3 py-1.5 text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-pine/25"
              />
              <Button size="sm" onClick={saveOverall} disabled={busy}>
                <Check className="w-3.5 h-3.5" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setEditingOverall(false)}>
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <MetricCard
            label="Spent This Month"
            value={formatMoney(monthSpent, currency)}
            detail={`${pct}% of monthly limit`}
            tone="terra"
          />
          <MetricCard
            label="Previous Month"
            value={formatMoney(previousMonthSpent, currency)}
            detail={
              monthChange !== null
                ? `${monthChange > 0 ? '+' : ''}${monthChange}% vs current month`
                : 'No comparison available'
            }
            tone="slate"
          />
          <MetricCard
            label="Monthly Limit"
            value={formatMoney(monthlyBudget, currency)}
            detail="Personal & general budget"
            tone="emerald"
          />
          <MetricCard
            label={remaining >= 0 ? 'Remaining' : 'Over Budget'}
            value={formatMoney(Math.abs(remaining), currency)}
            detail={remaining >= 0 ? 'Available to spend' : 'Reduce spending to recover'}
            tone={remaining >= 0 ? 'blue' : 'terra'}
          />
        </div>

        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5">
              {remaining < 0 ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-danger" />
                  <span className="text-danger">You exceeded your monthly budget cap</span>
                </>
              ) : pct >= 80 ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-amber" />
                  <span className="text-amber">Approaching your monthly limit</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-pine" />
                  <span className="text-pine">Healthy pace this month</span>
                </>
              )}
            </span>
            <span className="font-mono text-ink">{pct}% used</span>
          </div>
          <ProgressBar
            value={monthSpent}
            max={monthlyBudget || 1}
            height="h-3"
            autoAlert
          />
        </div>
      </Card>

      {/* Category Budgets Grid */}
      <div>
        <div className="mb-3">
          <h3 className="text-base font-extrabold text-ink">Category Caps</h3>
          <p className="text-xs text-ink-muted">
            Click any category&apos;s limit to set or update its monthly cap (leave blank or 0 to remove).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {BUDGETABLE_CATEGORIES.map((cat) => {
            const spent = byCategory[cat.id] || 0;
            const limit = Number(catBudgets[cat.id]) || 0;
            const isEditing = editingCatId === cat.id;
            const over = limit > 0 && spent > limit;
            const warn = limit > 0 && !over && spent / limit >= 0.8;

            return (
              <Card key={cat.id} padding="p-4" className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-sm font-bold text-ink truncate">{cat.label}</span>
                  </div>

                  {!isEditing ? (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setCatDraft(limit > 0 ? String(limit) : '');
                        }}
                        className="text-[11px] font-semibold text-ink-muted hover:text-pine shrink-0"
                      >
                        {limit > 0 ? 'Edit' : '+ Set Cap'}
                      </button>
                      {limit > 0 && (
                        <button
                          onClick={() =>
                            setConfirmDelete({ category: cat.id, label: cat.label })
                          }
                          className="p-1 text-ink-soft hover:text-danger"
                          aria-label={`Delete ${cat.label} budget`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="0"
                        value={catDraft}
                        onChange={(e) => setCatDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveCatBudget(cat.id);
                          if (e.key === 'Escape') setEditingCatId(null);
                        }}
                        autoFocus
                        className="w-20 px-2 py-1 text-xs font-mono border border-pine rounded-lg focus:outline-none"
                      />
                      <button
                        onClick={() => saveCatBudget(cat.id)}
                        disabled={busy}
                        className="p-1 text-pine hover:bg-pine-soft rounded"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                </div>

                <div className="flex items-baseline justify-between text-xs font-mono">
                  <span className="font-bold text-ink">
                    {formatMoney(spent, currency)} spent
                  </span>
                  <span className="text-ink-soft">
                    {limit > 0 ? `of ${formatMoney(limit, currency)}` : 'No cap set'}
                  </span>
                </div>

                {limit > 0 ? (
                  <>
                    <ProgressBar value={spent} max={limit} height="h-2" autoAlert />
                    <div className="flex items-center justify-between text-[11px]">
                      <Badge
                        bg={over ? '#FCECEC' : warn ? '#FDF4E4' : '#E6F4EF'}
                        color={over ? '#C23B3B' : warn ? '#B87216' : '#0F6E56'}
                      >
                        {over
                          ? `Over by ${formatMoney(spent - limit, currency)}`
                          : `${formatMoney(limit - spent, currency)} left`}
                      </Badge>
                      <span className="font-mono text-ink-soft">
                        {Math.round((spent / limit) * 100)}%
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="h-2 rounded-full bg-surface-alt" />
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* Trip Budgets Overview */}
      {tripSummaries.length > 0 && (
        <div>
          <h3 className="text-base font-extrabold text-ink mb-3 flex items-center gap-2">
            <Plane className="w-4 h-4 text-terra" />
            Trip Budgets
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tripSummaries.map((trip) => {
              const accent = TRIP_ACCENTS.find((a) => a.id === trip.accent) || TRIP_ACCENTS[0];
              return (
                <button
                  key={trip.id}
                  onClick={() => onOpenTripDetail(trip.id)}
                  className="text-left bg-white border border-line rounded-2xl p-4 hover:border-terra/50 transition-all space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-ink truncate">{trip.name}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-ink-soft" />
                  </div>
                  <div className="flex items-baseline justify-between text-xs font-mono">
                    <span className="font-bold text-ink">
                      {formatMoney(trip.spent, currency)}
                    </span>
                    <span className="text-ink-soft">
                      / {trip.budget > 0 ? formatMoney(trip.budget, currency) : 'No limit'}
                    </span>
                  </div>
                  {trip.budget > 0 && (
                    <ProgressBar value={trip.spent} max={trip.budget} color={accent.color} autoAlert />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title={`Delete ${confirmDelete?.label || 'budget'}?`}
        message="This budget will be removed from MySQL."
        confirmLabel="Delete"
        onConfirm={async () => {
          await deleteBudget(confirmDelete?.category ?? null);
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}
