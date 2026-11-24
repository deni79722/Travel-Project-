
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
    createUserWithEmailAndPassword,
    updateProfile
} from "firebase/auth";
import { auth } from "../../firebase/firebase";

import AuthLayout from "../../features/auth/components/AuthLayout";
import "./AuthPages.css";

function RegisterPage() {
    const navigate = useNavigate();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();
        setError("");

        const trimmedName = name.trim();
        const trimmedEmail = email.trim();

        if (!trimmedName || !trimmedEmail || !password || !confirmPassword) {
            setError("Please complete all fields.");
            return;
        }

        if (!trimmedEmail.includes("@")) {
            setError("Please enter a valid email address.");
            return;
        }

        if (password.length < 6) {
            setError("Password must contain at least 6 characters.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);

            const userCredential = await createUserWithEmailAndPassword(
                auth,
                trimmedEmail,
                password
            );

            await updateProfile(userCredential.user, {
                displayName: trimmedName
            });

            navigate("/trips");
        } catch (error: unknown) {
            const errorCode = (error as { code?: string }).code;

            switch (errorCode) {
                case "auth/email-already-in-use":
                    setError("An account with this email already exists.");
                    break;

                case "auth/invalid-email":
                    setError("Please enter a valid email address.");
                    break;

                case "auth/weak-password":
                    setError("Please choose a stronger password.");
                    break;

                case "auth/operation-not-allowed":
                    setError("Email and password registration is not enabled.");
                    break;

                default:
                    setError("Registration failed. Please try again.");
                    console.error("Registration error:", error);
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthLayout
            title="Create Account"
            subtitle="Join TripMate and start planning your trips."
        >
            <form onSubmit={handleSubmit} className="auth-form">
                <div className="form-group">
                    <label htmlFor="name">Full Name</label>
                    <input
                        id="name"
                        type="text"
                        placeholder="Enter your full name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="register-email">Email</label>
                    <input
                        id="register-email"
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="register-password">Password</label>
                    <input
                        id="register-password"
                        type="password"
                        placeholder="Create a password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                        minLength={6}
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="confirm-password">Confirm Password</label>
                    <input
                        id="confirm-password"
                        type="password"
                        placeholder="Confirm your password"
                        value={confirmPassword}
                        onChange={(event) =>
                            setConfirmPassword(event.target.value)
                        }
                        required
                    />
                </div>

                {error && <p className="form-error">{error}</p>}

                <button
                    type="submit"
                    className="auth-button"
                    disabled={loading}
                >
                    {loading ? "Creating account..." : "Create Account"}
                </button>

                <p className="auth-switch">
                    Already have an account?{" "}
                    <Link to="/login">Login</Link>
                </p>
            </form>
        </AuthLayout>
    );
}

export default RegisterPage;
