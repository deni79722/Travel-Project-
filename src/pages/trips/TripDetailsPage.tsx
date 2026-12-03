
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import './TripDetailsPage.css';

interface Trip {
    id: number;
    name: string;
    destination: string;
    country: string;
    startDate: string;
    endDate: string;
    image: string;
}

function TripDetailsPage() {
    const { tripId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();

    const state = location.state as { trip?: Trip } | null;

    const savedTrips: Trip[] = JSON.parse(
        localStorage.getItem('trips') || '[]'
    );

    const trip =
        state?.trip ??
        savedTrips.find(item => String(item.id) === tripId);

    if (!trip) {
        return (
            <main className="trip-details-page">
                <h1>Trip details unavailable</h1>
                <p>Please return to My Trips and select a trip.</p>

                <button
                    className="back-button"
                    onClick={() => navigate('/trips')}
                >
                    Back to My Trips
                </button>
            </main>
        );
    }

    return (
        <main className="trip-details-page">
            <button
                className="back-button"
                onClick={() => navigate('/trips')}
            >
                ← Back to My Trips
            </button>

            <img
                className="trip-details-image"
                src={trip.image}
                alt={trip.destination}
            />

            <section className="trip-details-info">
                <p className="section-subtitle">YOUR ADVENTURE</p>

                <h1>{trip.name}</h1>

                <p>
                    📍 {trip.destination}
                    {trip.country && `, ${trip.country}`}
                </p>

                <p>
                    {trip.startDate} — {trip.endDate}
                </p>

                <button
                    className="view-itinerary-button"
                    onClick={() =>
                        navigate(`/trips/${trip.id}/itinerary`)
                    }
                >
                    View Itinerary
                </button>
            </section>
        </main>
    );
}

export default TripDetailsPage;
