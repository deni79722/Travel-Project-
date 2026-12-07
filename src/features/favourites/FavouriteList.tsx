import type { Destination } from "../../models/Destination";
import type { Favourite } from "../../models/Favourite";

interface FavouriteListProps {
  favourites: Favourite[];
  destinationsById?: Record<string, Destination>;
  totalCount: number;
  onRemove: (destinationId: string) => Promise<void>;
  onClearSearch: () => void;
}

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800";

export function FavouriteList({
  favourites,
  destinationsById = {},
  totalCount,
  onRemove,
  onClearSearch,
}: FavouriteListProps) {
  if (totalCount === 0) {
    return (
      <div
        style={{
          backgroundColor: "#ffffff",
          border: "2px dashed #fbcfe8",
          borderRadius: "16px",
          padding: "30px",
          textAlign: "center",
          color: "#475569",
          fontWeight: 500,
        }}
      >
        No favourite destinations saved yet. Add a destination above to build your wishlist!
      </div>
    );
  }

  if (favourites.length === 0) {
    return (
      <div
        style={{
          backgroundColor: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "16px",
          padding: "28px",
          textAlign: "center",
          color: "#475569",
        }}
      >
        <p style={{ margin: "0 0 12px", fontWeight: 600, color: "#0f172a" }}>
          No saved destinations match your search query.
        </p>
        <button
          type="button"
          onClick={onClearSearch}
          style={{
            padding: "8px 16px",
            borderRadius: "9px",
            border: "1px solid #f9a8d4",
            backgroundColor: "#fdf2f8",
            color: "#be185d",
            fontWeight: 600,
            fontSize: "0.85rem",
            cursor: "pointer",
          }}
        >
          Clear search
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: "12px" }}>
      {favourites.map((fav) => {
        const dest = destinationsById[fav.destinationId];
        return (
          <div
            key={fav.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "14px",
              flexWrap: "wrap",
              backgroundColor: "#ffffff",
              border: "1px solid #cbd5e1",
              borderLeft: "5px solid #ec4899",
              borderRadius: "14px",
              padding: "12px 16px",
              boxShadow: "0 6px 18px rgba(15, 23, 42, 0.04)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                minWidth: 0,
                flex: 1,
              }}
            >
              <img
                src={dest?.imageUrl || FALLBACK_IMAGE}
                alt={dest ? dest.name : fav.destinationId}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_IMAGE;
                }}
                style={{
                  width: "84px",
                  height: "64px",
                  objectFit: "cover",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  flexShrink: 0,
                }}
              />

              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    style={{
                      fontWeight: 700,
                      color: "#0f172a",
                      fontSize: "1.02rem",
                    }}
                  >
                    {dest ? `${dest.name}, ${dest.country}` : fav.destinationId}
                  </span>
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
                    Saved
                  </span>
                </div>

                {dest?.description && (
                  <p
                    style={{
                      margin: "4px 0 0",
                      fontSize: "0.86rem",
                      color: "#334155",
                    }}
                  >
                    {dest.description}
                  </p>
                )}

                <div
                  style={{
                    fontSize: "0.78rem",
                    color: "#64748b",
                    marginTop: "4px",
                  }}
                >
                  ID: <code>{fav.destinationId}</code> · Saved on{" "}
                  {new Date(fav.createdAt).toLocaleString()}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onRemove(fav.destinationId)}
              style={{
                padding: "7px 14px",
                borderRadius: "9px",
                border: "1px solid #fda4af",
                backgroundColor: "#fff1f2",
                color: "#be123c",
                fontSize: "0.84rem",
                fontWeight: 600,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              Remove
            </button>
          </div>
        );
      })}
    </div>
  );
}