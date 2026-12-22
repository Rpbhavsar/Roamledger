import { CATEGORY_MAP } from './constants';
import { formatMoney, getMonthKey } from './format';

function getPreviousMonthKey(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const previous = new Date(year, month - 2, 1);
  return `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, '0')}`;
}

export function generateFinancialInsights(expenses = [], budgets = {}, currency = 'INR') {
  const now = new Date();
  const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const previousKey = getPreviousMonthKey(currentKey);
  const current = [];
  const previous = [];

  expenses.forEach((entry) => {
    const month = getMonthKey(entry.date);
    if (month === currentKey) current.push(entry);
    if (month === previousKey) previous.push(entry);
  });

  const sumByScope = (entries, scope) =>
    entries
      .filter((entry) => entry.scope === scope)
      .reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0);
  const currentIncome = sumByScope(current, 'income');
  const previousIncome = sumByScope(previous, 'income');
  const currentExpense = current
    .filter((entry) => entry.scope !== 'income')
    .reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0);
  const previousExpense = previous
    .filter((entry) => entry.scope !== 'income')
    .reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0);

  const categoryTotals = {};
  const previousCategoryTotals = {};
  current.forEach((entry) => {
    if (entry.scope === 'income') return;
    categoryTotals[entry.category] =
      (categoryTotals[entry.category] || 0) + (Number(entry.amount) || 0);
  });
  previous.forEach((entry) => {
    if (entry.scope === 'income') return;
    previousCategoryTotals[entry.category] =
      (previousCategoryTotals[entry.category] || 0) + (Number(entry.amount) || 0);
  });

  const categoryEntries = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
  const highest = categoryEntries[0] || null;
  const unusual = categoryEntries.find(
    ([category, amount]) =>
      amount >= 1000 &&
      (previousCategoryTotals[category] || 0) > 0 &&
      amount >= (previousCategoryTotals[category] || 0) * 1.5
  );
  const monthlyLimit = Number(budgets?.monthlyOverall) || 0;
  const budgetPct = monthlyLimit > 0 ? (currentExpense / monthlyLimit) * 100 : 0;
  const monthChange =
    previousExpense > 0 ? Math.round(((currentExpense - previousExpense) / previousExpense) * 100) : null;
  const savings = currentIncome - currentExpense;
  const savingsRate = currentIncome > 0 ? Math.round((savings / currentIncome) * 100) : 0;

  const insights = [];
  if (highest) {
    insights.push({
      tone: 'neutral',
      title: 'Highest spending category',
      description: `${CATEGORY_MAP[highest[0]]?.label || highest[0]} accounts for ${formatMoney(highest[1], currency)} this month.`,
    });
  }
  if (unusual) {
    const previousAmount = previousCategoryTotals[unusual[0]] || 0;
    insights.push({
      tone: 'warning',
      title: 'Unusual spending pattern',
      description: `${CATEGORY_MAP[unusual[0]]?.label || unusual[0]} is up sharply from ${formatMoney(previousAmount, currency)} to ${formatMoney(unusual[1], currency)}.`,
    });
  }
  if (monthChange !== null) {
    insights.push({
      tone: monthChange > 0 ? 'warning' : 'success',
      title: monthChange > 0 ? 'Spending is rising' : 'Spending is improving',
      description:
        monthChange > 0
          ? `Current-month spending is ${monthChange}% higher than the previous month.`
          : `Current-month spending is ${Math.abs(monthChange)}% lower than the previous month.`,
    });
  }
  if (monthlyLimit > 0 && budgetPct >= 80) {
    insights.push({
      tone: budgetPct > 100 ? 'danger' : 'warning',
      title: budgetPct > 100 ? 'Monthly budget exceeded' : 'Budget warning',
      description:
        budgetPct > 100
          ? `You are ${Math.round(budgetPct - 100)}% over your monthly limit.`
          : `You have used ${Math.round(budgetPct)}% of your monthly spending limit.`,
    });
  }
  if (currentIncome > 0) {
    insights.push({
      tone: savingsRate >= 20 ? 'success' : 'neutral',
      title: 'Savings recommendation',
      description:
        savingsRate >= 20
          ? `Your current savings rate is ${savingsRate}%. Keep the current pace or automate an extra transfer.`
          : `Your current savings rate is ${savingsRate}%. Review discretionary categories to protect at least 20% of income.`,
    });
  }
  if (insights.length === 0) {
    insights.push({
      tone: 'neutral',
      title: 'Ready for your first insight',
      description: 'Add income and expense entries for this month to receive rule-based financial recommendations.',
    });
  }
  return insights;
}
