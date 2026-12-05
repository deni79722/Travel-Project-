import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getExpenses } from "../../services/expenseService";
import type { Expense } from "../../models/Expense";
import type { Trip } from "../../models/Trip";
import { FinancialDashboard } from "../../features/expenses/FinancialDashboard";
import type { TripFinancialInput } from "../../utils/budgetCalculations";

interface FinancialOverviewPageProps {
  trip?: Trip;
  tripId?: string;
  userId?: string;
  initialBudget?: number;
  currency?: string;
}

function formatFirestoreError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : fallback;
  if (raw.toLowerCase().includes("insufficient permissions") || raw.includes("permission-denied")) {
    return "Insufficient permissions to access Firestore expenses. Check Firestore security rules or sign-in state.";
  }
  return raw;
}

export function FinancialOverviewPage({
  trip,
  tripId: propTripId,
  userId: propUserId,
  initialBudget,
  currency: propCurrency,
}: FinancialOverviewPageProps) {
  const [standaloneTripId, setStandaloneTripId] = useState(propTripId ?? "demo-trip-1");
  const activeTripId = trip?.id ?? propTripId ?? standaloneTripId;
  const activeUserId = propUserId ?? trip?.ownerId ?? "demo-user-1";
  const activeCurrency = trip?.currency ?? propCurrency ?? "EUR";
  const activeBudget = trip?.budget ?? initialBudget ?? 1500;

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getExpenses(activeTripId);
      setExpenses(data);
    } catch (err) {
      setError(formatFirestoreError(err, "Failed to load expenses for overview."));
    } finally {
      setLoading(false);
    }
  }, [activeTripId]);

  useEffect(() => {
    void loadExpenses();
  }, [loadExpenses]);

  const dashboardTripsData = useMemo<TripFinancialInput[]>(() => {
    const activeTripEntry: TripFinancialInput = {
      tripId: activeTripId,
      tripName: trip?.name ?? "Current Trip",
      destinationName: trip?.destinationName ?? "Demo Destination",
      currency: activeCurrency,
      budget: activeBudget,
      expenses,
    };

    if (trip || propTripId) {
      return [activeTripEntry];
    }

    return [
      activeTripEntry,
      {
        tripId: "demo-trip-2",
        tripName: "Rome Weekend",
        destinationName: "Rome, Italy",
        currency: activeCurrency,
        budget: 900,
        expenses: [
          {
            id: "demo-exp-201",
            tripId: "demo-trip-2",
            userId: activeUserId,
            title: "Boutique Hotel",
            amount: 420,
            currency: activeCurrency,
            category: "Accommodation",
            date: "2026-10-12",
          },
          {
            id: "demo-exp-202",
            tripId: "demo-trip-2",
            userId: activeUserId,
            title: "Trattoria Dinners",
            amount: 165,
            currency: activeCurrency,
            category: "Food",
            date: "2026-10-13",
          },
        ],
      },
      {
        tripId: "demo-trip-3",
        tripName: "Lisbon Escape",
        destinationName: "Lisbon, Portugal",
        currency: activeCurrency,
        budget: undefined,
        expenses: [
          {
            id: "demo-exp-301",
            tripId: "demo-trip-3",
            userId: activeUserId,
            title: "Roundtrip Flights",
            amount: 310,
            currency: activeCurrency,
            category: "Transport",
            date: "2026-11-04",
          },
        ],
      },
    ];
  }, [activeTripId, trip, propTripId, activeCurrency, activeBudget, expenses, activeUserId]);

  const budgetLink =
    trip?.id || propTripId ? `/trips/${activeTripId}/budget` : "/budget";

  return (
    <div style={{ maxWidth: "940px", margin: "0 auto", padding: "24px 20px 52px" }}>
      <div
        style={{
          background: "linear-gradient(120deg, #0f766e 0%, #0284c7 55%, #f59e0b 135%)",
          color: "#ffffff",
          borderRadius: "20px",
          padding: "24px 26px",
          marginBottom: "22px",
          boxShadow: "0 12px 28px -8px rgba(2, 132, 199, 0.28)",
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
            Trip Planner · Analytics & Comparisons
          </div>
          <h1 style={{ margin: 0, fontSize: "1.75rem", color: "#ffffff" }}>
            Financial Overview & Comparisons
          </h1>

          {trip || propTripId ? (
            <p style={{ margin: "6px 0 0", fontSize: "0.86rem", opacity: 0.92 }}>
              Trip ID: <strong>{activeTripId}</strong>
            </p>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "10px" }}>
              <label htmlFor="overview-trip-input" style={{ fontSize: "0.86rem", fontWeight: 600 }}>
                Trip ID:
              </label>
              <input
                id="overview-trip-input"
                type="text"
                value={standaloneTripId}
                onChange={(e) => setStandaloneTripId(e.target.value.trim() || "demo-trip-1")}
                style={{
                  padding: "5px 10px",
                  borderRadius: "8px",
                  border: "1px solid rgba(255,255,255,0.45)",
                  backgroundColor: "rgba(255,255,255,0.95)",
                  color: "#0f172a",
                  fontWeight: 700,
                  fontSize: "0.86rem",
                }}
              />
            </div>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <Link
            to={budgetLink}
            style={{
              padding: "9px 14px",
              borderRadius: "10px",
              border: "1px solid rgba(255,255,255,0.65)",
              backgroundColor: "#ffffff",
              color: "#0f172a",
              fontSize: "0.86rem",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            Back to Budget & Expenses
          </Link>

          <button
            type="button"
            onClick={() => void loadExpenses()}
            style={{
              padding: "9px 16px",
              borderRadius: "10px",
              border: "1px solid rgba(255,255,255,0.5)",
              backgroundColor: "rgba(255,255,255,0.18)",
              color: "#ffffff",
              fontSize: "0.88rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Refresh Data
          </button>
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
            marginBottom: "20px",
            fontSize: "0.9rem",
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <p style={{ color: "#475569", fontWeight: 500 }}>Loading financial overview...</p>
      ) : (
        <FinancialDashboard tripsData={dashboardTripsData} currency={activeCurrency} />
      )}
    </div>
  );
}