import { Navigate, Outlet } from 'react-router-dom';
import { isAuthenticated } from '../../utils/auth';

export function AuthGuard() {
  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export function AdminGuard() {
  const user = isAuthenticated();
  const stored = localStorage.getItem('fc_user');
  const role = stored ? JSON.parse(stored).role : null;
  if (!user) return <Navigate to="/login" replace />;
  if (role !== 'ADMIN') return <Navigate to="/menu" replace />;
  return <Outlet />;
}

export function GuestGuard() {
  if (isAuthenticated()) return <Navigate to="/menu" replace />;
  return <Outlet />;
}
