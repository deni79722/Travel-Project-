
import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import type { FormEvent } from "react";

import type { Activity } from "../../features/activities/Activity";
import { sampleActivities } from "../../features/activities/sampleActivities";

import {
    addActivity,
    updateActivity,
    deleteActivity,
    reorderActivities
} from "../../features/activities/activityService";

import "./ItineraryPage.css";

const initialForm = {
    title: "",
    description: "",
    date: "2026-12-10",
    startTime: "09:00",
    endTime: "10:00",
    location: ""
};

const STORAGE_KEY = "activities";

function getInitialActivities(): Activity[] {
    const savedActivities = localStorage.getItem(STORAGE_KEY);

    if (savedActivities) {
        try {
            const parsedActivities = JSON.parse(savedActivities) as Activity[];

            // Migrare pentru datele demonstrative mai vechi.
            return parsedActivities.map(activity => ({
                ...activity,
                tripId:
                    activity.tripId === "trip-001"
                        ? "1"
                        : activity.tripId
            }));
        } catch {
            console.error("Could not load saved activities.");
        }
    }

    // Activitățile demonstrative aparțin primei excursii.
    return sampleActivities.map(activity => ({
        ...activity,
        tripId: "1"
    }));
}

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

function ItineraryPage() {
    const { tripId } = useParams();

    // Pentru ruta veche /itinerary folosim prima excursie.
    const currentTripId = tripId ?? "1";

    const [activities, setActivities] = useState<Activity[]>(
        getInitialActivities
    );

    const [selectedDate, setSelectedDate] = useState("2026-12-10");
    const [editingActivity, setEditingActivity] =
        useState<Activity | null>(null);

    const [form, setForm] = useState(initialForm);
    const [formError, setFormError] = useState("");

    // Salvăm activitățile după fiecare modificare.
    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(activities));
    }, [activities]);

    // Păstrăm doar activitățile excursiei curente.
    const tripActivities = useMemo(
        () =>
            activities.filter(
                activity => activity.tripId === currentTripId
            ),
        [activities, currentTripId]
    );

    // Extragem zilele în care există activități.
    const availableDates = useMemo(
        () =>
            [
                ...new Set(
                    tripActivities.map(activity => activity.date)
                )
            ].sort(),
        [tripActivities]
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

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError("");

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

        // Verificăm suprapunerile doar în excursia curentă.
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

        const activity: Activity = {
            id: editingActivity?.id ?? `act-${Date.now()}`,
            tripId: currentTripId,
            title: trimmedTitle,
            description: form.description.trim(),
            date: form.date,
            startTime: form.startTime,
            endTime: form.endTime,
            location: trimmedLocation,
            order: nextOrder
        };

        if (editingActivity) {
            setActivities(current =>
                updateActivity(current, activity)
            );

            setEditingActivity(null);
        } else {
            setActivities(current =>
                addActivity(current, activity)
            );
        }

        setSelectedDate(form.date);
        setForm(initialForm);
        setFormError("");
    }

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

    function handleDelete(activityId: string) {
        setActivities(current =>
            deleteActivity(current, activityId)
        );

        if (editingActivity?.id === activityId) {
            setEditingActivity(null);
            setForm(initialForm);
            setFormError("");
        }
    }

    function handleReorder(activityId: string, newIndex: number) {
        const reordered = reorderActivities(
            dailyActivities,
            activityId,
            newIndex
        );

        const otherActivities = activities.filter(
            activity =>
                activity.tripId !== currentTripId ||
                activity.date !== selectedDate
        );

        setActivities([...otherActivities, ...reordered]);
    }

    function handleCancelEdit() {
        setEditingActivity(null);
        setForm(initialForm);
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
                            onClick={() => setSelectedDate(date)}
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

                    {availableDates.length === 0 && (
                        <p>No days planned yet.</p>
                    )}
                </div>

                <div className="itinerary-main">
                    <section className="activities-section">
                        <h2>Daily activities</h2>

                        {dailyActivities.length === 0 ? (
                            <p>No activities planned for this day.</p>
                        ) : (
                            dailyActivities.map((activity, index) => (
                                <article
                                    className="activity-card"
                                    key={activity.id}
                                >
                                    <div className="activity-time">
                                        <strong>
                                            {activity.startTime}
                                        </strong>
                                        <span>
                                            {activity.endTime}
                                        </span>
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
                                            onClick={() =>
                                                handleEdit(activity)
                                            }
                                        >
                                            Edit
                                        </button>

                                        <button
                                            onClick={() =>
                                                handleDelete(activity.id)
                                            }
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
                                <button type="submit">
                                    {editingActivity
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
        </main>
    );
}

export default ItineraryPage;
