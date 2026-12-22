import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDate, formatMoney } from '../utils/format';
import { Card, PageIntro, SectionHeader } from '../components/ui/Primitives';

export default function CalendarPage() {
  const { userData, currency } = useApp();
  const [cursor, setCursor] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  const entriesByDate = useMemo(() => {
    const map = {};
    (userData.expenses || []).forEach((entry) => {
      if (!map[entry.date]) map[entry.date] = [];
      map[entry.date].push(entry);
    });
    return map;
  }, [userData.expenses]);

  const monthEntries = useMemo(() => {
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
    return Object.entries(entriesByDate)
      .filter(([date]) => date.startsWith(prefix))
      .sort(([a], [b]) => a.localeCompare(b));
  }, [entriesByDate, year, month]);

  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const moveMonth = (offset) => setCursor(new Date(year, month + offset, 1));

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Calendar"
        title="Financial activity"
        description="Review income and spending by date across your ledger."
      />
      <Card padding="p-0" className="overflow-hidden">
      <div className="p-5 border-b border-line">
        <SectionHeader
          title={monthLabel}
          description="Select a month to review daily cash flow."
          action={
            <div className="flex gap-2">
              <button
                onClick={() => moveMonth(-1)}
                className="p-2 rounded-lg border border-line hover:bg-canvas"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => moveMonth(1)}
                className="p-2 rounded-lg border border-line hover:bg-canvas"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          }
        />
      </div>
      <div className="hidden sm:grid grid-cols-7 text-center text-[11px] font-bold uppercase text-ink-soft border-b border-line">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <div key={day} className="p-2">{day}</div>)}
      </div>
      <div className="hidden sm:grid grid-cols-7">
        {cells.map((day, index) => {
          const key = day ? `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` : '';
          const entries = entriesByDate[key] || [];
          const total = entries.reduce((sum, entry) => sum + (entry.scope === 'income' ? Number(entry.amount) : -Number(entry.amount)), 0);
          return (
            <div key={`${key}-${index}`} className="min-h-28 p-2 border-r border-b border-line">
              {day && (
                <>
                  <div className="text-xs font-bold">{day}</div>
                  {entries.slice(0, 2).map((entry) => (
                    <div key={entry.id} className="mt-1 px-1.5 py-1 rounded-md bg-canvas text-[10px] truncate">{entry.title}</div>
                  ))}
                  {entries.length > 2 && <div className="text-[10px] text-ink-soft mt-1">+{entries.length - 2} more</div>}
                  {entries.length > 0 && (
                    <div className={`text-[10px] font-mono mt-1 ${total >= 0 ? 'text-pine' : 'text-danger'}`}>
                      {total >= 0 ? '+' : ''}{formatMoney(total, currency)}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
      <div className="sm:hidden divide-y divide-line">
        {monthEntries.length === 0 ? (
          <div className="p-8 text-center text-xs text-ink-soft">
            No entries for this month.
          </div>
        ) : (
          monthEntries.map(([date, entries]) => {
            const total = entries.reduce(
              (sum, entry) =>
                sum +
                (entry.scope === 'income'
                  ? Number(entry.amount)
                  : -Number(entry.amount)),
              0
            );
            return (
              <div key={date} className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs font-bold">{formatDate(date, 'full')}</div>
                  <div
                    className={`text-xs font-mono font-bold ${
                      total >= 0 ? 'text-pine' : 'text-danger'
                    }`}
                  >
                    {total >= 0 ? '+' : ''}
                    {formatMoney(total, currency)}
                  </div>
                </div>
                <div className="mt-2 space-y-1.5">
                  {entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-canvas"
                    >
                      <span className="text-xs font-semibold truncate">{entry.title}</span>
                      <span className="text-xs font-mono shrink-0">
                        {entry.scope === 'income' ? '+' : '-'}
                        {formatMoney(entry.amount, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
      </Card>
    </div>
  );
}
