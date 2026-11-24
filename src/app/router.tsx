
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Navbar from '../components/layout/Navbar';
import HomePage from '../pages/home/HomePage';
import DestinationsPage from '../pages/destinations/DestinationsPage';
import TripsPage from '../pages/trips/TripsPage';
import TripDetailsPage from '../pages/trips/TripDetailsPage';
import ItineraryPage from '../pages/itinerary/ItineraryPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';

function CalendarPage() {
    return <h1>Trip Calendar</h1>;
}

export function AppRouter() {
    return (
        <BrowserRouter>
            <Navbar />

            <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/destinations" element={<DestinationsPage />} />

                <Route path="/trips" element={<TripsPage />} />
                <Route path="/trips/:tripId" element={<TripDetailsPage />} />
                <Route
                    path="/trips/:tripId/itinerary"
                    element={<ItineraryPage />}
                />

                <Route path="/itinerary" element={<ItineraryPage />} />
                <Route path="/calendar" element={<CalendarPage />} />

                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                <Route path="*" element={<h1>404 - Page Not Found</h1>} />
            </Routes>
        </BrowserRouter>
    );
}
