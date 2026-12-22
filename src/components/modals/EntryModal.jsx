import React, { useEffect, useMemo, useState } from 'react';
import { Plane, User, Home, ArrowDownLeft, Check, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getCategoriesForScope, PAYMENT_METHODS } from '../../utils/constants';
import { formatMoney, todayISO } from '../../utils/format';
import { Button, Input, Modal, Select } from '../ui/Primitives';

const SCOPE_OPTIONS = [
  {
    id: 'trip',
    label: 'Trip',
    icon: Plane,
    activeClass: 'bg-terra-soft border-terra text-terra',
  },
  {
    id: 'personal',
    label: 'Personal',
    icon: User,
    activeClass: 'bg-cobalt-soft border-cobalt text-cobalt',
  },
  {
    id: 'general',
    label: 'General',
    icon: Home,
    activeClass: 'bg-surface-alt border-[#2C3A47] text-[#2C3A47]',
  },
  {
    id: 'income',
    label: 'Income',
    icon: ArrowDownLeft,
    activeClass: 'bg-pine-soft border-pine text-pine',
  },
];

export default function EntryModal({
  open,
  onClose,
  editingEntry = null,
  defaultScope = 'personal',
  defaultTripId = null,
}) {
  const { userData, currency, addExpense, updateExpense } = useApp();
  const trips = userData.trips || [];

  const [scope, setScope] = useState(defaultScope);
  const [tripId, setTripId] = useState(defaultTripId || '');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(todayISO());
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [recurring, setRecurring] = useState(false);
  const [notes, setNotes] = useState('');
  const [receiptImage, setReceiptImage] = useState('');

  // Trip split controls
  const [paidBy, setPaidBy] = useState('mem_self');
  const [splitMode, setSplitMode] = useState('equal');
  const [splitBetween, setSplitBetween] = useState([]);
  const [customSplits, setCustomSplits] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const selectedTrip = useMemo(
    () => trips.find((t) => t.id === tripId) || null,
    [trips, tripId]
  );

  const categories = useMemo(() => getCategoriesForScope(scope), [scope]);

  // Initialize form whenever opened
  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingEntry) {
      const nextScope = editingEntry.scope || 'personal';
      setScope(nextScope);
      setTripId(editingEntry.tripId || trips[0]?.id || '');
      setTitle(editingEntry.title || '');
      setAmount(editingEntry.amount !== undefined ? String(editingEntry.amount) : '');
      setCategory(editingEntry.category || getCategoriesForScope(nextScope)[0].id);
      setDate(editingEntry.date || todayISO());
      setPaymentMethod(editingEntry.paymentMethod || 'upi');
      setRecurring(Boolean(editingEntry.recurring));
      setNotes(editingEntry.notes || '');
      setReceiptImage(editingEntry.receiptImage || '');
      setPaidBy(editingEntry.paidBy || 'mem_self');
      setSplitMode(editingEntry.splitMode || 'equal');
      setSplitBetween(editingEntry.splitBetween || []);
      setCustomSplits(editingEntry.customSplits || {});
    } else {
      const nextScope = defaultScope || 'personal';
      setScope(nextScope);
      const initialTrip =
        defaultTripId ||
        trips.find((t) => t.status === 'active')?.id ||
        trips[0]?.id ||
        '';
      setTripId(initialTrip);
      setTitle('');
      setAmount('');
      setCategory(getCategoriesForScope(nextScope)[0].id);
      setDate(todayISO());
      setPaymentMethod('upi');
      setRecurring(false);
      setNotes('');
      setReceiptImage('');
      const tObj = trips.find((t) => t.id === initialTrip);
      const memIds = tObj?.members?.map((m) => m.id) || ['mem_self'];
      setPaidBy(memIds[0]);
      setSplitMode(memIds.length > 1 ? 'equal' : 'personal');
      setSplitBetween(memIds);
      setCustomSplits({});
    }
  }, [open, editingEntry, defaultScope, defaultTripId, trips]);

  const handleReceipt = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Receipt image must be smaller than 2 MB.');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setReceiptImage(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  // Ensure valid category when scope switches
  const handleScopeChange = (nextScope) => {
    setScope(nextScope);
    const validCats = getCategoriesForScope(nextScope);
    if (!validCats.some((c) => c.id === category)) {
      setCategory(validCats[0].id);
    }
    if (nextScope === 'trip' && !tripId && trips[0]) {
      handleTripChange(trips[0].id);
    }
  };

  const handleTripChange = (nextTripId) => {
    setTripId(nextTripId);
    const tObj = trips.find((t) => t.id === nextTripId);
    const memIds = tObj?.members?.map((m) => m.id) || ['mem_self'];
    if (!memIds.includes(paidBy)) setPaidBy(memIds[0]);
    setSplitBetween(memIds);
    setCustomSplits({});
    if (memIds.length <= 1) setSplitMode('personal');
  };

  const toggleSplitMember = (memberId) => {
    setSplitBetween((prev) => {
      if (prev.includes(memberId)) {
        if (prev.length === 1) return prev; // Keep at least 1
        return prev.filter((id) => id !== memberId);
      }
      return [...prev, memberId];
    });
  };

  const customTotal = Object.values(customSplits).reduce((acc, v) => acc + (Number(v) || 0), 0);
  const numericAmount = Number(amount) || 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Please enter a description for this entry.');
      return;
    }
    if (!numericAmount || numericAmount <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }
    if (scope === 'trip') {
      if (!tripId) {
        setError('Please select a trip (or create one first in the Trips page).');
        return;
      }
      if (splitMode === 'custom' && Math.abs(customTotal - numericAmount) > 0.5) {
        setError(
          `Custom split total (${formatMoney(customTotal, currency)}) must match ${formatMoney(numericAmount, currency)}.`
        );
        return;
      }
    }

    const payload = {
      scope,
      tripId: scope === 'trip' ? tripId : null,
      title: title.trim(),
      amount: numericAmount,
      category,
      date,
      paymentMethod,
      recurring: scope === 'trip' ? false : recurring,
      notes: notes.trim(),
      receiptImage,
      paidBy: scope === 'trip' ? paidBy : null,
      splitMode: scope === 'trip' ? splitMode : null,
      splitBetween:
        scope === 'trip'
          ? splitMode === 'personal'
            ? [paidBy]
            : splitBetween.length > 0
              ? splitBetween
              : selectedTrip?.members?.map((m) => m.id) || ['mem_self']
          : [],
      customSplits: scope === 'trip' && splitMode === 'custom' ? customSplits : null,
    };

    setBusy(true);
    const result = editingEntry
      ? await updateExpense(editingEntry.id, payload)
      : await addExpense(payload);
    setBusy(false);
    if (result?.ok === false) {
      setError(result.error);
      return;
    }
    onClose();
  };

  const members = selectedTrip?.members || [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingEntry ? 'Edit Entry' : 'Add Expense or Income'}
      subtitle="Log a trip cost, personal spend, general household bill, or income."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Scope Switcher */}
        <div className="grid grid-cols-4 gap-2">
          {SCOPE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = scope === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleScopeChange(opt.id)}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl border text-xs font-bold transition-all ${
                  active
                    ? `${opt.activeClass} shadow-xs`
                    : 'border-line bg-white text-ink-muted hover:bg-canvas'
                }`}
              >
                <Icon className="w-4 h-4" />
                {opt.label}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="px-3.5 py-2.5 rounded-xl bg-danger-soft text-xs font-medium text-[#A22D2D]">
            {error}
          </div>
        )}

        {/* Trip Picker if Trip scope */}
        {scope === 'trip' && (
          <div>
            {trips.length === 0 ? (
              <div className="p-3.5 rounded-xl bg-amber-soft border border-amber/25 text-xs text-[#8A5410] font-medium">
                You haven&apos;t created a trip yet. Create a trip from the Trips page first, or
                record this under Personal / General.
              </div>
            ) : (
              <Select
                id="entry-trip"
                label="Select Trip"
                value={tripId}
                onChange={(e) => handleTripChange(e.target.value)}
              >
                {trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.members?.length || 1} traveler{(t.members?.length || 1) === 1 ? '' : 's'})
                  </option>
                ))}
              </Select>
            )}
          </div>
        )}

        <Input
          id="entry-title"
          label={scope === 'income' ? 'Income Source' : 'Title / Description'}
          placeholder={
            scope === 'trip'
              ? 'e.g. Cliffside lunch, cab to airport'
              : scope === 'income'
                ? 'e.g. Monthly Salary, Freelance project'
                : scope === 'general'
                  ? 'e.g. Electricity bill, Monthly groceries'
                  : 'e.g. Coffee, Running shoes'
          }
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            id="entry-amount"
            type="number"
            min="0.01"
            step="any"
            label={`Amount (${currency})`}
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <Input
            id="entry-date"
            type="date"
            label="Date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Select
            id="entry-cat"
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </Select>

          <Select
            id="entry-method"
            label="Payment Method"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </Select>
        </div>

        {/* Trip Split Section */}
        {scope === 'trip' && selectedTrip && members.length > 0 && (
          <div className="p-4 rounded-xl bg-canvas border border-line space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                id="entry-paidby"
                label="Paid By"
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} {m.isSelf ? '(you)' : ''}
                  </option>
                ))}
              </Select>

              <Select
                id="entry-splitmode"
                label="How to Split"
                value={splitMode}
                onChange={(e) => setSplitMode(e.target.value)}
              >
                {members.length > 1 && <option value="equal">Split Equally</option>}
                {members.length > 1 && <option value="custom">Custom Exact Amounts</option>}
                <option value="personal">Personal Only (no split)</option>
              </Select>
            </div>

            {splitMode === 'equal' && members.length > 1 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-ink-muted">
                  <span>Split between</span>
                  {numericAmount > 0 && splitBetween.length > 0 && (
                    <span className="font-mono text-pine">
                      {formatMoney(numericAmount / splitBetween.length, currency)} / person
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {members.map((m) => {
                    const checked = splitBetween.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleSplitMember(m.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all ${
                          checked
                            ? 'bg-pine border-pine text-ink'
                            : 'bg-white border-line text-ink-muted hover:border-pine'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                        {m.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {splitMode === 'custom' && members.length > 1 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-ink-muted">Enter each person&apos;s exact share</span>
                  <span
                    className={`font-mono ${
                      Math.abs(customTotal - numericAmount) < 0.5
                        ? 'text-pine'
                        : 'text-danger'
                    }`}
                  >
                    {formatMoney(customTotal, currency)} / {formatMoney(numericAmount, currency)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {members.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center gap-2 bg-white border border-line rounded-xl px-3 py-1.5"
                    >
                      <span className="text-xs font-semibold text-ink truncate flex-1">
                        {m.name}
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="0"
                        value={customSplits[m.id] ?? ''}
                        onChange={(e) =>
                          setCustomSplits((prev) => ({
                            ...prev,
                            [m.id]: e.target.value,
                          }))
                        }
                        className="w-20 text-right font-mono text-xs text-ink focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {scope !== 'trip' && (
          <label className="flex items-center gap-2.5 text-xs font-medium text-ink-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={recurring}
              onChange={(e) => setRecurring(e.target.checked)}
              className="w-4 h-4 rounded accent-pine"
            />
            Recurring monthly {scope === 'income' ? 'income' : 'expense'} (rent, salary, subscriptions)
          </label>
        )}

        <div className="space-y-1.5">
          <label htmlFor="entry-notes" className="block text-xs font-semibold text-ink">
            Notes (optional)
          </label>
          <input
            id="entry-notes"
            type="text"
            placeholder="Receipt detail, merchant, or memo"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-sm text-ink placeholder:text-ink-soft focus:outline-none focus:ring-2 focus:ring-pine/25 focus:border-pine"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-ink">Receipt image (optional)</label>
          <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-line-strong cursor-pointer hover:bg-canvas">
            <Upload className="w-4 h-4 text-pine" />
            <span className="text-xs text-ink-muted">{receiptImage ? 'Replace receipt image' : 'Upload JPG or PNG (max 2 MB)'}</span>
            <input type="file" accept="image/png,image/jpeg" onChange={handleReceipt} className="hidden" />
          </label>
          {receiptImage && (
            <div className="flex items-center gap-3">
              <img src={receiptImage} alt="Receipt preview" className="w-16 h-16 object-cover rounded-lg border border-line" />
              <button type="button" onClick={() => setReceiptImage('')} className="text-xs font-semibold text-danger">
                Remove receipt
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-line">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant={scope === 'trip' ? 'terra' : 'primary'}
            disabled={busy || (scope === 'trip' && trips.length === 0)}
          >
            {busy ? 'Saving...' : editingEntry ? 'Save Changes' : 'Add Entry'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
