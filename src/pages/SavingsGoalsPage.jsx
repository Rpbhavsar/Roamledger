import React, { useMemo, useState } from 'react';
import { Plus, Target, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatMoney } from '../utils/format';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  MetricCard,
  PageIntro,
  SectionHeader,
} from '../components/ui/Primitives';

export default function SavingsGoalsPage() {
  const { userData, currency, addGoal, updateGoal, deleteGoal } = useApp();
  const goals = userData.goals || [];
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [current, setCurrent] = useState('');
  const [deadline, setDeadline] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const summary = useMemo(() => {
    const target = goals.reduce(
      (sum, goal) => sum + (Number(goal.targetAmount) || 0),
      0
    );
    const saved = goals.reduce(
      (sum, goal) => sum + (Number(goal.currentAmount) || 0),
      0
    );
    return {
      target,
      saved,
      progress: target > 0 ? Math.round((saved / target) * 100) : 0,
    };
  }, [goals]);

  const createGoal = (event) => {
    event.preventDefault();
    if (!name.trim() || Number(target) <= 0) return;
    addGoal({ name, targetAmount: target, currentAmount: current, deadline });
    setName('');
    setTarget('');
    setCurrent('');
    setDeadline('');
  };

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Savings planner"
        title="Build toward what matters"
        description="Set targets, add contributions, and monitor your progress at a glance."
      />

      {goals.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <MetricCard
            label="Total Target"
            value={formatMoney(summary.target, currency)}
            detail={`${goals.length} active goals`}
            tone="emerald"
          />
          <MetricCard
            label="Saved So Far"
            value={formatMoney(summary.saved, currency)}
            detail="Across all goals"
            tone="blue"
          />
          <MetricCard
            label="Overall Progress"
            value={`${summary.progress}%`}
            detail="Target completion"
            tone="plum"
          />
        </div>
      )}

      <Card padding="p-6">
        <SectionHeader
          title="Create Savings Goal"
          description="Choose a target and optional starting balance."
          className="mb-5"
        />
        <form onSubmit={createGoal} className="grid grid-cols-1 md:grid-cols-4 gap-3 mt-4">
          <Input label="Goal Name" value={name} onChange={(event) => setName(event.target.value)} required />
          <Input label={`Target (${currency})`} type="number" min="1" step="any" value={target} onChange={(event) => setTarget(event.target.value)} required />
          <Input label={`Saved (${currency})`} type="number" min="0" step="any" value={current} onChange={(event) => setCurrent(event.target.value)} />
          <Input label="Target Date" type="date" value={deadline} onChange={(event) => setDeadline(event.target.value)} />
          <div className="md:col-span-4">
            <Button type="submit"><Plus className="w-4 h-4" />Add Goal</Button>
          </div>
        </form>
      </Card>

      {goals.length === 0 ? (
        <EmptyState icon={Target} title="No savings goals" description="Create a goal to track your progress." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {goals.map((goal) => {
            const pct = goal.targetAmount > 0 ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100)) : 0;
            return (
              <Card
                key={goal.id}
                className="transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_36px_rgba(20,24,31,0.08)]"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-extrabold">{goal.name}</h3>
                    <p className="text-xs text-ink-soft">{goal.deadline ? `Target: ${goal.deadline}` : 'No target date'}</p>
                  </div>
                  <button onClick={() => setDeleteTarget(goal)} className="p-2 rounded-lg text-danger hover:bg-danger-soft">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="mt-5 text-[28px] leading-none font-extrabold font-mono">
                  {formatMoney(goal.currentAmount, currency)}
                </div>
                <div className="text-xs text-ink-muted mt-2">
                  of {formatMoney(goal.targetAmount, currency)} · {pct}%
                </div>
                <div className="mt-3 h-2.5 rounded-full bg-surface-alt overflow-hidden">
                  <div className="h-full rounded-full bg-pine" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-4 flex gap-2">
                  <Input
                    label="Add Contribution"
                    type="number"
                    min="0"
                    step="any"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        const amount = Number(event.currentTarget.value) || 0;
                        updateGoal(goal.id, { currentAmount: goal.currentAmount + amount });
                        event.currentTarget.value = '';
                      }
                    }}
                  />
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteGoal(deleteTarget?.id)}
        title="Delete savings goal?"
        message={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete Goal"
      />
    </div>
  );
}
