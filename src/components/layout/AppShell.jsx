import React, { useEffect, useState } from 'react';
import {
  Compass,
  LayoutDashboard,
  Plane,
  Wallet,
  PieChart,
  Target,
  Plus,
  LogOut,
  Menu,
  X,
  Download,
  UsersRound,
  FileText,
  PiggyBank,
  CalendarDays,
  Settings,
  ShieldCheck,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Avatar, Button } from '../ui/Primitives';
import { getTripDisplayStatus } from '../../utils/constants';
import { formatMoney, getMonthKey } from '../../utils/format';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'expenses', label: 'Transactions', shortLabel: 'Transactions', icon: Wallet },
  { id: 'trips', label: 'My Trips', shortLabel: 'Trips', icon: Plane },
  { id: 'budgets', label: 'Budgets', icon: Target },
  { id: 'split', label: 'Split Expenses', shortLabel: 'Split', icon: UsersRound },
  { id: 'analytics', label: 'Analytics', icon: PieChart },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'savings', label: 'Savings Goals', shortLabel: 'Savings', icon: PiggyBank },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'admin', label: 'Admin', icon: ShieldCheck },
];

export const NAV_GROUPS = [
  { label: 'Overview', items: [NAV_ITEMS[0]] },
  {
    label: 'Money',
    items: [NAV_ITEMS[1], NAV_ITEMS[3], NAV_ITEMS[5], NAV_ITEMS[6]],
  },
  { label: 'Travel', items: [NAV_ITEMS[2]] },
  {
    label: 'Plan & Share',
    items: [NAV_ITEMS[4], NAV_ITEMS[7], NAV_ITEMS[8]],
  },
  { label: 'Workspace', items: [NAV_ITEMS[9]] },
  { label: 'Admin', items: [NAV_ITEMS[10]] },
];

