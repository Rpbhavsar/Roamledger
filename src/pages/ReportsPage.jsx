import React, { useMemo } from 'react';
import { Download, FileText, Printer, TrendingDown, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDate, formatMoney } from '../utils/format';
import { CATEGORY_MAP } from '../utils/constants';
import {
  Button,
  Card,
  EmptyState,
  MetricCard,
  PageIntro,
  SectionHeader,
} from '../components/ui/Primitives';

export default function ReportsPage() {
  const { userData, currency, exportExpensesCsv } = useApp();
  const expenses = userData.expenses || [];

  const summary = useMemo(() => {
    let income = 0;
    let spending = 0;
    expenses.forEach((entry) => {
      const amount = Number(entry.amount) || 0;
      if (entry.scope === 'income') income += amount;
      else spending += amount;
    });
    return { income, spending, savings: income - spending };
  }, [expenses]);

  const printReport = () => {
    window.print();
  };

  if (!expenses.length) {
    return (
      <EmptyState
        icon={FileText}
        title="No report data"
        description="Add income or expense entries to generate reports."
      />
    );
  }

  return (
    <div className="space-y-6 print:bg-white">
      <PageIntro
        className="print:hidden"
        eyebrow="Reports"
        title="Financial reports"
        description="Export or print a complete, presentation-ready RoamLedger summary."
        actions={
          <div className="flex gap-2 print:hidden">
            <Button
              variant="secondary"
              onClick={() => exportExpensesCsv(expenses, 'roamledger-report')}
            >
              <Download className="w-4 h-4" />
              Excel-Compatible CSV
            </Button>
            <Button onClick={printReport}>
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </Button>
          </div>
        }
      />

      <Card className="print:border-0 print:shadow-none">
        <div className="flex items-center justify-between border-b border-line pb-5 mb-5">
          <div>
            <h1 className="text-2xl font-extrabold">RoamLedger Financial Report</h1>
            <p className="text-xs text-ink-soft">Generated {new Date().toLocaleDateString()}</p>
          </div>
          <FileText className="w-8 h-8 text-pine" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <MetricCard
            label="Total Income"
            value={formatMoney(summary.income, currency)}
            detail="Recorded inflows"
            icon={TrendingUp}
            tone="emerald"
          />
          <MetricCard
            label="Total Spending"
            value={formatMoney(summary.spending, currency)}
            detail="All outflows"
            icon={TrendingDown}
            tone="terra"
          />
          <MetricCard
            label="Net Savings"
            value={formatMoney(summary.savings, currency)}
            detail="Income minus spending"
            tone="blue"
          />
        </div>
      </Card>

      <Card padding="p-0" className="overflow-hidden print:border-0">
        <div className="p-5 border-b border-line">
          <SectionHeader
            title="Transaction Detail"
            description={`${expenses.length} entries in this report`}
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-ink-soft bg-canvas">
                <th className="p-4">Date</th>
                <th className="p-4">Description</th>
                <th className="p-4">Category</th>
                <th className="p-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {[...expenses].sort((a, b) => b.date.localeCompare(a.date)).map((entry) => (
                <tr key={entry.id}>
                  <td className="p-4 text-ink-muted">{formatDate(entry.date, 'full')}</td>
                  <td className="p-4 font-semibold">{entry.title}</td>
                  <td className="p-4 text-ink-muted">
                    {CATEGORY_MAP[entry.category]?.label || entry.category}
                  </td>
                  <td className={`p-4 text-right font-mono ${entry.scope === 'income' ? 'text-pine' : ''}`}>
                    {entry.scope === 'income' ? '+' : '-'}{formatMoney(entry.amount, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
