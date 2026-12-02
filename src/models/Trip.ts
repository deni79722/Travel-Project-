export interface Trip {
  id: string;
  ownerId: string;
  name: string;
  destinationId: string;
  destinationName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  description?: string;
  budget?: number;
  currency: string; // ex. "EUR"
}