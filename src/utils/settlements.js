// Computes net member balances and simplified minimal-transfer settlements for a trip.

export function getExpenseShares(expense, members = []) {
  const amount = Number(expense.amount) || 0;
  const memberIds = members.map((m) => m.id);
  const mode = expense.splitMode || 'equal';

  if (mode === 'personal') {
    const owner = expense.paidBy || memberIds[0];
    return owner ? { [owner]: amount } : {};
  }

  if (mode === 'custom' && expense.customSplits) {
    const result = {};
    for (const mId of memberIds) {
      const val = Number(expense.customSplits[mId]) || 0;
      if (val > 0) result[mId] = val;
    }
    if (Object.keys(result).length > 0) return result;
  }

  // Equal split across selected participants (defaults to all trip members)
  const participants =
    Array.isArray(expense.splitBetween) && expense.splitBetween.length > 0
      ? expense.splitBetween.filter((id) => memberIds.includes(id))
      : memberIds;

  if (participants.length === 0) return {};

  const share = amount / participants.length;
  const result = {};
  participants.forEach((id) => {
    result[id] = share;
  });
  return result;
}

export function calculateTripBalances(trip, expenses = [], settlements = []) {
  const members = trip?.members || [];
  const memberMap = Object.fromEntries(members.map((m) => [m.id, m]));

  // net > 0 means member should RECEIVE money; net < 0 means member OWES money
  const paid = {};
  const owed = {};
  const net = {};

  members.forEach((m) => {
    paid[m.id] = 0;
    owed[m.id] = 0;
    net[m.id] = 0;
  });

  let totalSpent = 0;
  let sharedSpent = 0;
  let personalOnlySpent = 0;

  expenses.forEach((exp) => {
    const amt = Number(exp.amount) || 0;
    totalSpent += amt;

    if (exp.splitMode === 'personal') {
      personalOnlySpent += amt;
    } else {
      sharedSpent += amt;
    }

    if (exp.paidBy && paid[exp.paidBy] !== undefined) {
      paid[exp.paidBy] += amt;
      net[exp.paidBy] += amt;
    }

    const shares = getExpenseShares(exp, members);
    Object.entries(shares).forEach(([memberId, shareAmt]) => {
      if (owed[memberId] !== undefined) {
        owed[memberId] += shareAmt;
        net[memberId] -= shareAmt;
      }
    });
  });

  // Apply recorded settlements (from pays to => from's net increases, to's net decreases)
  settlements.forEach((st) => {
    const amt = Number(st.amount) || 0;
    if (net[st.fromId] !== undefined) net[st.fromId] += amt;
    if (net[st.toId] !== undefined) net[st.toId] -= amt;
  });

  // Build simplified transfers using greedy matching of largest creditor & debtor
  const debtors = [];
  const creditors = [];

  Object.entries(net).forEach(([id, bal]) => {
    const rounded = Math.round(bal * 100) / 100;
    if (rounded < -0.01) {
      debtors.push({ id, amount: Math.abs(rounded) });
    } else if (rounded > 0.01) {
      creditors.push({ id, amount: rounded });
    }
  });

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transfers = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const settleAmount = Math.min(debtor.amount, creditor.amount);
    const roundedAmt = Math.round(settleAmount * 100) / 100;

    if (roundedAmt > 0.01) {
      transfers.push({
        fromId: debtor.id,
        fromName: memberMap[debtor.id]?.name || 'Unknown',
        toId: creditor.id,
        toName: memberMap[creditor.id]?.name || 'Unknown',
        amount: roundedAmt,
      });
    }

    debtor.amount -= settleAmount;
    creditor.amount -= settleAmount;

    if (debtor.amount < 0.01) i++;
    if (creditor.amount < 0.01) j++;
  }

  return {
    totalSpent,
    sharedSpent,
    personalOnlySpent,
    paid,
    owed,
    net,
    transfers,
  };
}
