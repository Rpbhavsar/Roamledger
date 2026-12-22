import React, { useRef, useState } from 'react';
import {
  Compass,
  ShieldCheck,
  Wallet,
  Split,
  Upload,
  Sparkles,
  Trash2,
  ArrowRight,
  KeyRound,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AVATAR_COLORS, CURRENCIES } from '../../utils/constants';
import { Avatar, Button, Input, Select } from '../ui/Primitives';

export default function AuthScreen({ initialMode = null }) {
  const {
    accounts,
    registerAccount,
    loginAccount,
    quickLoginSavedAccount,
    loginDemoAccount,
    deleteAccount,
    importBackupJson,
  } = useApp();

  const [mode, setMode] = useState(
    initialMode || (accounts.length > 0 ? 'login' : 'register')
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef(null);

  // Register form state
  const [regName, setRegName] = useState('');
  const [regHandle, setRegHandle] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regCurrency, setRegCurrency] = useState('INR');
  const [regAvatar, setRegAvatar] = useState('pine');
  const [regRemember, setRegRemember] = useState(true);
  const [regSample, setRegSample] = useState(true);

  // Login form state
  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginRemember, setLoginRemember] = useState(true);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res = await registerAccount({
      name: regName,
      handle: regHandle,
      email: regEmail,
      password: regPassword,
      currency: regCurrency,
      avatarColor: regAvatar,
      loadSample: regSample,
      remember: regRemember,
    });
    setBusy(false);
    if (!res.ok) setError(res.error);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res = await loginAccount({
      identifier: loginId,
      password: loginPassword,
      remember: loginRemember,
    });
    setBusy(false);
    if (!res.ok) setError(res.error);
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importBackupJson(String(reader.result || ''), { autoSignIn: true });
      if (!res.ok) setError(res.error);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const suggestHandle = (fullName) => {
    setRegName(fullName);
    if (!regHandle) {
      const auto = fullName
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .join('.');
      if (auto) setRegHandle(auto);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col lg:flex-row">
      {/* Left Brand / Editorial Panel */}
      <div
        className="relative lg:w-[46%] bg-ink text-white px-8 py-10 lg:px-14 lg:py-14 flex flex-col justify-between overflow-hidden"
        style={{
          backgroundImage:
            "linear-gradient(180deg, rgba(23,23,19,.48), rgba(23,23,19,.92)), url('https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1600&q=85')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #0F6E56, transparent 70%)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-28 -left-20 w-80 h-80 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #C85A32, transparent 70%)' }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-pine flex items-center justify-center shadow-lg shadow-pine/30">
            <Compass className="w-5 h-5 text-ink" />
          </div>
          <div>
            <div className="text-lg font-extrabold tracking-tight leading-none">RoamLedger</div>
            <div className="text-[11px] text-white/60 tracking-wide mt-0.5">
              Trip &amp; Personal Expense Studio
            </div>
          </div>
        </div>

        <div className="relative z-10 my-12 lg:my-0 max-w-md">
          <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-pine mb-4">
            Every journey has a story
          </div>
          <h1 className="editorial-display text-4xl sm:text-6xl font-extrabold leading-[0.92]">
            Your life,{' '}
            <span className="text-pine">in motion.</span>
          </h1>
          <p className="text-sm sm:text-base text-white/70 mt-4 leading-relaxed">
            One expressive ledger for trips, everyday spending, shared moments, and the plans
            still ahead.
          </p>

          <div className="mt-8 space-y-4">
            {[
              {
                icon: ShieldCheck,
                title: 'Personal Saved Traveler ID',
                desc: 'Unique RL code, custom @handle, hashed password, and downloadable JSON backup.',
              },
              {
                icon: Split,
                title: 'Smart Trip Splits & Settlements',
                desc: 'Split equally, custom, or solo — automatically computes who owes whom.',
              },
              {
                icon: Wallet,
                title: 'Personal & General Budgets',
                desc: 'Track everyday life, rent, groceries, income, and monthly spending caps.',
              },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0 text-[#5CC9A7]">
                  <item.icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{item.title}</div>
                  <div className="text-xs text-white/60 mt-0.5 leading-relaxed">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-[11px] text-white/45 pt-4 border-t border-white/10">
          <span>Stored privately in your browser</span>
          <span>Offline-ready · Exportable JSON &amp; CSV</span>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-md space-y-6">
          {/* Saved IDs Quick Switcher */}
          {accounts.length > 0 && (
            <div className="bg-white border border-line rounded-2xl p-4 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Saved IDs on this device ({accounts.length})
                </span>
                <span className="text-[11px] text-ink-soft">Click to resume</span>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {accounts.map((acct) => (
                  <div
                    key={acct.id}
                    className="group flex items-center gap-3 p-2.5 rounded-xl border border-line hover:border-pine hover:bg-pine-soft/40 transition-all"
                  >
                    <button
                      type="button"
                      onClick={async () => {
                        setError('');
                        const res = await quickLoginSavedAccount(acct.id, true);
                        if (!res.ok) setError(res.error);
                      }}
                      className="flex-1 flex items-center gap-3 text-left min-w-0"
                    >
                      <Avatar name={acct.name} colorId={acct.avatarColor} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-ink truncate">
                            {acct.name}
                          </span>
                          {acct.isDemo && (
                            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-terra-soft text-terra">
                              Demo
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-ink-muted font-mono truncate">
                          @{acct.handle} · {acct.travelerCode}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-ink-soft group-hover:text-pine shrink-0 transition-colors" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAccount(acct.id)}
                      className="p-1.5 rounded-lg text-ink-soft hover:text-danger hover:bg-danger-soft transition-colors"
                      title="Remove saved ID from this device"
                      aria-label={`Remove ${acct.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Main Auth Card */}
          <div className="bg-white border border-line rounded-[28px] p-6 sm:p-7 shadow-[0_18px_55px_rgba(23,23,19,0.09)]">
            <div className="grid grid-cols-2 p-1 rounded-xl bg-surface-alt mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                  mode === 'register'
                    ? 'bg-white text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                Create ID
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                  mode === 'login'
                    ? 'bg-white text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <KeyRound className="w-4 h-4" />
                Sign In
              </button>
            </div>

            {error && (
              <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-danger-soft border border-danger/20 text-xs font-medium text-[#A22D2D]">
                {error}
              </div>
            )}

            {mode === 'register' ? (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <h2 className="text-xl font-extrabold text-ink">Create your Traveler ID</h2>
                  <p className="text-xs text-ink-muted mt-1">
                    Get a unique saved ID to track trips, splits, and daily expenses.
                  </p>
                </div>

                <Input
                  id="reg-name"
                  label="Full Name"
                  placeholder="e.g. Ronit Bhavsar"
                  value={regName}
                  onChange={(e) => suggestHandle(e.target.value)}
                  required
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    id="reg-handle"
                    label="Custom ID Handle"
                    placeholder="ronit.travels"
                    value={regHandle}
                    onChange={(e) => setRegHandle(e.target.value)}
                    hint="Shown as @handle"
                    required
                  />
                  <Select
                    id="reg-currency"
                    label="Default Currency"
                    value={regCurrency}
                    onChange={(e) => setRegCurrency(e.target.value)}
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.symbol} {c.code} — {c.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <Input
                  id="reg-email"
                  type="email"
                  label="Email"
                  placeholder="you@example.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  required
                />

                <Input
                  id="reg-password"
                  type="password"
                  label="Create Password"
                  placeholder="At least 4 characters"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  required
                />

                {/* Avatar Color Picker */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-ink">ID Badge Color</span>
                  <div className="flex items-center gap-2">
                    {AVATAR_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setRegAvatar(c.id)}
                        className={`w-7 h-7 rounded-full transition-transform ${
                          regAvatar === c.id ? 'ring-2 ring-offset-2 ring-ink scale-105' : 'opacity-80 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: c.bg }}
                        title={c.label}
                        aria-label={`Select ${c.label} color`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <label className="flex items-center gap-2.5 text-xs text-ink-muted cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={regRemember}
                      onChange={(e) => setRegRemember(e.target.checked)}
                      className="w-4 h-4 rounded accent-pine"
                    />
                    Keep my ID saved &amp; signed in on this browser
                  </label>
                  <label className="flex items-center gap-2.5 text-xs text-ink-muted cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={regSample}
                      onChange={(e) => setRegSample(e.target.checked)}
                      className="w-4 h-4 rounded accent-pine"
                    />
                    Preload sample trip &amp; personal expense entries
                  </label>
                </div>

                <Button type="submit" size="lg" className="w-full" disabled={busy}>
                  {busy ? 'Creating your ID...' : 'Create & Save My ID'}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <h2 className="text-xl font-extrabold text-ink">Welcome back</h2>
                  <p className="text-xs text-ink-muted mt-1">
                    Sign in with your registered email address.
                  </p>
                </div>

                <Input
                  id="login-id"
                  label="Email"
                  placeholder="you@example.com"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  required
                />

                <Input
                  id="login-password"
                  type="password"
                  label="Password"
                  placeholder="Enter your password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />

                <label className="flex items-center gap-2.5 text-xs text-ink-muted cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={loginRemember}
                    onChange={(e) => setLoginRemember(e.target.checked)}
                    className="w-4 h-4 rounded accent-pine"
                  />
                  Keep my session saved on this device
                </label>

                <Button type="submit" size="lg" className="w-full" disabled={busy}>
                  {busy ? 'Signing in...' : 'Sign In to My Ledger'}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </form>
            )}

            <div className="mt-5 pt-5 border-t border-line grid grid-cols-2 gap-2.5">
              <Button variant="secondary" size="sm" onClick={loginDemoAccount}>
                <Sparkles className="w-3.5 h-3.5 text-terra" />
                Try Demo ID
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-3.5 h-3.5 text-pine" />
                Restore Backup
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
