
import { useState, useEffect, type FormEvent } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

import type { Trip } from '../../models/Trip';
import type { Destination } from '../../models/Destination';

import { useAuth } from '../../features/auth/useAuth';
import { getDestinations } from '../../services/destinationService';

import {
    subscribeToUserTrips,
    createTrip,
    updateTrip,
    deleteTrip
} from '../../services/tripService';

import './TripsPage.css';

function TripsPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, loading: authLoading } = useAuth();

    const preselectedDestinationId = (
        location.state as { destinationId?: string } | null
    )?.destinationId;

    const [trips, setTrips] = useState<Trip[]>([]);
    const [destinations, setDestinations] = useState<Destination[]>([]);

    const [destinationId, setDestinationId] = useState('');
    const [loadingDestinations, setLoadingDestinations] = useState(true);
    const [destinationError, setDestinationError] = useState('');

    const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
    const [tripError, setTripError] = useState('');
    const [formError, setFormError] = useState('');
    const [savingTrip, setSavingTrip] = useState(false);

    const [showForm, setShowForm] = useState(false);
    const [editingTrip, setEditingTrip] = useState<Trip | null>(null);

    const [tripName, setTripName] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [description, setDescription] = useState('');

    // Load the authenticated user's trips in real time.
    useEffect(() => {
        if (authLoading || !user) {
            return;
        }

        const unsubscribe = subscribeToUserTrips(
            user.uid,
            (userTrips) => {
                setTrips(userTrips);
                setLoadedUserId(user.uid);
                setTripError('');
            },
            (error) => {
                setTripError('Could not load your trips. Please try again.');
                setLoadedUserId(user.uid);
                console.error('Trip subscription error:', error);
            }
        );

        return () => unsubscribe();
    }, [user, authLoading]);

    // Load destinations from Firestore.
    useEffect(() => {
        async function loadDestinations() {
            try {
                const data = await getDestinations();
                setDestinations(data);
            } catch (error) {
                console.error('Error loading destinations:', error);
                setDestinationError('Could not load destinations.');
            } finally {
                setLoadingDestinations(false);
            }
        }

        loadDestinations();
    }, []);

    // Derive the loading state from authentication and loaded user data.
    const loadingTrips =
        authLoading || (!!user && loadedUserId !== user.uid);

    const visibleTrips = user ? trips : [];

    // Clear the form.
    function resetForm() {
        setTripName('');
        setDestinationId('');
        setStartDate('');
        setEndDate('');
        setDescription('');
        setFormError('');
        setEditingTrip(null);
        setShowForm(false);
    }

    function openCreateForm() {
        resetForm();

        if (preselectedDestinationId) {
            setDestinationId(preselectedDestinationId);
        }

        setShowForm(true);
    }

    // Open the form with an existing trip's information.
    function handleEditTrip(trip: Trip) {
        setEditingTrip(trip);
        setTripName(trip.name);
        setDestinationId(trip.destinationId);
        setStartDate(trip.startDate);
        setEndDate(trip.endDate);
        setDescription(trip.description ?? '');
        setShowForm(true);
    }

    // Create or update a trip in Firestore.
    async function handleSubmitTrip(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError('');

        if (!user) {
            setTripError('You must be logged in to manage trips.');
            return;
        }

        if (!tripName.trim()) {
            setFormError('Please enter a trip name.');
            return;
        }

        if (!destinationId) {
            setFormError('Please select a destination.');
            return;
        }

        if (!startDate || !endDate) {
            setFormError('Please select both a start date and an end date.');
            return;
        }

        if (endDate < startDate) {
            setFormError('The end date cannot be before the start date.');
            return;
        }

        const selectedDestination = destinations.find(
            (destination) => destination.id === destinationId
        );

        if (!selectedDestination) {
            setFormError('Please select a valid destination.');
            return;
        }

        setSavingTrip(true);
        setTripError('');

        try {
            const tripData = {
                name: tripName.trim(),
                destinationId: selectedDestination.id,
                destinationName: selectedDestination.name,
                startDate,
                endDate,
                description: description.trim()
            };

            if (editingTrip) {
                // Update an existing trip in Firestore.
                await updateTrip(editingTrip.id, tripData);
            } else {
                // Create a new trip in Firestore.
                await createTrip({
                    ...tripData,
                    ownerId: user.uid,
                    currency: 'EUR'
                });
            }

            // The real-time listener updates the trips automatically.
            resetForm();
        } catch (error) {
            console.error('Error saving trip:', error);
            setTripError('Could not save your trip. Please try again.');
        } finally {
            setSavingTrip(false);
        }
    }

    // Delete a trip from Firestore after confirmation.
    async function handleDeleteTrip(tripId: string) {
        const confirmed = window.confirm(
            'Are you sure you want to delete this trip?'
        );

        if (!confirmed) return;

        setTripError('');

        try {
            await deleteTrip(tripId);

            // The real-time listener removes the deleted trip automatically.
        } catch (error) {
            console.error('Error deleting trip:', error);
            setTripError('Could not delete the trip. Please try again.');
        }
    }

    return (
        <main className="trips-page">
            <header className="trips-header">
                <div>
                    <p className="section-subtitle">YOUR ADVENTURES</p>
                    <h1>My Trips</h1>
                    <p>Keep all your travel plans in one place.</p>
                </div>

                <button
                    className="create-trip-button"
                    onClick={openCreateForm}
                    disabled={savingTrip}
                >
                    + Create New Trip
                </button>
            </header>

            {tripError && (
                <p className="error-message" role="alert">
                    {tripError}
                </p>
            )}

            {showForm && (
                <section className="trip-form">
                    <h2>
                        {editingTrip ? 'Edit Trip' : 'Create a New Trip'}
                    </h2>

                    {formError && (
                        <p className="error-message" role="alert">
                            {formError}
                        </p>
                    )}

                    <form onSubmit={handleSubmitTrip}>
                        <label>
                            Trip Name
                            <input
                                type="text"
                                placeholder="e.g. Summer in Italy"
                                value={tripName}
                                onChange={(event) =>
                                    setTripName(event.target.value)
                                }
                                required
                            />
                        </label>

                        <label>
                            Destination
                            <select
                                value={destinationId}
                                onChange={(event) =>
                                    setDestinationId(event.target.value)
                                }
                                required
                                disabled={
                                    loadingDestinations ||
                                    destinations.length === 0
                                }
                            >
                                <option value="">
                                    {loadingDestinations
                                        ? 'Loading destinations...'
                                        : 'Select a destination'}
                                </option>

                                {destinations.map((destination) => (
                                    <option
                                        key={destination.id}
                                        value={destination.id}
                                    >
                                        {destination.name}, {destination.country}
                                    </option>
                                ))}
                            </select>

                            {destinationError && (
                                <p className="error-message">
                                    {destinationError}
                                </p>
                            )}
                        </label>

                        <div className="date-fields">
                            <label>
                                Start Date
                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={(event) =>
                                        setStartDate(event.target.value)
                                    }
                                    required
                                />
                            </label>

                            <label>
                                End Date
                                <input
                                    type="date"
                                    value={endDate}
                                    min={startDate}
                                    onChange={(event) =>
                                        setEndDate(event.target.value)
                                    }
                                    required
                                />
                            </label>
                        </div>

                        <label>
                            Description
                            <textarea
                                placeholder="Tell us about your trip..."
                                rows={4}
                                value={description}
                                onChange={(event) =>
                                    setDescription(event.target.value)
                                }
                            />
                        </label>

                        <div className="form-buttons">
                            <button
                                type="submit"
                                className="save-trip-button"
                                disabled={savingTrip}
                            >
                                {savingTrip
                                    ? 'Saving...'
                                    : editingTrip
                                        ? 'Save Changes'
                                        : 'Create Trip'}
                            </button>

                            <button
                                type="button"
                                className="cancel-trip-button"
                                onClick={resetForm}
                                disabled={savingTrip}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </section>
            )}

            <section className="trips-grid">
                {loadingTrips ? (
                    <p>Loading your trips...</p>
                ) : (
                    visibleTrips.map((trip) => (
                        <article className="trip-card" key={trip.id}>
                            <div className="trip-image-placeholder">
                                <span>✈️</span>
                            </div>

                            <div className="trip-info">
                                <h2>{trip.name}</h2>

                                <p className="trip-destination">
                                    📍 {trip.destinationName}
                                </p>

                                <p className="trip-dates">
                                    {trip.startDate} — {trip.endDate}
                                </p>

                                <button
                                    className="view-trip-button"
                                    onClick={() =>
                                        navigate(`/trips/${trip.id}`, {
                                            state: { trip }
                                        })
                                    }
                                >
                                    View Trip
                                </button>

                                {trip.description && (
                                    <p className="trip-description">
                                        {trip.description}
                                    </p>
                                )}

                                <div className="trip-actions">
                                    <button
                                        className="view-trip-button"
                                        onClick={() => handleEditTrip(trip)}
                                    >
                                        Edit
                                    </button>

                                    <button
                                        className="delete-trip-button"
                                        onClick={() => handleDeleteTrip(trip.id)}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))
                )}
            </section>

            {!loadingTrips &&
                user &&
                visibleTrips.length === 0 &&
                !tripError && (
                    <div className="empty-trips">
                        <h2>No trips planned yet!</h2>
                        <p>Start planning your next adventure.</p>
                    </div>
                )}
        </main>
    );
}

export default TripsPage;
