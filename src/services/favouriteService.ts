import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
} from "firebase/firestore";
import { db } from "../firebase/firebase";
import type { Favourite } from "../models/Favourite";

function favouritesCollectionRef(userId: string) {
  return collection(db, "users", userId, "favourites");
}

export async function getFavourites(userId: string): Promise<Favourite[]> {
  const snapshot = await getDocs(favouritesCollectionRef(userId));
  return snapshot.docs.map((docSnap) => {
    const data = docSnap.data() as Omit<Favourite, "id">;
    return {
      ...data,
      id: docSnap.id,
      userId: data.userId ?? userId,
      destinationId: data.destinationId ?? docSnap.id,
    };
  });
}

export async function addFavourite(
  userId: string,
  destinationId: string
): Promise<void> {
  const favDocRef = doc(db, "users", userId, "favourites", destinationId);
  const payload: Favourite = {
    id: destinationId,
    userId,
    destinationId,
    createdAt: new Date().toISOString(),
  };
  await setDoc(favDocRef, payload);
}

export async function removeFavourite(
  userId: string,
  destinationId: string
): Promise<void> {
  const favDocRef = doc(db, "users", userId, "favourites", destinationId);
  await deleteDoc(favDocRef);
}