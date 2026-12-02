import { useState } from "react";
import { addFavourite, removeFavourite } from "../../services/favouriteService";

interface FavouriteToggleButtonProps {
  userId: string;
  destinationId: string;
  isFavourite: boolean;
  onChanged?: (destinationId: string, nowFavourite: boolean) => void;
}

export function FavouriteToggleButton({
  userId,
  destinationId,
  isFavourite,
  onChanged,
}: FavouriteToggleButtonProps) {
  const [busy, setBusy] = useState(false);

  async function handleToggle() {
    if (busy || !userId || !destinationId) return;
    setBusy(true);
    try {
      if (isFavourite) {
        await removeFavourite(userId, destinationId);
        onChanged?.(destinationId, false);
      } else {
        await addFavourite(userId, destinationId);
        onChanged?.(destinationId, true);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleToggle()}
      disabled={busy}
      aria-pressed={isFavourite}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "7px 13px",
        borderRadius: "999px",
        border: isFavourite ? "1px solid #f43f5e" : "1px solid #cbd5e1",
        backgroundColor: isFavourite ? "#ffe4e6" : "#ffffff",
        color: isFavourite ? "#be123c" : "#334155",
        fontWeight: 700,
        fontSize: "0.84rem",
        cursor: busy ? "not-allowed" : "pointer",
        opacity: busy ? 0.65 : 1,
      }}
    >
      <span>{isFavourite ? "♥" : "♡"}</span>
      <span>{busy ? "..." : isFavourite ? "Saved" : "Save"}</span>
    </button>
  );
}