export default function AppShell({
  activeTab,
  onTabChange,
  onOpenAddEntry,
  pageTitle,
  pageSubtitle,
  headerActions,
  children,
}) {
  const { activeAccount, userData, currency, logout, exportBackupJson } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem('roamledger_sidebar_collapsed') === 'true'
  );
  const visibleNavGroups =
    activeAccount?.role === 'admin'
      ? NAV_GROUPS
      : NAV_GROUPS.filter((group) => group.label !== 'Admin');

  useEffect(() => {
    localStorage.setItem(
      'roamledger_sidebar_collapsed',
      sidebarCollapsed ? 'true' : 'false'
    );
  }, [sidebarCollapsed]);

  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthSpent = (userData.expenses || [])
    .filter(
      (entry) =>
        entry.scope !== 'income' &&
        entry.scope !== 'trip' &&
        getMonthKey(entry.date) === currentMonth
    )
    .reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0);
  const monthlyBudget = Number(userData.budgets?.monthlyOverall) || 0;
  const budgetPct = monthlyBudget > 0 ? Math.round((monthSpent / monthlyBudget) * 100) : 0;
  const notifications = [];
  if (userData.preferences?.budgetAlerts !== false && budgetPct >= 80) {
    notifications.push({
      id: 'budget',
      title: budgetPct > 100 ? 'Budget exceeded' : 'Budget warning',
      description: `${budgetPct}% of your monthly limit has been used (${formatMoney(monthSpent, currency)}).`,
    });
  }
  (userData.trips || [])
    .filter((trip) => getTripDisplayStatus(trip) === 'upcoming')
    .slice(0, 2)
    .forEach((trip) => {
      notifications.push({
        id: `trip-${trip.id}`,
        title: 'Upcoming trip',
        description: `${trip.name} is in your planning list.`,
      });
    });

  const handleNav = (id) => {
    onTabChange(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 bg-ink border-r border-white/10 z-30 transition-[width] duration-300 ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-72'
        }`}
      >
        {/* Brand */}
        <div
          className={`py-5 flex items-center border-b border-white/10 ${
            sidebarCollapsed ? 'px-4 justify-center' : 'px-6 gap-3'
          }`}
        >
          <div className="w-10 h-10 rounded-2xl bg-pine flex items-center justify-center shadow-sm shadow-pine/25">
            <Compass className="w-5 h-5 text-ink" />
          </div>
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <div className="text-base font-extrabold tracking-tight text-white leading-none">
                RoamLedger
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-white/45 mt-1">
                Trip &amp; Personal
              </div>
            </div>
          )}
        </div>

        <div className={`px-4 pt-3 ${sidebarCollapsed ? 'flex justify-center' : ''}`}>
          <button
            onClick={() => setSidebarCollapsed((value) => !value)}
            className="p-2 rounded-xl text-white/45 hover:text-white hover:bg-white/10 transition-colors"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Primary CTA */}
        <div className={`px-4 pt-3 pb-3 ${sidebarCollapsed ? 'flex justify-center' : ''}`}>
          {sidebarCollapsed ? (
            <Button size="icon" onClick={() => onOpenAddEntry()} title="Add Entry">
              <Plus className="w-4 h-4" />
            </Button>
          ) : (
            <Button className="w-full" onClick={() => onOpenAddEntry()}>
              <Plus className="w-4 h-4" />
              Add Entry
            </Button>
          )}
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-4 py-2 space-y-4 overflow-y-auto">
          {visibleNavGroups.map((group) => (
            <div key={group.label}>
              {!sidebarCollapsed && (
                <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-soft">
                  {group.label}
                </div>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNav(item.id)}
                      className={`relative w-full flex items-center rounded-xl text-sm font-semibold transition-all ${
                        sidebarCollapsed
                          ? 'justify-center px-2 py-3'
                          : 'gap-3 px-3.5 py-2.5'
                      } ${
                        active
                          ? 'bg-pine text-ink shadow-sm shadow-pine/20'
                          : 'text-white/55 hover:bg-white/10 hover:text-white'
                      }`}
                      title={sidebarCollapsed ? item.label : undefined}
                      aria-label={item.label}
                    >
                      {active && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-pine" />
                      )}
                      <Icon className="w-4 h-4 shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Saved Traveler ID Footer Card */}
        <div className={`border-t border-white/10 space-y-2 ${sidebarCollapsed ? 'p-3' : 'p-4'}`}>
          <button
            onClick={() => handleNav('profile')}
            className={`w-full flex items-center rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 transition-colors text-left ${
              sidebarCollapsed ? 'justify-center p-2' : 'gap-3 p-2.5'
            }`}
            title={sidebarCollapsed ? activeAccount?.name : undefined}
          >
            <Avatar
              name={activeAccount?.name}
              colorId={activeAccount?.avatarColor}
              size="sm"
            />
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-white truncate">
                  {activeAccount?.name}
                </div>
                <div className="text-[11px] font-mono text-pine truncate">
                  {activeAccount?.travelerCode}
                </div>
              </div>
            )}
          </button>

          <div className={`grid gap-1.5 ${sidebarCollapsed ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <button
              onClick={exportBackupJson}
              className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold text-white/55 hover:bg-white/10 hover:text-white transition-colors"
              title="Download ID & data backup"
            >
              <Download className="w-3.5 h-3.5" />
              {!sidebarCollapsed && 'Save Backup'}
            </button>
            <button
              onClick={logout}
              className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold text-white/55 hover:bg-danger/20 hover:text-danger transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              {!sidebarCollapsed && 'Switch ID'}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[82vw] bg-ink h-full flex flex-col shadow-2xl animate-fade">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-pine flex items-center justify-center">
                  <Compass className="w-4 h-4 text-ink" />
                </div>
                <span className="font-extrabold text-white">RoamLedger</span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-white/55 hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 flex-1 space-y-4 overflow-y-auto">
              {visibleNavGroups.map((group) => (
                <div key={group.label}>
                  <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white/35">
                    {group.label}
                  </div>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleNav(item.id)}
                          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                            active
                              ? 'bg-pine text-ink'
                              : 'text-white/55 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 border-t border-white/10 space-y-2">
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.06]">
                <Avatar name={activeAccount?.name} colorId={activeAccount?.avatarColor} size="sm" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {activeAccount?.name}
                  </div>
                  <div className="text-[11px] font-mono text-pine">
                    @{activeAccount?.handle}
                  </div>
                </div>
              </div>
              <Button variant="secondary" size="sm" className="w-full" onClick={exportBackupJson}>
                <Download className="w-3.5 h-3.5" />
                Save ID Backup (.json)
              </Button>
              <Button variant="dangerSoft" size="sm" className="w-full" onClick={logout}>
                <LogOut className="w-3.5 h-3.5" />
                Sign Out / Switch ID
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-300 ${
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'
        }`}
      >
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-canvas/90 backdrop-blur-xl border-b border-line/70">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ml-1 rounded-xl text-ink hover:bg-[#EAE7DF] transition-colors"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="editorial-display text-xl sm:text-2xl font-extrabold text-ink truncate">
                  {pageTitle}
                </h1>
                {pageSubtitle && (
                  <p className="text-sm text-ink-muted truncate hidden sm:block">{pageSubtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {headerActions}
              <div className="relative">
                <button
                  onClick={() => setNotificationsOpen((value) => !value)}
                  className="relative p-2 rounded-xl text-ink-muted hover:bg-[#EAE7DF] hover:text-ink"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {notifications.length > 0 && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-danger" />
                  )}
                </button>
                {notificationsOpen && (
                  <div className="absolute right-0 top-12 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-white shadow-xl p-3 z-50">
                    <div className="text-xs font-bold text-ink px-1 pb-2">
                      Notifications
                    </div>
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-xs text-ink-soft">
                        No new alerts.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {notifications.map((notification) => (
                          <div
                            key={notification.id}
                            className="p-3 rounded-xl bg-canvas border border-line"
                          >
                            <div className="text-xs font-bold text-ink">
                              {notification.title}
                            </div>
                            <div className="text-[11px] text-ink-muted mt-0.5">
                              {notification.description}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <Button
                size="sm"
                className="lg:hidden"
                onClick={() => onOpenAddEntry()}
              >
                <Plus className="w-4 h-4" />
                Add
              </Button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-24 lg:pb-12">
          {children}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-line px-2 py-1.5 flex items-center justify-around">
          {NAV_ITEMS.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-xl transition-colors ${
                  active ? 'text-pine' : 'text-ink-soft'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] font-semibold">{item.shortLabel || item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
