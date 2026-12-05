
import {
    collection,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    onSnapshot
} from "firebase/firestore";

import { db } from "../../firebase/firebase";
import type { Activity } from "./Activity";

const ACTIVITIES_COLLECTION = "activities";

// Get all activities belonging to a specific trip
export async function getTripActivities(
    tripId: string
): Promise<Activity[]> {
    const activitiesRef = collection(
        db,
        "trips",
        tripId,
        ACTIVITIES_COLLECTION
    );

    const snapshot = await getDocs(activitiesRef);

    return snapshot.docs.map(document => ({
        id: document.id,
        ...document.data()
    })) as Activity[];
}

// Add a new activity
export async function addTripActivity(
    activity: Omit<Activity, "id">
): Promise<string> {
    const activitiesRef = collection(
        db,
        "trips",
        activity.tripId,
        ACTIVITIES_COLLECTION
    );

    const docRef = await addDoc(activitiesRef, activity);

    return docRef.id;
}

// Update an existing activity
export async function updateTripActivity(
    tripId: string,
    activityId: string,
    changes: Partial<Omit<Activity, "id" | "tripId">>
): Promise<void> {
    const activityRef = doc(
        db,
        "trips",
        tripId,
        ACTIVITIES_COLLECTION,
        activityId
    );

    await updateDoc(activityRef, changes);
}

// Delete an activity
export async function deleteTripActivity(
    tripId: string,
    activityId: string
): Promise<void> {
    const activityRef = doc(
        db,
        "trips",
        tripId,
        ACTIVITIES_COLLECTION,
        activityId
    );

    await deleteDoc(activityRef);
}

// Listen for real-time changes to a trip's activities
export function subscribeToTripActivities(
    tripId: string,
    callback: (activities: Activity[]) => void
): () => void {
    const activitiesRef = collection(
        db,
        "trips",
        tripId,
        ACTIVITIES_COLLECTION
    );

    return onSnapshot(activitiesRef, snapshot => {
        const activities = snapshot.docs.map(document => ({
            id: document.id,
            ...document.data()
        })) as Activity[];

        callback(activities);
    });
}
