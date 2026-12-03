
export interface Activity {
    id: string;
    tripId: string;
    title: string;
    date: string;
    startTime: string;
    endTime: string;
    description?: string;
    location?: string;
    order: number;
}
