
import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import type { FormEvent } from "react";

import type { Activity } from "../../features/activities/Activity";
import {
    subscribeToTripActivities,
    addTripActivity,
    updateTripActivity,
    deleteTripActivity
} from "../../features/activities/activityFirestoreService";

import { reorderActivities } from "../../features/activities/activityService";

import { getTripById } from "../../services/tripService";
import type { Trip } from "../../models/Trip";

import "./ItineraryPage.css";

const initialForm = {
    title: "",
    description: "",
    date: "",
    startTime: "09:00",
    endTime: "10:00",
    location: ""
};

function isValidDate(date: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const [year, month, day] = date.split("-").map(Number);
    const parsedDate = new Date(year, month - 1, day);

    return (
        parsedDate.getFullYear() === year &&
        parsedDate.getMonth() === month - 1 &&
        parsedDate.getDate() === day
    );
}

function isValidTime(time: string): boolean {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

// Generează toate zilele dintre data de început și data de sfârșit.
function getDatesBetween(startDate: string, endDate: string): string[] {
    if (!isValidDate(startDate) || !isValidDate(endDate)) {
        return [];
    }

    const dates: string[] = [];

    const [startYear, startMonth, startDay] = startDate.split("-").map(Number);
    const [endYear, endMonth, endDay] = endDate.split("-").map(Number);

    const current = new Date(Date.UTC(startYear, startMonth - 1, startDay));
    const end = new Date(Date.UTC(endYear, endMonth - 1, endDay));

    while (current <= end) {
        dates.push(current.toISOString().slice(0, 10));
        current.setUTCDate(current.getUTCDate() + 1);
    }

    return dates;
}

function ItineraryPage() {
    const { tripId } = useParams();
    const currentTripId = tripId ?? "";

    const [trip, setTrip] = useState<Trip | null>(null);
    const [isTripLoading, setIsTripLoading] = useState(true);

    const [activities, setActivities] = useState<Activity[]>([]);
    const [loadedActivitiesTripId, setLoadedActivitiesTripId] =
        useState<string | null>(null);

    const [isSaving, setIsSaving] = useState(false);
    const [loadError, setLoadError] = useState("");

    const [selectedDate, setSelectedDate] = useState("");
    const [editingActivity, setEditingActivity] =
        useState<Activity | null>(null);

    const [form, setForm] = useState(initialForm);
    const [formError, setFormError] = useState("");

    // Verificăm dacă activitățile excursiei curente au fost încărcate.
    const isLoading =
        !!currentTripId &&
        !!trip &&
        trip.id === currentTripId &&
        loadedActivitiesTripId !== currentTripId;

    // Încărcăm informațiile excursiei din Firestore.
    useEffect(() => {
        let isActive = true;

        async function loadTrip() {
            if (!currentTripId) {
                setTrip(null);
                setIsTripLoading(false);
                setLoadError("No trip was selected.");
                return;
            }

            try {
                setIsTripLoading(true);
                setLoadError("");

                const loadedTrip = await getTripById(currentTripId);

                if (!isActive) return;

                if (!loadedTrip) {
                    setTrip(null);
                    setLoadError("Trip not found.");
                    return;
                }

                setTrip(loadedTrip);
                setSelectedDate(loadedTrip.startDate);
                setForm({
                    ...initialForm,
                    date: loadedTrip.startDate
                });
            } catch (error) {
                console.error("Could not load trip:", error);

                if (isActive) {
                    setTrip(null);
                    setLoadError("Could not load the trip. Please try again.");
                }
            } finally {
                if (isActive) {
                    setIsTripLoading(false);
                }
            }
        }

        loadTrip();

        return () => {
            isActive = false;
        };
    }, [currentTripId]);

    // Ascultăm modificările activităților excursiei în timp real.
    useEffect(() => {
        if (!currentTripId || !trip || trip.id !== currentTripId) {
            return;
        }

        const unsubscribe = subscribeToTripActivities(
            currentTripId,
            (loadedActivities) => {
                setActivities(loadedActivities);
                setLoadedActivitiesTripId(currentTripId);
            }
        );

        return () => unsubscribe();
    }, [currentTripId, trip]);

    // Păstrăm doar activitățile excursiei curente.
    const tripActivities = useMemo(
        () =>
            activities.filter(
                activity => activity.tripId === currentTripId
            ),
        [activities, currentTripId]
    );

    // Generăm toate zilele excursiei, chiar dacă nu au activități.
    const availableDates = useMemo(
        () => {
            if (!trip) return [];

            return getDatesBetween(trip.startDate, trip.endDate);
        },
        [trip]
    );

    // Activitățile pentru ziua selectată.
    const dailyActivities = useMemo(
        () =>
            tripActivities
                .filter(activity => activity.date === selectedDate)
                .sort((a, b) => a.order - b.order),
        [tripActivities, selectedDate]
    );

    // Detectăm suprapunerile dintre activitățile aceleiași zile.
    const conflicts = useMemo(() => {
        const result: string[] = [];

        for (let i = 0; i < dailyActivities.length; i++) {
            for (let j = i + 1; j < dailyActivities.length; j++) {
                const first = dailyActivities[i];
                const second = dailyActivities[j];

                if (
                    first.startTime < second.endTime &&
                    second.startTime < first.endTime
                ) {
                    result.push(
                        `"${first.title}" overlaps with "${second.title}".`
                    );
                }
            }
        }

        return result;
    }, [dailyActivities]);

    // Selectăm o zi și actualizăm data formularului.
    function handleSelectDate(date: string) {
        setSelectedDate(date);

        if (!editingActivity) {
            setForm(current => ({
                ...current,
                date
            }));
        }
    }

    // Adăugăm sau actualizăm o activitate.
    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError("");

        if (!trip) {
            setFormError("Trip information is not available.");
            return;
        }

        const trimmedTitle = form.title.trim();
        const trimmedLocation = form.location.trim();

        if (!trimmedTitle) {
            setFormError("Please enter an activity name.");
            return;
        }

        if (!isValidDate(form.date)) {
            setFormError("Please select a valid date.");
            return;
        }

        if (
            form.date < trip.startDate ||
            form.date > trip.endDate
        ) {
            setFormError("Activity date must be within the trip period.");
            return;
        }

        if (
            !isValidTime(form.startTime) ||
            !isValidTime(form.endTime)
        ) {
            setFormError("Please enter valid start and end times.");
            return;
        }

        if (form.endTime <= form.startTime) {
            setFormError("End time must be later than start time.");
            return;
        }

        // Verificăm suprapunerile în aceeași excursie și în aceeași zi.
        const hasConflict = activities.some(activity =>
            activity.tripId === currentTripId &&
            activity.date === form.date &&
            activity.id !== editingActivity?.id &&
            form.startTime < activity.endTime &&
            activity.startTime < form.endTime
        );

        if (hasConflict) {
            setFormError(
                "This activity overlaps with another activity."
            );
            return;
        }

        const existingOrder = activities
            .filter(activity =>
                activity.tripId === currentTripId &&
                activity.date === form.date &&
                activity.id !== editingActivity?.id
            )
            .map(activity => activity.order);

        const nextOrder =
            editingActivity?.date === form.date
                ? editingActivity.order
                : Math.max(0, ...existingOrder) + 1;

        const activityData = {
            tripId: currentTripId,
            title: trimmedTitle,
            description: form.description.trim(),
            date: form.date,
            startTime: form.startTime,
            endTime: form.endTime,
            location: trimmedLocation,
            order: nextOrder
        };

        try {
            setIsSaving(true);

            if (editingActivity) {
                await updateTripActivity(
                    currentTripId,
                    editingActivity.id,
                    activityData
                );
            } else {
                await addTripActivity(activityData);
            }

            setSelectedDate(form.date);
            setForm({
                ...initialForm,
                date: form.date
            });
            setEditingActivity(null);
            setFormError("");
        } catch (error) {
            console.error("Error saving activity:", error);
            setFormError("Could not save the activity. Please try again.");
        } finally {
            setIsSaving(false);
        }
    }

    // Pregătim formularul pentru editarea unei activități.
    function handleEdit(activity: Activity) {
        setEditingActivity(activity);

        setForm({
            title: activity.title,
            description: activity.description ?? "",
            date: activity.date,
            startTime: activity.startTime,
            endTime: activity.endTime,
            location: activity.location ?? ""
        });

        setFormError("");
    }

    // Ștergem o activitate din Firestore.
    async function handleDelete(activityId: string) {
        try {
            await deleteTripActivity(currentTripId, activityId);

            if (editingActivity?.id === activityId) {
                setEditingActivity(null);
                setForm({
                    ...initialForm,
                    date: selectedDate
                });
                setFormError("");
            }
        } catch (error) {
            console.error("Error deleting activity:", error);
            setFormError("Could not delete the activity. Please try again.");
        }
    }

    // Schimbăm ordinea activităților și salvăm noile poziții.
    async function handleReorder(activityId: string, newIndex: number) {
        const reordered = reorderActivities(
            dailyActivities,
            activityId,
            newIndex
        );

        try {
            await Promise.all(
                reordered.map((activity, index) =>
                    updateTripActivity(currentTripId, activity.id, {
                        order: index
                    })
                )
            );

            setFormError("");
        } catch (error) {
            console.error("Error reordering activities:", error);
            setFormError("Could not reorder activities. Please try again.");
        }
    }

    function handleCancelEdit() {
        setEditingActivity(null);
        setForm({
            ...initialForm,
            date: selectedDate
        });
        setFormError("");
    }

    return (
        <main className="itinerary-page">
            <header className="itinerary-header">
                <div>
                    <h1>Trip Itinerary</h1>
                    <p>
                        Plan and organize your activities day by day.
                    </p>
                </div>
            </header>

            {isTripLoading && (
                <p>Loading trip information...</p>
            )}

            {!isTripLoading && (!trip || trip.id !== currentTripId) && (
                <p className="form-error">
                    {loadError || "Trip not found."}
                </p>
            )}

            {!isTripLoading && trip && trip.id === currentTripId && (
                <section className="itinerary-content">
                    <div className="itinerary-days">
                        <h2>Select a day</h2>

                        {availableDates.map(date => (
                            <button
                                key={date}
                                className={
                                    selectedDate === date
                                        ? "day-button active"
                                        : "day-button"
                                }
                                onClick={() => handleSelectDate(date)}
                            >
                                {new Date(`${date}T00:00:00`).toLocaleDateString(
                                    "en-GB",
                                    {
                                        day: "numeric",
                                        month: "long",
                                        year: "numeric"
                                    }
                                )}
                            </button>
                        ))}
                    </div>

                    <div className="itinerary-main">
                        {isLoading && <p>Loading activities...</p>}

                        {loadError && (
                            <p className="form-error">{loadError}</p>
                        )}

                        <section className="activities-section">
                            <h2>Daily activities</h2>

                            {isLoading ? null : dailyActivities.length === 0 ? (
                                <p>No activities planned for this day.</p>
                            ) : (
                                dailyActivities.map((activity, index) => (
                                    <article
                                        className="activity-card"
                                        key={activity.id}
                                    >
                                        <div className="activity-time">
                                            <strong>{activity.startTime}</strong>
                                            <span>{activity.endTime}</span>
                                        </div>

                                        <div className="activity-info">
                                            <h3>{activity.title}</h3>

                                            {activity.description && (
                                                <p>{activity.description}</p>
                                            )}

                                            {activity.location && (
                                                <span>{activity.location}</span>
                                            )}
                                        </div>

                                        <div className="activity-actions">
                                            <button
                                                onClick={() =>
                                                    handleReorder(
                                                        activity.id,
                                                        index - 1
                                                    )
                                                }
                                                disabled={index === 0}
                                                title="Move up"
                                            >
                                                ↑
                                            </button>

                                            <button
                                                onClick={() =>
                                                    handleReorder(
                                                        activity.id,
                                                        index + 1
                                                    )
                                                }
                                                disabled={
                                                    index === dailyActivities.length - 1
                                                }
                                                title="Move down"
                                            >
                                                ↓
                                            </button>

                                            <button
                                                onClick={() => handleEdit(activity)}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                onClick={() => handleDelete(activity.id)}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </article>
                                ))
                            )}
                        </section>

                        <section className="activity-form-section">
                            <h2>
                                {editingActivity
                                    ? "Edit activity"
                                    : "Add a new activity"}
                            </h2>

                            <form onSubmit={handleSubmit}>
                                <label>
                                    Activity name
                                    <input
                                        required
                                        value={form.title}
                                        onChange={event =>
                                            setForm({
                                                ...form,
                                                title: event.target.value
                                            })
                                        }
                                        placeholder="e.g. Visit Eiffel Tower"
                                    />
                                </label>

                                <label>
                                    Description
                                    <textarea
                                        value={form.description}
                                        onChange={event =>
                                            setForm({
                                                ...form,
                                                description: event.target.value
                                            })
                                        }
                                        placeholder="Describe the activity"
                                    />
                                </label>

                                <label>
                                    Date
                                    <input
                                        type="date"
                                        required
                                        min={trip.startDate}
                                        max={trip.endDate}
                                        value={form.date}
                                        onChange={event =>
                                            setForm({
                                                ...form,
                                                date: event.target.value
                                            })
                                        }
                                    />
                                </label>

                                <label>
                                    Start time
                                    <input
                                        type="time"
                                        required
                                        value={form.startTime}
                                        onChange={event =>
                                            setForm({
                                                ...form,
                                                startTime: event.target.value
                                            })
                                        }
                                    />
                                </label>

                                <label>
                                    End time
                                    <input
                                        type="time"
                                        required
                                        value={form.endTime}
                                        onChange={event =>
                                            setForm({
                                                ...form,
                                                endTime: event.target.value
                                            })
                                        }
                                    />
                                </label>

                                <label>
                                    Location
                                    <input
                                        value={form.location}
                                        onChange={event =>
                                            setForm({
                                                ...form,
                                                location: event.target.value
                                            })
                                        }
                                        placeholder="e.g. Paris, France"
                                    />
                                </label>

                                {formError && (
                                    <p className="form-error">
                                        {formError}
                                    </p>
                                )}

                                <div className="form-actions">
                                    <button
                                        type="submit"
                                        disabled={isSaving || isTripLoading}
                                    >
                                        {isSaving
                                            ? "Saving..."
                                            : editingActivity
                                                ? "Save changes"
                                                : "Add activity"}
                                    </button>

                                    {editingActivity && (
                                        <button
                                            type="button"
                                            onClick={handleCancelEdit}
                                        >
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            </form>
                        </section>

                        {conflicts.length > 0 && (
                            <section className="conflicts-section">
                                <h2>Schedule conflicts</h2>

                                {conflicts.map((conflict, index) => (
                                    <p key={index}>{conflict}</p>
                                ))}
                            </section>
                        )}
                    </div>
                </section>
            )}
        </main>
    );
}

export default ItineraryPage;
