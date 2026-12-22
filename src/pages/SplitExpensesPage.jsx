import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { generateUid } from '../utils/crypto';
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
  Select,
} from '../components/ui/Primitives';

export default function SplitExpensesPage() {
  const {
    userData,
    currency,
    addGroup,
    deleteGroup,
    updateGroup,
    addGroupExpense,
    updateGroupExpense,
    deleteGroupExpense,
  } = useApp();
  const groups = userData.groups || [];
  const [selectedId, setSelectedId] = useState(groups[0]?.id || '');
  const [groupName, setGroupName] = useState('');
  const [memberNames, setMemberNames] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [splitMode, setSplitMode] = useState('equal');
  const [customSplits, setCustomSplits] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [newMemberName, setNewMemberName] = useState('');

  const selectedGroup = groups.find((group) => group.id === selectedId) || groups[0] || null;
  const members = selectedGroup?.members || [];

  const balances = useMemo(() => {
    if (!selectedGroup) return [];
    const net = Object.fromEntries(members.map((member) => [member.id, 0]));
    (selectedGroup.expenses || []).filter((expense) => !expense.settled).forEach((expense) => {
      const value = Number(expense.amount) || 0;
      if (net[expense.paidBy] !== undefined) net[expense.paidBy] += value;
      const participants =
        expense.splitMode === 'custom'
          ? Object.keys(expense.customSplits || {})
          : expense.splitBetween?.length
            ? expense.splitBetween
            : members.map((member) => member.id);
      if (expense.splitMode === 'custom') {
        participants.forEach((id) => {
          if (net[id] !== undefined) net[id] -= Number(expense.customSplits[id]) || 0;
        });
      } else {
        const share = participants.length ? value / participants.length : 0;
        participants.forEach((id) => {
          if (net[id] !== undefined) net[id] -= share;
        });
      }
    });
    return members.map((member) => ({ ...member, balance: net[member.id] || 0 }));
  }, [selectedGroup, members]);

  const transfers = useMemo(() => {
    const debtors = balances
      .filter((member) => member.balance < -0.01)
      .map((member) => ({ ...member, amount: Math.abs(member.balance) }))
      .sort((a, b) => b.amount - a.amount);
    const creditors = balances
      .filter((member) => member.balance > 0.01)
      .map((member) => ({ ...member }))
      .sort((a, b) => b.balance - a.balance);
    const result = [];
    let debtorIndex = 0;
    let creditorIndex = 0;
    while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
      const amount = Math.min(debtors[debtorIndex].amount, creditors[creditorIndex].balance);
      if (amount > 0.01) {
        result.push({
          from: debtors[debtorIndex].name,
          to: creditors[creditorIndex].name,
          amount,
        });
      }
      debtors[debtorIndex].amount -= amount;
      creditors[creditorIndex].balance -= amount;
      if (debtors[debtorIndex].amount < 0.01) debtorIndex += 1;
      if (creditors[creditorIndex].balance < 0.01) creditorIndex += 1;
    }
    return result;
  }, [balances]);

  const createGroup = (event) => {
    event.preventDefault();
    if (!groupName.trim()) return;
    const names = memberNames.split(',').map((name) => name.trim()).filter(Boolean);
    const group = addGroup({
      name: groupName,
      members: names.map((name) => ({ name })),
    });
    setSelectedId(group.id);
    setGroupName('');
    setMemberNames('');
  };

  const addMember = (event) => {
    event.preventDefault();
    const name = newMemberName.trim();
    if (!selectedGroup || !name) return;
    updateGroup(selectedGroup.id, {
      members: [...members, { id: generateUid('member'), name }],
    });
    setNewMemberName('');
  };

  const addExpense = (event) => {
    event.preventDefault();
    if (!selectedGroup || !title.trim() || Number(amount) <= 0 || !paidBy) return;
    addGroupExpense(selectedGroup.id, {
      title,
      amount,
      paidBy,
      splitMode,
      splitBetween: members.map((member) => member.id),
      customSplits,
    });
    setTitle('');
    setAmount('');
    setCustomSplits({});
  };

  const customTotal = Object.values(customSplits).reduce((sum, value) => sum + (Number(value) || 0), 0);

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Shared expenses"
        title="Keep every group balanced"
        description="Create groups, record shared costs, and settle balances without spreadsheets."
      />
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card className="xl:col-span-4">
          <SectionHeader
            title="Create Group"
            description="Add friends or travel companions."
            className="mb-4"
          />
          <form onSubmit={createGroup} className="space-y-3 mt-4">
            <Input label="Group Name" value={groupName} onChange={(event) => setGroupName(event.target.value)} required />
            <Input
              label="Members (comma-separated)"
              placeholder="Aarav, Priya, Kabir"
              value={memberNames}
              onChange={(event) => setMemberNames(event.target.value)}
              required
            />
            <Button type="submit" className="w-full"><Plus className="w-4 h-4" />Create Group</Button>
          </form>
          <div className="mt-5 space-y-2">
            {groups.map((group) => (
              <button
                key={group.id}
                onClick={() => setSelectedId(group.id)}
                className={`w-full p-3 rounded-xl border text-left ${selectedGroup?.id === group.id ? 'bg-pine-soft border-pine' : 'border-line'}`}
              >
                <div className="font-bold">{group.name}</div>
                <div className="text-xs text-ink-soft">{group.members?.length || 0} members</div>
              </button>
            ))}
          </div>
        </Card>

        <div className="xl:col-span-8 space-y-5">
          {!selectedGroup ? (
            <EmptyState icon={Users} title="No groups" description="Create a group to share expenses." />
          ) : (
            <>
              <Card>
                <SectionHeader
                  title={selectedGroup.name}
                  description={members.map((member) => member.name).join(', ')}
                  action={
                    <button
                      onClick={() => setDeleteTarget(selectedGroup)}
                      className="p-2 rounded-lg text-danger hover:bg-danger-soft"
                      aria-label="Delete group"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  }
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
                  {balances.map((member) => (
                    <MetricCard
                      key={member.id}
                      label={member.name}
                      value={`${member.balance >= 0 ? '+' : ''}${formatMoney(member.balance, currency)}`}
                      detail={member.balance >= 0 ? 'To receive' : 'To pay'}
                      tone={member.balance >= 0 ? 'emerald' : 'terra'}
                      padding="p-4"
                    />
                  ))}
                </div>
                <form onSubmit={addMember} className="flex flex-col sm:flex-row gap-2 mt-4">
                  <Input
                    label="Add Member"
                    placeholder="Friend name"
                    value={newMemberName}
                    onChange={(event) => setNewMemberName(event.target.value)}
                  />
                  <Button type="submit" variant="secondary" className="sm:self-end">
                    <Plus className="w-4 h-4" />
                    Add
                  </Button>
                </form>

                <div className="mt-5 pt-4 border-t border-line">
                  <h3 className="text-sm font-bold">Who Owes Whom</h3>
                  {transfers.length === 0 ? (
                    <p className="text-xs text-ink-soft mt-2">Everyone is settled up.</p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {transfers.map((transfer, index) => (
                        <div
                          key={`${transfer.from}-${transfer.to}-${index}`}
                          className="flex items-center justify-between gap-3 p-3 rounded-xl bg-canvas"
                        >
                          <span className="text-xs font-semibold">
                            {transfer.from} → {transfer.to}
                          </span>
                          <span className="text-xs font-mono font-bold text-danger">
                            {formatMoney(transfer.amount, currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Card>

              <Card>
                <SectionHeader
                  title="Add Group Expense"
                  description="Record who paid and how the cost is shared."
                  className="mb-4"
                />
                <form onSubmit={addExpense} className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                  <Input label="Description" value={title} onChange={(event) => setTitle(event.target.value)} required />
                  <Input label={`Amount (${currency})`} type="number" min="0.01" step="any" value={amount} onChange={(event) => setAmount(event.target.value)} required />
                  <Select label="Paid By" value={paidBy} onChange={(event) => setPaidBy(event.target.value)} required>
                    <option value="">Select member</option>
                    {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
                  </Select>
                  <Select label="Split Mode" value={splitMode} onChange={(event) => setSplitMode(event.target.value)}>
                    <option value="equal">Equal Split</option>
                    <option value="custom">Custom Split</option>
                  </Select>
                  {splitMode === 'custom' && (
                    <div className="md:col-span-2 grid grid-cols-2 gap-2">
                      {members.map((member) => (
                        <Input
                          key={member.id}
                          label={member.name}
                          type="number"
                          min="0"
                          step="any"
                          value={customSplits[member.id] || ''}
                          onChange={(event) => setCustomSplits((prev) => ({ ...prev, [member.id]: event.target.value }))}
                        />
                      ))}
                      <div className="text-xs font-semibold col-span-2">Custom total: {formatMoney(customTotal, currency)}</div>
                    </div>
                  )}
                  <div className="md:col-span-2">
                    <Button type="submit" disabled={splitMode === 'custom' && Math.abs(customTotal - Number(amount)) > 0.01}>
                      <Plus className="w-4 h-4" />Add Expense
                    </Button>
                  </div>
                </form>
              </Card>

              <Card padding="p-0" className="overflow-hidden">
                <div className="p-5 border-b border-line">
                  <SectionHeader
                    title="Group Expense History"
                    description={`${selectedGroup.expenses?.length || 0} recorded expenses`}
                  />
                </div>
                {(selectedGroup.expenses || []).length === 0 ? (
                  <EmptyState icon={Users} title="No group expenses" description="Add the first shared expense." />
                ) : (
                  <div className="divide-y divide-line">
                    {selectedGroup.expenses.map((expense) => (
                      <div key={expense.id} className="p-4 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-bold">{expense.title}</div>
                          <div className="text-xs text-ink-soft">{expense.date} · Paid by {members.find((member) => member.id === expense.paidBy)?.name}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold">{formatMoney(expense.amount, currency)}</span>
                          <button
                            onClick={() => updateGroupExpense(selectedGroup.id, expense.id, { settled: !expense.settled })}
                            className={`px-2 py-1 rounded-lg text-xs font-semibold ${expense.settled ? 'bg-pine-soft text-pine' : 'bg-canvas'}`}
                          >
                            {expense.settled ? 'Settled' : 'Mark settled'}
                          </button>
                          <button onClick={() => deleteGroupExpense(selectedGroup.id, expense.id)} className="p-2 text-danger"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteGroup(deleteTarget?.id)}
        title="Delete group?"
        message={`Delete "${deleteTarget?.name}" and all its expenses?`}
        confirmLabel="Delete Group"
      />
    </div>
  );
}
