import React, { useEffect, useState } from 'react';
import { Plus, Upload, X, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTripDisplayStatus, TRIP_ACCENTS, TRIP_STATUSES } from '../../utils/constants';
import { generateUid } from '../../utils/crypto';
import { formatMoney, todayISO } from '../../utils/format';
import { Button, Input, Modal, Select } from '../ui/Primitives';

export default function TripModal({ open, onClose, editingTrip = null }) {
  const { accounts, activeAccount, addTrip, updateTrip, currency } = useApp();
  const selfName = activeAccount?.name?.trim().split(/\s+/)[0] || 'You';

  const [name, setName] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState(todayISO());
  const [endDate, setEndDate] = useState(todayISO());
  const [budget, setBudget] = useState('');
  const [status, setStatus] = useState('ongoing');
  const [accent, setAccent] = useState('terra');
  const [notes, setNotes] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [members, setMembers] = useState([{ id: 'mem_self', name: selfName, isSelf: true }]);
  const [linkedAccountIds, setLinkedAccountIds] = useState([]);
  const [newMember, setNewMember] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const otherAccounts = accounts.filter((account) => account.id !== activeAccount?.id);
  const selectedAccountMembers = otherAccounts.filter((account) =>
    linkedAccountIds.includes(account.id)
  );
  const manualMembers = members.filter((member) => !member.accountId && !member.isSelf);
  const travelerCount = 1 + selectedAccountMembers.length + manualMembers.length;
  const budgetChange =
    editingTrip && Number(budget) > 0
      ? Number(budget) - (Number(editingTrip.budget) || 0)
      : 0;

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingTrip) {
      setName(editingTrip.name || '');
      setDestination(editingTrip.destination || '');
      setStartDate(editingTrip.startDate || todayISO());
      setEndDate(editingTrip.endDate || editingTrip.startDate || todayISO());
      setBudget(editingTrip.budget ? String(editingTrip.budget) : '');
      setStatus(getTripDisplayStatus(editingTrip));
      setAccent(editingTrip.accent || 'terra');
      setNotes(editingTrip.notes || '');
      setCoverImage(editingTrip.coverImage || '');
      setMembers(
        editingTrip.members?.length > 0
          ? editingTrip.members
          : [{ id: 'mem_self', name: selfName, isSelf: true }]
      );
      setLinkedAccountIds(
        (editingTrip.accountIds || []).filter((id) => id !== activeAccount?.id)
      );
    } else {
      setName('');
      setDestination('');
      setStartDate(todayISO());
      setEndDate(todayISO());
      setBudget('');
      setStatus('ongoing');
      setAccent('terra');
      setNotes('');
      setCoverImage('');
      setMembers([{ id: 'mem_self', name: selfName, isSelf: true }]);
      setLinkedAccountIds([]);
    }
    setNewMember('');
  }, [open, editingTrip, selfName, activeAccount?.id]);

  const handleCoverImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Cover image must be smaller than 2 MB.');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setCoverImage(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleAddMember = () => {
    const clean = newMember.trim();
    if (!clean) return;
    if (members.some((m) => m.name.toLowerCase() === clean.toLowerCase())) {
      setNewMember('');
      return;
    }
    setMembers((prev) => [...prev, { id: generateUid('mem'), name: clean, isSelf: false }]);
    setNewMember('');
  };

  const handleRemoveMember = (id) => {
    setMembers((prev) => prev.filter((m) => m.id !== id || m.isSelf));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a trip name.');
      return;
    }
    if (endDate && startDate && endDate < startDate) {
      setError('End date cannot be before the start date.');
      return;
    }
    const accountIds = [
      activeAccount.id,
      ...linkedAccountIds.filter((id) =>
        accounts.some((account) => account.id === id && account.id !== activeAccount.id)
      ),
    ];
    const accountMembers = accounts
      .filter((account) => accountIds.includes(account.id))
      .map((account) => ({
        id: `acct_${account.id}`,
        accountId: account.id,
        name: account.name,
        isSelf: account.id === activeAccount.id,
      }));
    const payload = {
      name: name.trim(),
      destination: destination.trim(),
      startDate,
      endDate,
      budget: Number(budget) || 0,
      status,
      accent,
      notes: notes.trim(),
      coverImage,
      accountIds,
      members: [...accountMembers, ...manualMembers],
    };
    setBusy(true);
    const result = editingTrip
      ? await updateTrip(editingTrip.id, payload)
      : await addTrip(payload);
    setBusy(false);
    if (result?.ok === false) {
      setError(result.error);
      return;
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTrip ? 'Edit Trip' : 'Create New Trip'}
      subtitle="Add destination, budget, and travel companions to split expenses."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="px-3.5 py-2.5 rounded-xl bg-danger-soft text-xs font-medium text-[#A22D2D]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            id="trip-name"
            label="Trip Name"
            placeholder="e.g. Manali Winter Retreat"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            id="trip-dest"
            label="Destination"
            placeholder="e.g. Himachal Pradesh"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            id="trip-start"
            type="date"
            label="Start Date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            id="trip-end"
            type="date"
            label="End Date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            id="trip-budget"
            type="number"
            min="0"
            step="any"
            label={`Trip Budget (${currency})`}
            placeholder="25000"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            hint={
              editingTrip && budgetChange !== 0
                ? budgetChange > 0
                  ? `Budget increase: +${formatMoney(budgetChange, currency)}`
                  : `Budget decrease: ${formatMoney(budgetChange, currency)}`
                : undefined
            }
          />
          <Select
            id="trip-status"
            label="Trip Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {TRIP_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>

        {/* Accent Color */}
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-ink">Card Accent</span>
          <div className="flex items-center gap-2.5">
            {TRIP_ACCENTS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setAccent(a.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                  accent === a.id
                    ? 'border-ink bg-canvas text-ink'
                    : 'border-line text-ink-muted hover:border-line-strong'
                }`}
              >
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: a.color }} />
                {a.label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-ink">Trip Cover (optional)</label>
            <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-line-strong cursor-pointer hover:bg-canvas">
              <Upload className="w-4 h-4 text-pine" />
              <span className="text-xs text-ink-muted">
                {coverImage ? 'Replace cover image' : 'Upload JPG or PNG (max 2 MB)'}
              </span>
              <input type="file" accept="image/png,image/jpeg" onChange={handleCoverImage} className="hidden" />
            </label>
            {coverImage && (
              <div className="relative overflow-hidden rounded-xl border border-line h-28">
                <img src={coverImage} alt="Trip cover preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setCoverImage('')}
                  className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-white/90 text-[11px] font-semibold text-danger"
                >
                  Remove
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Companions / Members */}
        <div className="space-y-2 p-4 rounded-xl bg-canvas border border-line">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            <Users className="w-3.5 h-3.5 text-pine" />
            Travelers ({travelerCount})
            <span className="text-[11px] font-normal text-ink-soft">
              Leave solo or add friends for bill splitting
            </span>
          </div>

          {accounts.length > 1 && (
            <div className="space-y-2 p-4 rounded-xl border border-pine/20 bg-pine-soft/40">
              <div className="text-xs font-semibold text-ink">
                Share with multiple saved IDs
              </div>
              <p className="text-[11px] text-ink-muted">
                Selected IDs will see the same trip, expenses, and settlement ledger on this browser.
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-pine">
                  {linkedAccountIds.length} of {otherAccounts.length} selected
                </span>
                <div className="flex items-center gap-2">
                  {linkedAccountIds.length < otherAccounts.length && (
                    <button
                      type="button"
                      onClick={() =>
                        setLinkedAccountIds(otherAccounts.map((account) => account.id))
                      }
                      className="text-[11px] font-semibold text-pine hover:underline"
                    >
                      Select all
                    </button>
                  )}
                  {linkedAccountIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setLinkedAccountIds([])}
                      className="text-[11px] font-semibold text-ink-muted hover:text-ink"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {otherAccounts.map((account) => {
                    const selected = linkedAccountIds.includes(account.id);
                    return (
                      <button
                        key={account.id}
                        type="button"
                        onClick={() =>
                          setLinkedAccountIds((prev) =>
                            selected
                              ? prev.filter((id) => id !== account.id)
                              : [...prev, account.id]
                          )
                        }
                        className={`px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors ${
                          selected
                            ? 'bg-pine border-pine text-ink'
                            : 'bg-white border-line text-ink-muted hover:border-pine'
                        }`}
                      >
                        @{account.handle} · {account.name}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {selectedAccountMembers.map((account) => (
              <span
                key={account.id}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pine-soft border border-pine/20 text-xs font-semibold text-pine"
              >
                {account.name}
                <span className="text-[10px] opacity-70">@{account.handle}</span>
              </span>
            ))}
            {members.map((m) => (
              <span
                key={m.id}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-line text-xs font-semibold text-ink"
              >
                {m.name}
                {m.isSelf && <span className="text-[10px] text-pine">(you)</span>}
                {!m.isSelf && (
                  <button
                    type="button"
                    onClick={() => handleRemoveMember(m.id)}
                    className="text-ink-soft hover:text-danger transition-colors"
                    aria-label={`Remove ${m.name}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              placeholder="Add companion name (e.g. Aarav)"
              value={newMember}
              onChange={(e) => setNewMember(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddMember();
                }
              }}
              className="flex-1 rounded-xl border border-line bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-pine/25 focus:border-pine"
            />
            <Button type="button" variant="secondary" size="sm" onClick={handleAddMember}>
              <Plus className="w-3.5 h-3.5" />
              Add
            </Button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="trip-notes" className="block text-xs font-semibold text-ink">
            Notes (optional)
          </label>
          <textarea
            id="trip-notes"
            rows={2}
            placeholder="Flight refs, hotel address, or itinerary notes..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-sm text-ink placeholder:text-ink-soft focus:outline-none focus:ring-2 focus:ring-pine/25 focus:border-pine resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-line">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="terra" disabled={busy}>
            {busy ? 'Saving...' : editingTrip ? 'Save Changes' : 'Create Trip'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
