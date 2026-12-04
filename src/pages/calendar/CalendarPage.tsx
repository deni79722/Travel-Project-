
import { useState, useEffect } from 'react';

import { useAuth } from '../../features/auth/useAuth';
import { subscribeToUserTrips } from '../../services/tripService';

import type { Trip } from '../../models/Trip';

import './CalendarPage.css';

type CalendarTrip = Pick<
    Trip,
    'id' | 'name' | 'destinationName' | 'startDate' | 'endDate'
>;

const weekdays = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
];

function formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

function CalendarPage() {
    const { user } = useAuth();

    const [trips, setTrips] = useState<CalendarTrip[]>([]);
    const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
    const [tripError, setTripError] = useState('');

    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedTrip, setSelectedTrip] =
        useState<CalendarTrip | null>(null);

    // Show trips only after they have been loaded for the current user.
    const visibleTrips =
        user && loadedUserId === user.uid ? trips : [];

    // A user is still loading until their trips have been received.
    const isLoadingTrips =
        !!user && loadedUserId !== user.uid;

    // Subscribe to the authenticated user's trips in Firestore.
    useEffect(() => {
        if (!user) {
            return;
        }

        const unsubscribe = subscribeToUserTrips(
            user.uid,
            (userTrips) => {
                setTrips(
                    userTrips.map((trip) => ({
                        id: trip.id,
                        name: trip.name,
                        destinationName: trip.destinationName,
                        startDate: trip.startDate,
                        endDate: trip.endDate,
                    }))
                );

                setLoadedUserId(user.uid);
                setTripError('');
            },
            (error) => {
                console.error('Error loading calendar trips:', error);
                setTripError(
                    'Could not load your calendar. Please try again.'
                );
                setLoadedUserId(user.uid);
            }
        );

        return () => unsubscribe();
    }, [user]);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Convert Sunday-based indexing to Monday-based indexing.
    const startingDay = (firstDay.getDay() + 6) % 7;

    // Calculate how many calendar weeks are needed.
    const numberOfWeeks = Math.ceil(
        (startingDay + daysInMonth) / 7
    );

    // Generate the days for each week.
    const weeks = Array.from({ length: numberOfWeeks }, (_, weekIndex) => {
        return Array.from({ length: 7 }, (_, weekdayIndex) => {
            const day =
                weekIndex * 7 + weekdayIndex - startingDay + 1;

            return day >= 1 && day <= daysInMonth ? day : null;
        });
    });

    function goToPreviousMonth() {
        setCurrentDate(new Date(year, month - 1, 1));
    }

    function goToNextMonth() {
        setCurrentDate(new Date(year, month + 1, 1));
    }

    function goToToday() {
        setCurrentDate(new Date());
    }

    function isToday(day: number): boolean {
        return (
            formatDate(new Date(year, month, day)) ===
            formatDate(new Date())
        );
    }

    // Find trips that overlap with a particular calendar week.
    function getTripsForWeek(weekIndex: number) {
        const weekStart = new Date(
            year,
            month,
            weekIndex * 7 - startingDay + 1
        );

        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);

        return visibleTrips
            .filter((trip) => {
                const tripStart = new Date(
                    `${trip.startDate}T00:00:00`
                );
                const tripEnd = new Date(
                    `${trip.endDate}T00:00:00`
                );

                return tripStart <= weekEnd && tripEnd >= weekStart;
            })
            .map((trip) => {
                const tripStart = new Date(
                    `${trip.startDate}T00:00:00`
                );
                const tripEnd = new Date(
                    `${trip.endDate}T00:00:00`
                );

                const visibleStart =
                    tripStart < weekStart ? weekStart : tripStart;

                const visibleEnd =
                    tripEnd > weekEnd ? weekEnd : tripEnd;

                const startColumn = Math.round(
                    (visibleStart.getTime() - weekStart.getTime()) /
                    (1000 * 60 * 60 * 24)
                );

                const endColumn = Math.round(
                    (visibleEnd.getTime() - weekStart.getTime()) /
                    (1000 * 60 * 60 * 24)
                );

                return {
                    ...trip,
                    startColumn,
                    endColumn,
                };
            });
    }

    return (
        <main className="calendar-page">

            <header className="calendar-header">
                <div>
                    <p className="section-subtitle">
                        YOUR TRAVEL SCHEDULE
                    </p>
                    <h1>Trip Calendar</h1>
                    <p>
                        Keep track of all your upcoming adventures.
                    </p>
                </div>

                <div className="calendar-navigation">
                    <button onClick={goToPreviousMonth}>
                        ←
                    </button>

                    <button onClick={goToToday}>
                        Today
                    </button>

                    <button onClick={goToNextMonth}>
                        →
                    </button>
                </div>
            </header>

            {tripError && (
                <p className="error-message">{tripError}</p>
            )}

            <section className="calendar-container">

                <h2>
                    {currentDate.toLocaleDateString('en-US', {
                        month: 'long',
                        year: 'numeric',
                    })}
                </h2>

                {isLoadingTrips ? (
                    <p>Loading your trips...</p>
                ) : (
                    <>
                        <div className="calendar-weekdays">
                            {weekdays.map((weekday) => (
                                <div
                                    className="calendar-weekday"
                                    key={weekday}
                                >
                                    {weekday}
                                </div>
                            ))}
                        </div>

                        <div className="calendar-weeks">
                            {weeks.map((week, weekIndex) => (
                                <div
                                    className="calendar-week-row"
                                    key={weekIndex}
                                >

                                    <div className="calendar-week-grid">
                                        {week.map((day, weekdayIndex) => (
                                            <div
                                                key={weekdayIndex}
                                                className={`calendar-day ${
                                                    day && isToday(day)
                                                        ? 'today'
                                                        : ''
                                                } ${
                                                    day === null
                                                        ? 'empty-day'
                                                        : ''
                                                }`}
                                            >
                                                {day && (
                                                    <span className="day-number">
                                                        {day}
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                    </div>

                                    <div className="calendar-week-events">
                                        {getTripsForWeek(weekIndex).map(
                                            (trip) => (
                                                <button
                                                    type="button"
                                                    className="calendar-trip"
                                                    key={trip.id}
                                                    style={{
                                                        gridColumn: `${
                                                            trip.startColumn + 1
                                                        } / ${
                                                            trip.endColumn + 2
                                                        }`,
                                                    }}
                                                    title={`${trip.name} - ${trip.destinationName}`}
                                                    onClick={() =>
                                                        setSelectedTrip(trip)
                                                    }
                                                >
                                                    {trip.name}
                                                </button>
                                            )
                                        )}
                                    </div>

                                </div>
                            ))}
                        </div>

                        {visibleTrips.length === 0 && (
                            <div className="empty-trips">
                                <h2>No trips planned yet!</h2>
                                <p>
                                    Your trips will appear here once you create them.
                                </p>
                            </div>
                        )}
                    </>
                )}
            </section>

            {/* Trip details popup */}
            {selectedTrip && (
                <div
                    className="trip-modal-overlay"
                    onClick={() => setSelectedTrip(null)}
                >
                    <div
                        className="trip-modal"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <button
                            type="button"
                            className="close-modal-button"
                            onClick={() => setSelectedTrip(null)}
                            aria-label="Close trip details"
                        >
                            ×
                        </button>

                        <p className="section-subtitle">
                            TRIP DETAILS
                        </p>

                        <h2>{selectedTrip.name}</h2>

                        <p className="modal-destination">
                            📍 {selectedTrip.destinationName}
                        </p>

                        <div className="modal-dates">
                            <div>
                                <span>Start date</span>
                                <strong>{selectedTrip.startDate}</strong>
                            </div>

                            <div>
                                <span>End date</span>
                                <strong>{selectedTrip.endDate}</strong>
                            </div>
                        </div>

                        <button
                            type="button"
                            className="modal-close-action"
                            onClick={() => setSelectedTrip(null)}
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}

        </main>
    );
}

export default CalendarPage;
