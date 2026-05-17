import { Navigate } from 'react-router-dom';
import { useAuth, AppRole } from '@/contexts/AuthContext';

export const ProtectedRoute = ({ children, allow }: { children: JSX.Element; allow: AppRole }) => {
  const { user, role, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Cargando…</div>
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (role !== allow) return <Navigate to={`/${role ?? 'auth'}`} replace />;
  return children;
};
