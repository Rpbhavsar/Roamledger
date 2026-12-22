import React, { useRef, useState } from 'react';
import {
  Copy,
  Check,
  Download,
  Upload,
  FileSpreadsheet,
  KeyRound,
  Trash2,
  Sparkles,
  LogOut,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AVATAR_COLORS, CURRENCIES } from '../utils/constants';
import { formatDate } from '../utils/format';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Input,
  Select,
} from '../components/ui/Primitives';

export default function ProfilePage() {
  const {
    accounts,
    activeAccount,
    userData,
    updateProfile,
    changePassword,
    exportBackupJson,
    importBackupJson,
    exportExpensesCsv,
    loadSampleDataIntoAccount,
    clearAllAccountData,
    quickLoginSavedAccount,
    deleteAccount,
    logout,
    notify,
  } = useApp();

  const fileInputRef = useRef(null);

  const [copied, setCopied] = useState(false);
  const [name, setName] = useState(activeAccount?.name || '');
  const [handle, setHandle] = useState(activeAccount?.handle || '');
  const [email, setEmail] = useState(activeAccount?.email || '');
  const [currencyCode, setCurrencyCode] = useState(activeAccount?.currency || 'INR');
  const [avatarColor, setAvatarColor] = useState(activeAccount?.avatarColor || 'pine');
  const [profileErr, setProfileErr] = useState('');

  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwErr, setPwErr] = useState('');

  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(false);

  const copyId = async () => {
    const text = `${activeAccount?.travelerCode} (@${activeAccount?.handle})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      notify('Traveler ID copied to clipboard');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      notify(text, 'info');
    }
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setProfileErr('');
    const res = updateProfile({ name, handle, email, currency: currencyCode, avatarColor });
    if (!res.ok) setProfileErr(res.error);
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwErr('');
    const res = await changePassword({ currentPassword: curPw, newPassword: newPw });
    if (!res.ok) {
      setPwErr(res.error);
    } else {
      setCurPw('');
      setNewPw('');
    }
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importBackupJson(String(reader.result || ''), { autoSignIn: true });
      if (!res.ok) notify(res.error, 'error');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const palette = AVATAR_COLORS.find((c) => c.id === activeAccount?.avatarColor) || AVATAR_COLORS[0];

  return (
    <div className="space-y-6 animate-fade">
      {/* Digital Traveler ID Card */}
      <div className="rounded-2xl bg-ink text-white p-6 sm:p-8 relative overflow-hidden shadow-lg">
        <div
          className="pointer-events-none absolute -right-24 -top-24 w-72 h-72 rounded-full opacity-30 blur-3xl"
          style={{ background: `radial-gradient(circle, ${palette.bg}, transparent 70%)` }}
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Avatar name={activeAccount?.name} colorId={activeAccount?.avatarColor} size="xl" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-2xl font-extrabold tracking-tight">{activeAccount?.name}</h2>
                <Badge bg="rgba(92,201,167,0.18)" color="#6FE0BD">
                  <ShieldCheck className="w-3 h-3" />
                  Saved ID
                </Badge>
              </div>
              <div className="flex items-center gap-2 mt-1 text-sm font-mono text-white/80">
                <span>@{activeAccount?.handle}</span>
                <span className="text-white/30">·</span>
                <span className="text-[#6FE0BD] font-semibold">{activeAccount?.travelerCode}</span>
                <button
                  onClick={copyId}
                  className="p-1 rounded-md hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                  title="Copy Traveler ID"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#6FE0BD]" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div className="text-xs text-white/50 mt-1">
                {activeAccount?.email || 'No email linked'} · Member since{' '}
                {formatDate(activeAccount?.createdAt, 'full')}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-6 shrink-0">
            <div>
              <div className="text-[11px] text-white/50 uppercase tracking-wider">Trips</div>
              <div className="text-xl font-extrabold font-mono mt-0.5">
                {userData.trips?.length || 0}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-white/50 uppercase tracking-wider">Entries</div>
              <div className="text-xl font-extrabold font-mono mt-0.5">
                {userData.expenses?.length || 0}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-white/50 uppercase tracking-wider">Currency</div>
              <div className="text-xl font-extrabold font-mono mt-0.5">
                {activeAccount?.currency}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Save & Backup Controls */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-extrabold text-ink">Save, Export &amp; Restore My ID</h3>
            <p className="text-xs text-ink-muted">
              Your Traveler ID is automatically saved in this browser. Download a JSON backup to save it permanently or move it to another device.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Button onClick={exportBackupJson} className="w-full">
            <Download className="w-4 h-4" />
            Save ID Backup (.json)
          </Button>
          <Button variant="secondary" onClick={() => fileInputRef.current?.click()} className="w-full">
            <Upload className="w-4 h-4 text-pine" />
            Restore Backup (.json)
          </Button>
          <Button
            variant="secondary"
            onClick={() => exportExpensesCsv(userData.expenses, `${activeAccount?.handle}-ledger`)}
            className="w-full"
            disabled={(userData.expenses || []).length === 0}
          >
            <FileSpreadsheet className="w-4 h-4 text-terra" />
            Export Ledger (.csv)
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImport}
            className="hidden"
          />
        </div>
      </Card>

      {/* Edit Profile & Security */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <h3 className="text-base font-extrabold text-ink mb-4">Edit Profile &amp; Preferences</h3>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            {profileErr && (
              <div className="px-3 py-2 rounded-xl bg-danger-soft text-xs font-medium text-[#A22D2D]">
                {profileErr}
              </div>
            )}
            <Input
              id="prof-name"
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                id="prof-handle"
                label="ID Handle"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                required
              />
              <Select
                id="prof-currency"
                label="Default Currency"
                value={currencyCode}
                onChange={(e) => setCurrencyCode(e.target.value)}
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.symbol} {c.code} — {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <Input
              id="prof-email"
              type="email"
              label="Email (optional)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-ink">ID Badge Color</span>
              <div className="flex items-center gap-2">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setAvatarColor(c.id)}
                    className={`w-7 h-7 rounded-full transition-transform ${
                      avatarColor === c.id ? 'ring-2 ring-offset-2 ring-ink scale-105' : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.bg }}
                  />
                ))}
              </div>
            </div>
            <Button type="submit">Save Profile Changes</Button>
          </form>
        </Card>

        <div className="space-y-5">
          <Card>
            <h3 className="text-base font-extrabold text-ink mb-4 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-pine" />
              Change Password
            </h3>
            <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
              {pwErr && (
                <div className="px-3 py-2 rounded-xl bg-danger-soft text-xs font-medium text-[#A22D2D]">
                  {pwErr}
                </div>
              )}
              <Input
                id="pw-cur"
                type="password"
                label="Current Password"
                value={curPw}
                onChange={(e) => setCurPw(e.target.value)}
                required
              />
              <Input
                id="pw-new"
                type="password"
                label="New Password"
                placeholder="At least 4 characters"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                required
              />
              <Button type="submit" variant="secondary">
                Update Password
              </Button>
            </form>
          </Card>

          <Card>
            <h3 className="text-sm font-extrabold text-ink mb-3">
              Saved IDs on This Device ({accounts.length})
            </h3>
            <div className="space-y-2 mb-4">
              {accounts.map((a) => {
                const isCurrent = a.id === activeAccount?.id;
                return (
                  <div
                    key={a.id}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border ${
                      isCurrent ? 'border-pine bg-pine-soft/50' : 'border-line bg-canvas'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={a.name} colorId={a.avatarColor} size="xs" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-ink truncate">{a.name}</div>
                        <div className="text-[10px] font-mono text-ink-muted truncate">
                          @{a.handle} · {a.travelerCode}
                        </div>
                      </div>
                    </div>
                    {isCurrent ? (
                      <Badge bg="#0F6E56" color="#FFFFFF">
                        Active
                      </Badge>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => quickLoginSavedAccount(a.id, true)}
                      >
                        Switch
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>

            <Button variant="ghost" size="sm" onClick={logout} className="w-full">
              <LogOut className="w-3.5 h-3.5" />
              Sign Out &amp; Create Another ID
            </Button>
          </Card>
        </div>
      </div>

      {/* Data Tools */}
      <Card>
        <h3 className="text-sm font-extrabold text-ink mb-1">Data Management</h3>
        <p className="text-xs text-ink-muted mb-4">
          Populate example records, clear this ledger, or remove this saved ID from your device.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="secondary" size="sm" onClick={loadSampleDataIntoAccount}>
            <Sparkles className="w-3.5 h-3.5 text-terra" />
            Load Sample Data
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setConfirmClear(true)}>
            <RotateCcw className="w-3.5 h-3.5" />
            Clear Trips &amp; Expenses
          </Button>
          <Button variant="dangerSoft" size="sm" onClick={() => setConfirmDeleteId(true)}>
            <Trash2 className="w-3.5 h-3.5" />
            Delete This Saved ID
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear all trips & expenses?"
        message="This keeps your Traveler ID saved, but removes every trip, expense, and settlement inside it. Export a backup first if you want to keep a copy."
        confirmLabel="Clear Data"
        onConfirm={clearAllAccountData}
      />
      <ConfirmDialog
        open={confirmDeleteId}
        onClose={() => setConfirmDeleteId(false)}
        title="Delete this Traveler ID?"
        message={`This permanently removes @${activeAccount?.handle} and all saved trips/expenses from this browser.`}
        confirmLabel="Delete ID"
        onConfirm={() => deleteAccount(activeAccount?.id)}
      />
    </div>
  );
}
