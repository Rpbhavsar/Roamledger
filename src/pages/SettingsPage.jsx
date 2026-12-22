import React, { useEffect } from 'react';
import { Bell, Moon, Repeat, Sun, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import ProfilePage from './ProfilePage';
import {
  Button,
  Card,
  PageIntro,
  SectionHeader,
} from '../components/ui/Primitives';

function SettingRow({ icon: Icon, title, description, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="w-full flex items-center justify-between gap-4 p-4 rounded-2xl border border-line bg-white hover:bg-canvas transition-all text-left"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-pine-soft text-pine flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-ink">{title}</div>
          <div className="text-xs text-ink-soft mt-0.5">{description}</div>
        </div>
      </div>
      <span
        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
          active ? 'bg-pine' : 'bg-line-strong'
        }`}
      >
        <span
          className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
            active ? 'left-6' : 'left-1'
          }`}
        />
      </span>
    </button>
  );
}

export default function SettingsPage() {
  const { userData, updatePreferences, processRecurringEntries } = useApp();
  const preferences = userData.preferences || {};

  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme || 'light';
  }, [preferences.theme]);

  const toggle = (key) => updatePreferences({ [key]: !preferences[key] });

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Workspace preferences"
        title="Settings"
        description="Personalize your workspace, alerts, and recurring financial workflows."
      />

      <Card padding="p-0" className="overflow-hidden">
        <div className="p-5 border-b border-line">
          <SectionHeader
            title="Application Settings"
            description="Control appearance and notification behavior."
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-5">
          <SettingRow
            icon={preferences.theme === 'dark' ? Moon : Sun}
            title="Dark theme"
            description="Use a low-light color palette across RoamLedger."
            active={preferences.theme === 'dark'}
            onClick={() => updatePreferences({ theme: preferences.theme === 'dark' ? 'light' : 'dark' })}
          />
          <SettingRow
            icon={Bell}
            title="Notifications"
            description="Show in-app alerts for important activity."
            active={preferences.notifications !== false}
            onClick={() => toggle('notifications')}
          />
          <SettingRow
            icon={Zap}
            title="Budget alerts"
            description="Warn when monthly or category budgets reach 80%."
            active={preferences.budgetAlerts !== false}
            onClick={() => toggle('budgetAlerts')}
          />
          <SettingRow
            icon={Moon}
            title="Compact mode"
            description="Reduce spacing in dense data views."
            active={Boolean(preferences.compactMode)}
            onClick={() => toggle('compactMode')}
          />
        </div>
      </Card>

      <Card padding="p-5">
        <SectionHeader
          title="Recurring Entries"
          description="Generate this month's salary, rent, bills, and subscriptions from saved recurring entries."
          action={
            <Button variant="secondary" onClick={processRecurringEntries}>
              <Repeat className="w-4 h-4" />
              Generate Current Month
            </Button>
          }
        />
      </Card>
      <ProfilePage />
    </div>
  );
}
