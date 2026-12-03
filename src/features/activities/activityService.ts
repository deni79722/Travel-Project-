
import type { Activity } from "./Activity";

export function getActivitiesByTrip(
    activities: Activity[],
    tripId: string
): Activity[] {
    return activities.filter(activity => activity.tripId === tripId);
}

export function addActivity(
    activities: Activity[],
    newActivity: Activity
): Activity[] {
    return [...activities, newActivity];
}

export function updateActivity(
    activities: Activity[],
    updatedActivity: Activity
): Activity[] {
    return activities.map(activity =>
        activity.id === updatedActivity.id
            ? updatedActivity
            : activity
    );
}

export function deleteActivity(
    activities: Activity[],
    activityId: string
): Activity[] {
    return activities.filter(activity => activity.id !== activityId);
}

export function reorderActivities(
    activities: Activity[],
    activityId: string,
    newIndex: number
): Activity[] {
    const result = [...activities];

    const oldIndex = result.findIndex(
        activity => activity.id === activityId
    );

    if (oldIndex === -1 || newIndex < 0 || newIndex >= result.length) {
        return result;
    }

    const [activity] = result.splice(oldIndex, 1);
    result.splice(newIndex, 0, activity);

    return result;
}
