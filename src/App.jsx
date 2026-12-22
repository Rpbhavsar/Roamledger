import React, { useEffect, useMemo, useState } from 'react';
import AuthScreen from './components/auth/AuthScreen';
import AppShell from './components/layout/AppShell';
import EntryModal from './components/modals/EntryModal';
import TripModal from './components/modals/TripModal';
import { ToastContainer } from './components/ui/Primitives';
import { useApp } from './context/AppContext';
import AnalyticsPage from './pages/AnalyticsPage';
import BudgetsPage from './pages/BudgetsPage';
import ExpensesPage from './pages/ExpensesPage';
import DashboardPage from './pages/DashboardPage';
import TripsPage from './pages/TripsPage';
import ReportsPage from './pages/ReportsPage';
import SavingsGoalsPage from './pages/SavingsGoalsPage';
import CalendarPage from './pages/CalendarPage';
import SettingsPage from './pages/SettingsPage';
import SplitExpensesPage from './pages/SplitExpensesPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AdminRoute from './components/auth/AdminRoute';

const PAGE_COPY = {
  overview: {
    title: 'Dashboard',
    subtitle: 'Your trip, personal, and general expense snapshot',
  },
  trips: {
    title: 'Trips',
    subtitle: 'Plan trips, log shared costs, and settle balances',
  },
  expenses: {
    title: 'Transactions',
    subtitle: 'Track income, everyday spending, bills, and recurring costs',
  },
  budgets: {
    title: 'Budgets',
    subtitle: 'Set monthly limits and keep spending on track',
  },
  analytics: {
    title: 'Analytics',
    subtitle: 'Understand where your money goes',
  },
  profile: {
    title: 'My Traveler ID',
    subtitle: 'Manage your saved ID, security, and backups',
  },
  split: {
    title: 'Split Expenses',
    subtitle: 'Create groups, share costs, and settle balances',
  },
  reports: {
    title: 'Reports',
    subtitle: 'Review, export, and print financial reports',
  },
  savings: {
    title: 'Savings Goals',
    subtitle: 'Set targets and track progress',
  },
  calendar: {
    title: 'Calendar',
    subtitle: 'View financial activity by date',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Customize preferences and profile',
  },
  admin: {
    title: 'Admin Dashboard',
    subtitle: 'Manage registered accounts and application access',
  },
};

const ROUTE_TABS = {
  '/dashboard': 'overview',
  '/transactions': 'expenses',
  '/trips': 'trips',
  '/budgets': 'budgets',
  '/analytics': 'analytics',
  '/settings': 'settings',
  '/profile': 'profile',
  '/split': 'split',
  '/reports': 'reports',
  '/savings': 'savings',
  '/calendar': 'calendar',
  '/admin': 'admin',
};

const TAB_ROUTES = Object.fromEntries(
  Object.entries(ROUTE_TABS).map(([path, tab]) => [tab, path])
);

function getRoutePath() {
  const path = window.location.pathname;
  if (path === '/') return '/dashboard';
  if (path === '/login' || path === '/register') return path;
  return ROUTE_TABS[path] ? path : '/dashboard';
}

function getRedirectPath() {
  const redirect = new URLSearchParams(window.location.search).get('redirect');
  return redirect && ROUTE_TABS[redirect] ? redirect : '/dashboard';
}

