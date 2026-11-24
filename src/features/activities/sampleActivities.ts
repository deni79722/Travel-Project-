
import type { Activity } from "./Activity";

export const sampleActivities: Activity[] = [
    {
        id: "act-001",
        tripId: "trip-001",
        title: "Visit Eiffel Tower",
        description: "Explore the Eiffel Tower and enjoy the city view.",
        date: "2026-12-10",
        startTime: "10:00",
        endTime: "12:00",
        location: "Eiffel Tower, Paris",
        order: 1
    },
    {
        id: "act-002",
        tripId: "trip-001",
        title: "Lunch at a French Restaurant",
        description: "Enjoy traditional French cuisine.",
        date: "2026-12-10",
        startTime: "12:30",
        endTime: "13:30",
        location: "Paris, France",
        order: 2
    },
    {
        id: "act-003",
        tripId: "trip-001",
        title: "Visit Louvre Museum",
        description: "Discover famous works of art.",
        date: "2026-12-10",
        startTime: "15:00",
        endTime: "17:00",
        location: "Louvre Museum, Paris",
        order: 3
    },
    {
        id: "act-004",
        tripId: "trip-001",
        title: "Seine River Cruise",
        description: "Enjoy a boat trip along the Seine.",
        date: "2026-12-11",
        startTime: "11:00",
        endTime: "12:30",
        location: "Seine River, Paris",
        order: 1
    },
    {
        id: "act-005",
        tripId: "trip-001",
        title: "Dinner in Montmartre",
        description: "Have dinner and explore Montmartre.",
        date: "2026-12-11",
        startTime: "19:00",
        endTime: "20:30",
        location: "Montmartre, Paris",
        order: 2
    }
];
