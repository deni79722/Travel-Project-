import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase/firebase";

export type ExpenseCategory = string;

export interface ItineraryExpenseOption {
  id: string;
  title: string;
  date?: string;
  category?: ExpenseCategory;
  suggestedAmount?: number;
}

function normalizeItineraryCategory(raw?: unknown): ExpenseCategory | undefined {
  if (!raw || typeof raw !== "string") return undefined;
  const val = raw.toLowerCase();

  if (
    val.includes("hotel") ||
    val.includes("stay") ||
    val.includes("accomm") ||
    val.includes("cazare") ||
    val.includes("lodging")
  ) {
    return "Accommodation";
  }

  if (
    val.includes("food") ||
    val.includes("rest") ||
    val.includes("dinner") ||
    val.includes("lunch") ||
    val.includes("breakfast") ||
    val.includes("cafe") ||
    val.includes("mas")
  ) {
    return "Food";
  }

  if (
    val.includes("flight") ||
    val.includes("train") ||
    val.includes("bus") ||
    val.includes("trans") ||
    val.includes("car") ||
    val.includes("ferry") ||
    val.includes("taxi")
  ) {
    return "Transport";
  }

  if (
    val.includes("activ") ||
    val.includes("tour") ||
    val.includes("ticket") ||
    val.includes("museum") ||
    val.includes("sight")
  ) {
    return "Activities";
  }

  return undefined;
}

export async function getItineraryOptionsForTrip(tripId: string): Promise<ItineraryExpenseOption[]> {
  if (!tripId) return [];

  const candidateSubcollections = ["itineraryItems", "itinerary", "activities", "items"];

  for (const subcollectionName of candidateSubcollections) {
    try {
      const snapshot = await getDocs(collection(db, "trips", tripId, subcollectionName));
      if (!snapshot.empty) {
        const result: ItineraryExpenseOption[] = [];

        for (const docSnap of snapshot.docs) {
          const data = docSnap.data() as Record<string, unknown>;

          const title =
            (typeof data.title === "string" && data.title.trim()) ||
            (typeof data.name === "string" && data.name.trim()) ||
            (typeof data.activity === "string" && data.activity.trim()) ||
            "";

          if (!title) continue;

          const rawDate =
            typeof data.date === "string" && data.date.trim()
              ? data.date.trim().slice(0, 10)
              : typeof data.startDate === "string" && data.startDate.trim()
                ? data.startDate.trim().slice(0, 10)
                : undefined;

          const numericCost =
            typeof data.cost === "number" && Number.isFinite(data.cost)
              ? data.cost
              : typeof data.price === "number" && Number.isFinite(data.price)
                ? data.price
                : typeof data.estimatedCost === "number" && Number.isFinite(data.estimatedCost)
                  ? data.estimatedCost
                  : undefined;

          result.push({
            id: docSnap.id,
            title,
            date: rawDate,
            category: normalizeItineraryCategory(data.category ?? data.type),
            suggestedAmount: numericCost,
          });
        }

        return result;
      }
    } catch {
      // Ignorăm dacă subcolecția nu există în acest trip
    }
  }

  return [];
}