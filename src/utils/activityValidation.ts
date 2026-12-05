
import type { Activity } from "../features/activities/Activity";

export function hasTimeOverlap(
    candidate: Pick<Activity, "date" | "startTime" | "endTime">,
    existing: Activity[]
): Activity[] {
    return existing.filter(activity => {
        // Only activities from the same day can conflict.
        if (activity.date !== candidate.date) {
            return false;
        }

        // Check whether the time intervals overlap.
        return (
            candidate.startTime < activity.endTime &&
            candidate.endTime > activity.startTime
        );
    });
}
