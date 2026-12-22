import React, { useEffect } from 'react';

export default function ProtectedRoute({
  authChecking,
  isAuthenticated,
  intendedPath,
  children,
}) {
  useEffect(() => {
    if (!authChecking && !isAuthenticated) {
      window.history.replaceState(
        {},
        '',
        `/login?redirect=${encodeURIComponent(intendedPath)}`,
      );
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }, [authChecking, isAuthenticated, intendedPath]);

  if (authChecking) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="text-sm font-semibold text-ink-muted">Checking your session...</div>
      </div>
    );
  }
  if (!isAuthenticated) return null;
  return children;
}
