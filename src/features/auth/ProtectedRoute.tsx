import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAuth } from './useAuth';

function ProtectedRoute() {
    const { user, loading } = useAuth();
    const location = useLocation();

    // Wait until Firebase checks the authentication state
    if (loading) {
        return <p>Loading...</p>;
    }

    // Redirect unauthenticated users to Login
    if (!user) {
        return (
            <Navigate
                to="/login"
                state={{ from: location }}
                replace
            />
        );
    }

    // Allow authenticated users to access the page
    return <Outlet />;
}

export default ProtectedRoute;