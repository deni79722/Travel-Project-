import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addFavourite,
  getFavourites,
  removeFavourite,
} from "../../services/favouriteService";
import type { Destination } from "../../models/Destination";
import type { Favourite } from "../../models/Favourite";
import { FavouriteList } from "../../features/favourites/FavouriteList";

interface FavouritesPageProps {
  userId?: string;
  destinations?: Destination[];
}

function formatFirestoreError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : fallback;
  if (raw.toLowerCase().includes("insufficient permissions") || raw.includes("permission-denied")) {
    return "Insufficient permissions to access Firestore favourites. Check Firestore security rules or sign-in state.";
  }
  return raw;
}

export function FavouritesPage({
  userId = "demo-user-1",
  destinations = [],
}: FavouritesPageProps) {
  const [favourites, setFavourites] = useState<Favourite[]>([]);
  const [destinationInput, setDestinationInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const destinationsById = useMemo(() => {
    const map: Record<string, Destination> = {};
    for (const dest of destinations) {
      map[dest.id] = dest;
    }
    return map;
  }, [destinations]);

  const loadFavourites = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getFavourites(userId);
      setFavourites(data);
    } catch (err) {
      setError(formatFirestoreError(err, "Failed to load favourites."));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadFavourites();
  }, [loadFavourites]);

  const isAlreadySaved = useMemo(() => {
    const normalized = destinationInput.trim().toLowerCase();
    if (!normalized) return false;
    return favourites.some((fav) => fav.destinationId.toLowerCase() === normalized);
  }, [destinationInput, favourites]);

  const visibleFavourites = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    if (!normalized) return favourites;
    return favourites.filter((fav) => {
      const dest = destinationsById[fav.destinationId];
      const matchesId = fav.destinationId.toLowerCase().includes(normalized);
      const matchesName = dest?.name.toLowerCase().includes(normalized) ?? false;
      const matchesCountry = dest?.country.toLowerCase().includes(normalized) ?? false;
      return matchesId || matchesName || matchesCountry;
    });
  }, [favourites, searchQuery, destinationsById]);

  async function handleAddFavourite(e: React.FormEvent) {
    e.preventDefault();
    const trimmedId = destinationInput.trim();
    if (!trimmedId) return;

    setSaving(true);
    setError(null);
    setStatusMessage(null);
    try {
      await addFavourite(userId, trimmedId);
      setDestinationInput("");
      setStatusMessage(`"${trimmedId}" saved to favourites.`);
      await loadFavourites();
    } catch (err) {
      setError(formatFirestoreError(err, "Failed to add favourite."));
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveFavourite(destinationId: string) {
    setError(null);
    setStatusMessage(null);
    try {
      await removeFavourite(userId, destinationId);
      setStatusMessage(`"${destinationId}" removed from favourites.`);
      await loadFavourites();
    } catch (err) {
      setError(formatFirestoreError(err, "Failed to remove favourite."));
    }
  }

  return (
    <div style={{ maxWidth: "940px", margin: "0 auto", padding: "24px 20px 52px" }}>
      <div
        style={{
          background: "linear-gradient(120deg, #be185d 0%, #e11d48 55%, #f97316 135%)",
          color: "#ffffff",
          borderRadius: "20px",
          padding: "24px 26px",
          marginBottom: "22px",
          boxShadow: "0 12px 28px -8px rgba(225, 29, 72, 0.25)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <div
            style={{
              fontSize: "0.78rem",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              opacity: 0.9,
              marginBottom: "4px",
            }}
          >
            Trip Planner · Wishlist
          </div>
          <h1 style={{ margin: 0, fontSize: "1.75rem", color: "#ffffff" }}>
            Favourite Destinations
          </h1>
          <p style={{ margin: "6px 0 0", fontSize: "0.88rem", opacity: 0.95 }}>
            Traveler ID: <strong>{userId}</strong>
          </p>
        </div>

        <div
          style={{
            backgroundColor: "rgba(255, 255, 255, 0.18)",
            border: "1px solid rgba(255, 255, 255, 0.35)",
            borderRadius: "14px",
            padding: "10px 16px",
            textAlign: "right",
          }}
        >
          <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Saved Places
          </div>
          <div style={{ fontSize: "1.35rem", fontWeight: 800 }}>{favourites.length}</div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            backgroundColor: "#fff1f2",
            border: "1px solid #fda4af",
            color: "#be123c",
            padding: "13px 16px",
            borderRadius: "12px",
            marginBottom: "18px",
            fontSize: "0.9rem",
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {statusMessage && !error && (
        <div
          role="status"
          style={{
            backgroundColor: "#fdf2f8",
            border: "1px solid #f9a8d4",
            color: "#9d174d",
            padding: "11px 16px",
            borderRadius: "12px",
            marginBottom: "18px",
            fontSize: "0.88rem",
            fontWeight: 600,
          }}
        >
          {statusMessage}
        </div>
      )}

      <form
        onSubmit={handleAddFavourite}
        style={{
          backgroundColor: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "16px",
          padding: "16px",
          marginBottom: "20px",
          boxShadow: "0 6px 18px rgba(15, 23, 42, 0.04)",
        }}
      >
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          {destinations.length > 0 ? (
            <select
              value={destinationInput}
              onChange={(e) => setDestinationInput(e.target.value)}
              aria-label="Select destination"
              style={{
                flex: 1,
                minWidth: "220px",
                padding: "9px 12px",
                borderRadius: "10px",
                border: "1px solid #cbd5e1",
                fontSize: "0.92rem",
                color: "#0f172a",
                backgroundColor: "#ffffff",
              }}
            >
              <option value="">Choose a destination...</option>
              {destinations.map((dest) => (
                <option key={dest.id} value={dest.id}>
                  {dest.name} ({dest.country})
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={destinationInput}
              onChange={(e) => setDestinationInput(e.target.value)}
              placeholder="Enter destination ID (e.g., amalfi-coast)"
              aria-label="Destination ID"
              style={{
                flex: 1,
                minWidth: "220px",
                padding: "9px 12px",
                borderRadius: "10px",
                border: "1px solid #cbd5e1",
                fontSize: "0.92rem",
                color: "#0f172a",
                backgroundColor: "#ffffff",
              }}
            />
          )}

          <button
            type="submit"
            disabled={saving || !destinationInput.trim()}
            style={{
              padding: "9px 20px",
              borderRadius: "10px",
              border: "none",
              background: "linear-gradient(135deg, #e11d48 0%, #f97316 100%)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "0.9rem",
              cursor: saving || !destinationInput.trim() ? "not-allowed" : "pointer",
              opacity: saving || !destinationInput.trim() ? 0.65 : 1,
            }}
          >
            {saving ? "Saving..." : isAlreadySaved ? "Update Saved Date" : "Add Favourite"}
          </button>
        </div>

        {isAlreadySaved && (
          <div style={{ fontSize: "0.8rem", color: "#be185d", marginTop: "8px", fontWeight: 500 }}>
            This destination is already in your favourites; saving will refresh its timestamp.
          </div>
        )}
      </form>

      {favourites.length > 0 && (
        <div style={{ marginBottom: "14px" }}>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter saved destinations..."
            aria-label="Filter saved destinations"
            style={{
              width: "100%",
              maxWidth: "340px",
              padding: "8px 12px",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              fontSize: "0.88rem",
              color: "#0f172a",
              backgroundColor: "#ffffff",
              boxSizing: "border-box",
            }}
          />
        </div>
      )}

      {loading ? (
        <p style={{ color: "#475569", fontWeight: 500 }}>Loading favourite destinations...</p>
      ) : (
        <FavouriteList
          favourites={visibleFavourites}
          destinationsById={destinationsById}
          totalCount={favourites.length}
          onRemove={handleRemoveFavourite}
          onClearSearch={() => setSearchQuery("")}
        />
      )}
    </div>
  );
}