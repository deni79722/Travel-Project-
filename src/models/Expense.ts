export interface Expense {
  id: string;
  tripId: string;
  userId: string;
  title: string;
  amount: number; // >= 0
  currency: string;
  category: string;
  date: string; // YYYY-MM-DD
  note?: string;
}