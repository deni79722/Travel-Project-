import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Destination } from '../../models/Destination';
import { getDestinations } from '../../services/destinationService';
import './HomePage.css';

function HomePage() {
    const [search, setSearch] = useState('');
    const [destinations, setDestinations] = useState<Destination[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const navigate = useNavigate();

    const fallbackImage =
        'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800';

    useEffect(() => {
        async function loadDestinations() {
            try {
                const data = await getDestinations();
                setDestinations(data);
                setError('');
            } catch (err) {
                console.error('Error loading destinations:', err);
                setError('Could not load destinations.');
            } finally {
                setLoading(false);
            }
        }

        loadDestinations();
    }, []);

    function handleSearch() {
        const searchValue = search.trim();

        if (searchValue !== '') {
            navigate(`/destinations?search=${encodeURIComponent(searchValue)}`);
        } else {
            navigate('/destinations');
        }
    }

    return (
        <main className="home-page">

            {/* Hero Section */}
            <section className="hero-section">
                <div className="hero-content">
                    <p className="hero-subtitle">YOUR JOURNEY STARTS HERE</p>

                    <h1>
                        Discover the world.
                        <br />
                        Create your story.
                    </h1>

                    <p className="hero-description">
                        Plan your next adventure, explore beautiful
                        destinations and make every journey memorable.
                    </p>

                    <Link to="/destinations" className="hero-button">
                        Explore Destinations
                    </Link>
                </div>
            </section>

            {/* Search Section */}
            <section className="search-section">
                <div className="search-container">
                    <div>
                        <h2>Where do you want to go?</h2>
                        <p>Find your next favourite destination.</p>
                    </div>

                    <input
                        type="text"
                        placeholder="Search destinations..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                                handleSearch();
                            }
                        }}
                    />

                    <button
                        type="button"
                        className="search-button"
                        onClick={handleSearch}
                    >
                        Search
                    </button>
                </div>
            </section>

            {/* Popular Destinations */}
            <section className="popular-section">
                <div className="section-heading">
                    <div>
                        <p className="section-subtitle">EXPLORE THE WORLD</p>
                        <h2>Popular Destinations</h2>
                        <p>Discover places worth adding to your travel list.</p>
                    </div>

                    <Link to="/destinations" className="view-all">
                        View all destinations →
                    </Link>
                </div>

                {loading && (
                    <p>Loading destinations...</p>
                )}

                {error && (
                    <p className="no-results">{error}</p>
                )}

                {!loading && !error && (
                    <div className="destination-grid">
                        {destinations.slice(0, 9).map((destination) => (
                            <Link
                                to={`/destinations/${destination.id}`}
                                className="destination-card-link"
                                key={destination.id}
                            >
                                <article className="destination-card">
                                    <img
                                        src={destination.imageUrl || fallbackImage}
                                        alt={destination.name}
                                        onError={(event) => {
                                            event.currentTarget.onerror = null;
                                            event.currentTarget.src = fallbackImage;
                                        }}
                                    />

                                    <div className="destination-info">
                                        <h3>{destination.name}</h3>
                                        <p>{destination.country}</p>
                                    </div>
                                </article>
                            </Link>
                        ))}
                    </div>
                )}

            </section>

        </main>
    );
}

export default HomePage;