import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getFavourites,
  removeFavourite,
} from "../../services/favouriteService";
import type { Destination } from "../../models/Destination";
import type { Favourite } from "../../models/Favourite";
import { FavouriteList } from "../../features/favourites/FavouriteList";
import { FavouriteToggleButton } from "../../features/favourites/FavouriteToggleButton";

interface FavouritesPageProps {
  userId?: string;
  destinations?: Destination[];
}

type SortOption = "newest" | "oldest" | "name";

const FALLBACK_DESTINATION_IMAGE =
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800";

const STATUS_MESSAGE_DURATION_MS = 3500;

function formatFirestoreError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : fallback;
  if (
    raw.toLowerCase().includes("insufficient permissions") ||
    raw.includes("permission-denied")
  ) {
    return "Insufficient permissions to access Firestore favourites. Check Firestore security rules or sign-in state.";
  }
  return raw;
}

export function FavouritesPage({
  userId,
  destinations = [],
}: FavouritesPageProps) {
  const activeUserId = userId || "demo-user-1";

  const [favourites, setFavourites] = useState<Favourite[]>([]);
  const [destinationInput, setDestinationInput] = useState("");
  const [warnIfAlreadySaved, setWarnIfAlreadySaved] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const destinationsById = useMemo(() => {
    const map: Record<string, Destination> = {};
    for (const dest of destinations) {
      map[dest.id] = dest;
    }
    return map;
  }, [destinations]);

  const selectedDestination = destinationInput
    ? destinationsById[destinationInput]
    : undefined;

  useEffect(() => {
    let active = true;

    async function fetchInitialFavourites() {
      setLoading(true);
      setError(null);
      try {
        const data = await getFavourites(activeUserId);
        if (active) {
          setFavourites(data);
        }
      } catch (err) {
        if (active) {
          setError(formatFirestoreError(err, "Failed to load favourites."));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchInitialFavourites();

    return () => {
      active = false;
    };
  }, [activeUserId]);

  const refreshFavourites = useCallback(async () => {
    setError(null);
    try {
      const data = await getFavourites(activeUserId);
      setFavourites(data);
    } catch (err) {
      setError(formatFirestoreError(err, "Failed to load favourites."));
    }
  }, [activeUserId]);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => {
      setStatusMessage(null);
    }, STATUS_MESSAGE_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  const isAlreadySaved = useMemo(() => {
    const normalized = destinationInput.trim().toLowerCase();
    if (!normalized) return false;
    return favourites.some(
      (fav) => fav.destinationId.toLowerCase() === normalized
    );
  }, [destinationInput, favourites]);

  const availableCountries = useMemo(() => {
    const set = new Set<string>();
    for (const fav of favourites) {
      const country = destinationsById[fav.destinationId]?.country;
      if (country) {
        set.add(country);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [favourites, destinationsById]);

  const visibleFavourites = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();

    const filtered = favourites.filter((fav) => {
      const dest = destinationsById[fav.destinationId];
      if (selectedCountry !== "ALL" && dest?.country !== selectedCountry) {
        return false;
      }
      if (!normalized) return true;

      const matchesId = fav.destinationId.toLowerCase().includes(normalized);
      const matchesName =
        dest?.name.toLowerCase().includes(normalized) ?? false;
      const matchesCountry =
        dest?.country.toLowerCase().includes(normalized) ?? false;
      return matchesId || matchesName || matchesCountry;
    });

    const sorted = [...filtered];
    if (sortBy === "newest") {
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } else if (sortBy === "oldest") {
      sorted.sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    } else if (sortBy === "name") {
      sorted.sort((a, b) => {
        const nameA = destinationsById[a.destinationId]?.name ?? a.destinationId;
        const nameB = destinationsById[b.destinationId]?.name ?? b.destinationId;
        return nameA.localeCompare(nameB);
      });
    }

    return sorted;
  }, [favourites, searchQuery, selectedCountry, sortBy, destinationsById]);

  function handleDestinationChange(nextValue: string) {
    setDestinationInput(nextValue);
    const normalized = nextValue.trim().toLowerCase();
    const alreadyExists =
      Boolean(normalized) &&
      favourites.some((fav) => fav.destinationId.toLowerCase() === normalized);
    setWarnIfAlreadySaved(alreadyExists);
  }

  function handleClearSelection() {
    setDestinationInput("");
    setWarnIfAlreadySaved(false);
  }

  function handleToggleChanged(destId: string, nowFavourite: boolean) {
    const label = destinationsById[destId]
      ? `${destinationsById[destId].name}, ${destinationsById[destId].country}`
      : destId;
    setError(null);
    setWarnIfAlreadySaved(false);
    setStatusMessage(
      nowFavourite
        ? `"${label}" saved to favourites.`
        : `"${label}" removed from favourites.`
    );
    void refreshFavourites();
  }

  async function handleRemoveFavourite(destinationId: string) {
    const label = destinationsById[destinationId]
      ? `${destinationsById[destinationId].name}, ${destinationsById[destinationId].country}`
      : destinationId;

    setError(null);
    setStatusMessage(null);
    try {
      await removeFavourite(activeUserId, destinationId);
      if (destinationInput.trim().toLowerCase() === destinationId.toLowerCase()) {
        setWarnIfAlreadySaved(false);
      }
      setStatusMessage(`"${label}" removed from favourites.`);
      await refreshFavourites();
    } catch (err) {
      setError(formatFirestoreError(err, "Failed to remove favourite."));
    }
  }

  function handleClearFilters() {
    setSearchQuery("");
    setSelectedCountry("ALL");
  }

  return (
    <div style={{ maxWidth: "940px", margin: "0 auto", padding: "24px 20px 52px" }}>
      <div
        style={{
          background:
            "linear-gradient(120deg, #be185d 0%, #e11d48 55%, #f97316 135%)",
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
            Traveler ID: <strong>{activeUserId}</strong>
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
          <div
            style={{
              fontSize: "0.75rem",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            Saved Places
          </div>
          <div style={{ fontSize: "1.35rem", fontWeight: 800 }}>
            {favourites.length}
          </div>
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

      <div
        style={{
          backgroundColor: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "16px",
          padding: "16px",
          marginBottom: "20px",
          boxShadow: "0 6px 18px rgba(15, 23, 42, 0.04)",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          {destinations.length > 0 ? (
            <select
              value={destinationInput}
              onChange={(e) => handleDestinationChange(e.target.value)}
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
              onChange={(e) => handleDestinationChange(e.target.value)}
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

          {destinationInput.trim() ? (
            <FavouriteToggleButton
              userId={activeUserId}
              destinationId={destinationInput.trim()}
              isFavourite={isAlreadySaved}
              onChanged={handleToggleChanged}
            />
          ) : (
            <button
              type="button"
              disabled
              style={{
                padding: "9px 16px",
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                backgroundColor: "#f8fafc",
                color: "#94a3b8",
                fontWeight: 700,
                fontSize: "0.88rem",
                cursor: "not-allowed",
              }}
            >
              ♡ Save
            </button>
          )}
        </div>

        {warnIfAlreadySaved && (
          <div
            style={{
              fontSize: "0.8rem",
              color: "#be185d",
              marginTop: "8px",
              fontWeight: 500,
            }}
          >
            This destination is already in your favourites; saving will refresh
            its timestamp.
          </div>
        )}

        {selectedDestination && (
          <div
            style={{
              marginTop: "14px",
              paddingTop: "14px",
              borderTop: "1px solid #e2e8f0",
              display: "flex",
              gap: "16px",
              alignItems: "flex-start",
              flexWrap: "wrap",
            }}
          >
            <img
              src={selectedDestination.imageUrl || FALLBACK_DESTINATION_IMAGE}
              alt={selectedDestination.name}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = FALLBACK_DESTINATION_IMAGE;
              }}
              style={{
                width: "200px",
                height: "130px",
                objectFit: "cover",
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                flexShrink: 0,
              }}
            />

            <div style={{ flex: 1, minWidth: "220px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                  flexWrap: "wrap",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    flexWrap: "wrap",
                  }}
                >
                  <h2
                    style={{
                      margin: 0,
                      fontSize: "1.15rem",
                      color: "#0f172a",
                    }}
                  >
                    {selectedDestination.name}
                  </h2>
                  {isAlreadySaved && (
                    <span
                      style={{
                        fontSize: "0.74rem",
                        fontWeight: 700,
                        color: "#be185d",
                        backgroundColor: "#fce7f3",
                        padding: "2px 8px",
                        borderRadius: "999px",
                      }}
                    >
                      ♥ Saved
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleClearSelection}
                  style={{
                    padding: "5px 11px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    backgroundColor: "#f8fafc",
                    color: "#475569",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Hide preview
                </button>
              </div>

              <div
                style={{
                  fontSize: "0.86rem",
                  color: "#64748b",
                  marginTop: "2px",
                  fontWeight: 600,
                }}
              >
                {selectedDestination.country}
              </div>

              {selectedDestination.description && (
                <p
                  style={{
                    margin: "8px 0 0",
                    fontSize: "0.88rem",
                    lineHeight: 1.55,
                    color: "#334155",
                  }}
                >
                  {selectedDestination.description}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {favourites.length > 0 && (
        <div
          style={{
            marginBottom: "14px",
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter saved destinations..."
            aria-label="Filter saved destinations"
            style={{
              flex: 1,
              minWidth: "200px",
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

          {availableCountries.length > 0 && (
            <select
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              aria-label="Filter by country"
              style={{
                padding: "8px 12px",
                borderRadius: "10px",
                border: "1px solid #cbd5e1",
                fontSize: "0.88rem",
                color: "#0f172a",
                backgroundColor: "#ffffff",
              }}
            >
              <option value="ALL">All countries</option>
              {availableCountries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort saved destinations"
            style={{
              padding: "8px 12px",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              fontSize: "0.88rem",
              color: "#0f172a",
              backgroundColor: "#ffffff",
            }}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      )}

      {loading ? (
        <p style={{ color: "#475569", fontWeight: 500 }}>
          Loading favourite destinations...
        </p>
      ) : (
        <FavouriteList
          favourites={visibleFavourites}
          destinationsById={destinationsById}
          totalCount={favourites.length}
          onRemove={handleRemoveFavourite}
          onClearSearch={handleClearFilters}
        />
      )}
    </div>
  );
}