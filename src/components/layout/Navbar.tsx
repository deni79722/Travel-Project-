
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';

import { auth } from '../../firebase/firebase';

import './Navbar.css';

function Navbar() {
    const [user, setUser] = useState<User | null>(null);
    const navigate = useNavigate();

    // Check whether a user is authenticated.
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
        });

        return () => unsubscribe();
    }, []);

    // Log out the current user.
    async function handleLogout() {
        try {
            await signOut(auth);
            navigate('/login');
        } catch (error) {
            console.error('Error logging out:', error);
        }
    }

    return (
        <nav>
            <div className="navbar-logo">
                <Link to="/">TripMate</Link>
            </div>

            <div className="navbar-links">
                <Link to="/">Home</Link>
                <Link to="/destinations">Destinations</Link>
                <Link to="/trips">My Trips</Link>
                <Link to="/calendar">Calendar</Link>
                <Link to="/budget">Budget</Link>
                <Link to="/favourites">Favourites</Link>

                {!user ? (
                    <>
                        <Link to="/login">Login</Link>
                        <Link to="/register">Register</Link>
                    </>
                ) : (
                    <button
                        className="navbar-logout"
                        onClick={handleLogout}
                    >
                        Logout
                    </button>
                )}
            </div>
        </nav>
    );
}

export default Navbar;
