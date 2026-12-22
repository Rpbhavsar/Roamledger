import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Button } from '../components/ui/Primitives';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="max-w-md text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-danger-soft text-danger flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="editorial-display text-3xl font-extrabold text-ink">
          Admin access required
        </h2>
        <p className="text-sm text-ink-muted">
          Your account does not have permission to view this page.
        </p>
        <Button onClick={() => {
          window.history.pushState({}, '', '/dashboard');
          window.dispatchEvent(new PopStateEvent('popstate'));
        }}>
          Return to Dashboard
        </Button>
      </div>
    </div>
  );
}
