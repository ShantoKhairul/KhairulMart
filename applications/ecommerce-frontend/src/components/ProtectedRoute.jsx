import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Wrap any page that needs a logged-in user.
export default function ProtectedRoute({ children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    // Remember where the user wanted to go (including ?session_id=... for Stripe),
    // so Login can send them back after logging in.
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }
  return children;
}