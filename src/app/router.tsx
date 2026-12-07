import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';

import { AuthProvider } from '../features/auth/AuthProvider';
import { AuthContext } from '../features/auth/AuthContext';
import ProtectedRoute from '../features/auth/ProtectedRoute';

import HomePage from '../pages/home/HomePage';
import DestinationsPage from '../pages/destinations/DestinationsPage';
import DestinationDetailsPage from '../pages/destinations/DestinationDetailsPage';

import TripsPage from '../pages/trips/TripsPage';
import TripDetailsPage from '../pages/trips/TripDetailsPage';
import ItineraryPage from '../pages/itinerary/ItineraryPage';
import CalendarPage from '../pages/calendar/CalendarPage';

import { BudgetPage } from '../pages/finance/BudgetPage';
import { FinancialOverviewPage } from '../pages/finance/FinancialOverviewPage';
import { FavouritesPage } from '../pages/favourites/FavouritesPage';

import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';

import { useContext, useEffect, useState } from 'react';
import type { Destination } from '../models/Destination';
import { getDestinations } from '../services/destinationService';

function BudgetRouteWrapper() {
    const authContext = useContext(AuthContext);
    const { tripId } = useParams();

    if (authContext?.loading) {
        return <p>Loading session...</p>;
    }

    return (
        <BudgetPage
            userId={authContext?.user?.uid}
            tripId={tripId}
        />
    );
}

function FinancialOverviewRouteWrapper() {
    const authContext = useContext(AuthContext);
    const { tripId } = useParams();

    if (authContext?.loading) {
        return <p>Loading session...</p>;
    }

    return (
        <FinancialOverviewPage
            userId={authContext?.user?.uid}
            tripId={tripId}
        />
    );
}

function FavouritesRouteWrapper() {
    const authContext = useContext(AuthContext);
    const [destinations, setDestinations] = useState<Destination[]>([]);

    useEffect(() => {
        let active = true;
        getDestinations()
            .then((items) => {
                if (active) setDestinations(items);
            })
            .catch((err) => {
                console.error('Failed to load destinations for favourites:', err);
            });
        return () => {
            active = false;
        };
    }, []);

    if (authContext?.loading) {
        return <p>Loading session...</p>;
    }

    return (
        <FavouritesPage
            userId={authContext?.user?.uid}
            destinations={destinations}
        />
    );
}

export function AppRouter() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Navbar />

                <Routes>
                    {/* Public routes */}
                    <Route path="/" element={<HomePage />} />

                    <Route path="/destinations" element={<DestinationsPage />} />
                    <Route
                        path="/destinations/:destinationId"
                        element={<DestinationDetailsPage />}
                    />

                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />

                    {/* Protected routes */}
                    <Route element={<ProtectedRoute />}>
                        <Route path="/trips" element={<TripsPage />} />
                        <Route path="/trips/:tripId" element={<TripDetailsPage />} />
                        <Route
                            path="/trips/:tripId/itinerary"
                            element={<ItineraryPage />}
                        />
                        <Route
                            path="/trips/:tripId/budget"
                            element={<BudgetRouteWrapper />}
                        />
                        <Route
                            path="/trips/:tripId/overview"
                            element={<FinancialOverviewRouteWrapper />}
                        />

                        <Route path="/budget" element={<BudgetRouteWrapper />} />
                        <Route
                            path="/budget/overview"
                            element={<FinancialOverviewRouteWrapper />}
                        />
                        <Route path="/favourites" element={<FavouritesRouteWrapper />} />
                        <Route path="/itinerary" element={<ItineraryPage />} />
                        <Route path="/calendar" element={<CalendarPage />} />
                    </Route>

                    <Route path="*" element={<h1>404 - Page Not Found</h1>} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}
