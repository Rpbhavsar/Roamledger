import React from 'react';
import UnauthorizedPage from '../../pages/UnauthorizedPage';

export default function AdminRoute({ role, children }) {
  if (role !== 'admin') return <UnauthorizedPage />;
  return children;
}