export default function App() {
  const {
    activeAccount,
    userData,
    toasts,
    dismissToast,
    authChecking,
  } = useApp();
  const [routePath, setRoutePath] = useState(getRoutePath);
  const [activeTab, setActiveTab] = useState(() =>
    ROUTE_TABS[getRoutePath()] || 'overview'
  );
  const [selectedTripId, setSelectedTripId] = useState(null);
  const [entryModal, setEntryModal] = useState({
    open: false,
    editingEntry: null,
    defaultScope: 'personal',
    defaultTripId: null,
  });
  const [tripModal, setTripModal] = useState({
    open: false,
    editingTrip: null,
  });

  const pageCopy = PAGE_COPY[activeTab] || PAGE_COPY.overview;

  useEffect(() => {
    const handlePopState = () => {
      const nextPath = getRoutePath();
      setRoutePath(nextPath);
      setActiveTab(ROUTE_TABS[nextPath] || 'overview');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (authChecking || !activeAccount) return;
    if (routePath !== '/login' && routePath !== '/register') return;
    const target = getRedirectPath();
    window.history.replaceState({}, '', target);
    setRoutePath(target);
    setActiveTab(ROUTE_TABS[target] || 'overview');
  }, [activeAccount, authChecking, routePath]);

  useEffect(() => {
    document.documentElement.dataset.theme = userData.preferences?.theme || 'light';
  }, [userData.preferences?.theme]);

  const openEntryModal = (defaultScope = 'personal', defaultTripId = null, editingEntry = null) => {
    setEntryModal({
      open: true,
      editingEntry,
      defaultScope,
      defaultTripId,
    });
  };

  const openTripModal = (editingTrip = null) => {
    setTripModal({ open: true, editingTrip });
  };

  const navigate = (tab) => {
    const path = TAB_ROUTES[tab] || '/dashboard';
    window.history.pushState({}, '', path);
    setRoutePath(path);
    setActiveTab(tab);
    if (tab !== 'trips') setSelectedTripId(null);
  };

  const openTripDetail = (tripId) => {
    setSelectedTripId(tripId);
    window.history.pushState({}, '', '/trips');
    setRoutePath('/trips');
    setActiveTab('trips');
  };

  const currentPage = useMemo(() => {
    switch (activeTab) {
      case 'trips':
        return (
          <TripsPage
            selectedTripId={selectedTripId}
            onSelectTrip={setSelectedTripId}
            onOpenAddTrip={() => openTripModal()}
            onEditTrip={openTripModal}
            onOpenAddEntry={openEntryModal}
            onEditEntry={(entry) => openEntryModal(entry.scope, entry.tripId, entry)}
          />
        );
      case 'expenses':
        return (
          <ExpensesPage
            onOpenAddEntry={(scope) => openEntryModal(scope)}
            onEditEntry={(entry) => openEntryModal(entry.scope, entry.tripId, entry)}
          />
        );
      case 'budgets':
        return <BudgetsPage onOpenTripDetail={openTripDetail} />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'split':
        return <SplitExpensesPage />;
      case 'reports':
        return <ReportsPage />;
      case 'savings':
        return <SavingsGoalsPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'settings':
      case 'profile':
        return <SettingsPage />;
      case 'admin':
        return <AdminDashboardPage />;
      default:
        return (
          <DashboardPage
            onNavigate={navigate}
            onOpenAddEntry={(scope) => openEntryModal(scope)}
            onOpenAddTrip={() => openTripModal()}
            onOpenTripDetail={openTripDetail}
            onEditEntry={(entry) => openEntryModal(entry.scope, entry.tripId, entry)}
          />
        );
    }
  }, [activeTab, selectedTripId]);

  if (authChecking) {
    return (
      <ProtectedRoute
        authChecking
        isAuthenticated={false}
        intendedPath={routePath}
      >
        <div />
      </ProtectedRoute>
    );
  }

  if (!activeAccount) {
    if (routePath === '/login' || routePath === '/register') {
      return (
        <>
          <AuthScreen initialMode={routePath === '/register' ? 'register' : 'login'} />
          <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        </>
      );
    }
    return (
      <ProtectedRoute
        authChecking={false}
        isAuthenticated={false}
        intendedPath={routePath}
      >
        <div />
      </ProtectedRoute>
    );
  }

  if (routePath === '/login' || routePath === '/register') {
    return (
      <ProtectedRoute authChecking isAuthenticated={false} intendedPath="/dashboard">
        <div />
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute
      authChecking={false}
      isAuthenticated
      intendedPath={routePath}
    >
      <AppShell
        activeTab={activeTab}
        onTabChange={navigate}
        onOpenAddEntry={() => openEntryModal('personal')}
        pageTitle={pageCopy.title}
        pageSubtitle={pageCopy.subtitle}
      >
        {activeTab === 'admin' ? (
          <AdminRoute role={activeAccount.role}>{currentPage}</AdminRoute>
        ) : (
          currentPage
        )}
      </AppShell>

      <EntryModal
        open={entryModal.open}
        onClose={() => setEntryModal((prev) => ({ ...prev, open: false }))}
        editingEntry={entryModal.editingEntry}
        defaultScope={entryModal.defaultScope}
        defaultTripId={entryModal.defaultTripId}
      />

      <TripModal
        open={tripModal.open}
        onClose={() => setTripModal((prev) => ({ ...prev, open: false }))}
        editingTrip={tripModal.editingTrip}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </ProtectedRoute>
  );
}
