import React, { useEffect, useState } from 'react';
import { ShieldCheck, Users, UserCheck, UserX, WalletCards, Plane } from 'lucide-react';
import { adminApi } from '../utils/api';
import {
  Badge,
  Button,
  Card,
  MetricCard,
  PageIntro,
} from '../components/ui/Primitives';

export default function AdminDashboardPage() {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [userResult, statsResult] = await Promise.all([
        adminApi.users(),
        adminApi.stats(),
      ]);
      setUsers(userResult.users || []);
      setStats(statsResult.stats || null);
    } catch (requestError) {
      setError(requestError.message || 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (user) => {
    try {
      await adminApi.setUserStatus(user.id, !user.isActive);
      await load();
    } catch (requestError) {
      setError(requestError.message || 'Unable to update account status.');
    }
  };

  return (
    <div className="space-y-6 animate-fade">
      <PageIntro
        eyebrow="Administration"
        title="Application control"
        description="Monitor registered accounts and activate or deactivate access."
      />
      {loading && (
        <div className="rounded-xl border border-line bg-white px-4 py-3 text-xs font-semibold text-ink-muted">
          Loading admin data...
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-xs font-medium text-danger">
          {error}
        </div>
      )}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
          <MetricCard label="Registered users" value={stats.totalUsers} icon={Users} tone="blue" />
          <MetricCard label="Active users" value={stats.activeUsers} icon={UserCheck} tone="emerald" />
          <MetricCard label="Admins" value={stats.adminUsers} icon={ShieldCheck} tone="plum" />
          <MetricCard label="Transactions" value={stats.totalTransactions} icon={WalletCards} tone="terra" />
          <MetricCard label="Trips" value={stats.totalTrips} icon={Plane} tone="slate" />
        </div>
      )}
      <Card padding="p-0" className="overflow-hidden">
        <div className="p-5 border-b border-line">
          <h3 className="text-base font-extrabold text-ink">Registered accounts</h3>
        </div>
        <div className="divide-y divide-line">
          {users.map((user) => (
            <div key={user.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-ink">{user.name}</div>
                <div className="text-xs text-ink-muted">{user.email}</div>
              </div>
              <div className="flex items-center gap-2">
                <Badge bg={user.role === 'admin' ? '#F4ECF6' : '#F1EFE9'} color={user.role === 'admin' ? '#6E3B7B' : '#5C6470'}>
                  {user.role}
                </Badge>
                <Badge bg={user.isActive ? '#E6F4EF' : '#FCECEC'} color={user.isActive ? '#0F6E56' : '#C23B3B'}>
                  {user.isActive ? 'Active' : 'Deactivated'}
                </Badge>
                <Button
                  size="sm"
                  variant={user.isActive ? 'dangerSoft' : 'secondary'}
                  onClick={() => updateStatus(user)}
                >
                  {user.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                  {user.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            </div>
          ))}
          {!loading && users.length === 0 && (
            <div className="p-8 text-center text-sm text-ink-muted">No registered users.</div>
          )}
        </div>
      </Card>
    </div>
  );
}
