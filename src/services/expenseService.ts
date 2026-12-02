import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  updateDoc,
} from "firebase/firestore";
import { db } from "../firebase/firebase";
import type { Expense } from "../models/Expense";

function expensesCollectionRef(tripId: string) {
  return collection(db, "trips", tripId, "expenses");
}

export async function getExpenses(tripId: string): Promise<Expense[]> {
  const snapshot = await getDocs(expensesCollectionRef(tripId));
  return snapshot.docs.map((docSnap) => {
    const data = docSnap.data() as Omit<Expense, "id">;
    return {
      ...data,
      id: docSnap.id,
      tripId: data.tripId ?? tripId,
    };
  });
}

export async function addExpense(
  tripId: string,
  input: Omit<Expense, "id" | "tripId">
): Promise<string> {
  const docRef = await addDoc(expensesCollectionRef(tripId), {
    ...input,
    tripId,
  });
  return docRef.id;
}

export async function updateExpense(
  tripId: string,
  expenseId: string,
  changes: Partial<Expense>
): Promise<void> {
  const expenseDocRef = doc(db, "trips", tripId, "expenses", expenseId);
  await updateDoc(expenseDocRef, changes);
}

export async function deleteExpense(
  tripId: string,
  expenseId: string
): Promise<void> {
  const expenseDocRef = doc(db, "trips", tripId, "expenses", expenseId);
  await deleteDoc(expenseDocRef);
}