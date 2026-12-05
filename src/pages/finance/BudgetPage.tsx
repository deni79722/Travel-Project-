import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  addExpense,
  deleteExpense,
  getExpenses,
  updateExpense,
} from "../../services/expenseService";
import { getUserTrips } from "../../services/tripService";
import type { Expense } from "../../models/Expense";
import type { Trip } from "../../models/Trip";
import { BudgetSummaryCard } from "../../features/expenses/BudgetSummaryCard";
import { ExpenseForm, type ExpenseFormValues } from "../../features/expenses/ExpenseForm";
import { ExpenseList } from "../../features/expenses/ExpenseList";

interface BudgetPageProps {
  trip?: Trip;
  tripId?: string;
  userId?: string;
  initialBudget?: number;
  currency?: string;
  onTripBudgetChange?: (tripId: string, newBudget: number | undefined) => Promise<void> | void;
}

type SortOption = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";

function formatFirestoreError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : fallback;
  if (raw.toLowerCase().includes("insufficient permissions") || raw.includes("permission-denied")) {
    return "Insufficient permissions to access Firestore expenses. Check Firestore security rules or sign-in state.";
  }
  return raw;
}

export function BudgetPage({
  trip,
  tripId: propTripId,
  userId: propUserId,
  initialBudget,
  currency: propCurrency,
  onTripBudgetChange,
}: BudgetPageProps) {
  const [userTrips, setUserTrips] = useState<Trip[]>([]);
  const [standaloneTripId, setStandaloneTripId] = useState(propTripId ?? "demo-trip-1");

  const activeUserId = propUserId ?? trip?.ownerId ?? "demo-user-1";
  const activeTripId = trip?.id ?? propTripId ?? standaloneTripId;

  const selectedTrip = useMemo(() => {
    if (trip) return trip;
    return userTrips.find((t) => String(t.id) === activeTripId);
  }, [trip, userTrips, activeTripId]);

  const activeCurrency = selectedTrip?.currency ?? propCurrency ?? "EUR";

  const [budget, setBudget] = useState<number | undefined>(
    trip?.budget ?? initialBudget ?? 1500
  );
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("date-desc");

  // Load real trips for the logged-in user when in standalone mode
  useEffect(() => {
    let active = true;
    async function fetchTrips() {
      if (activeUserId === "demo-user-1") {
        setUserTrips([]);
        return;
      }
      try {
        const tripsList = await getUserTrips(activeUserId);
        if (!active) return;
        setUserTrips(tripsList);

        // If no propTripId was passed and current standaloneTripId is still demo-trip-1,
        // automatically switch to the user's first real trip if one exists
        if (!propTripId && tripsList.length > 0 && standaloneTripId === "demo-trip-1") {
          setStandaloneTripId(String(tripsList[0].id));
        }
      } catch {
        // Ignore trip list errors so budget page still works in standalone/demo mode
      }
    }
    void fetchTrips();
    return () => {
      active = false;
    };
  }, [activeUserId, propTripId, standaloneTripId]);

  useEffect(() => {
    if (selectedTrip?.budget !== undefined) {
      setBudget(selectedTrip.budget);
    } else if (trip) {
      setBudget(trip.budget);
    } else if (initialBudget !== undefined) {
      setBudget(initialBudget);
    }
  }, [selectedTrip, trip, initialBudget]);

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getExpenses(activeTripId);
      setExpenses(data);
    } catch (err) {
      setError(formatFirestoreError(err, "Failed to load expenses."));
    } finally {
      setLoading(false);
    }
  }, [activeTripId]);

  useEffect(() => {
    void loadExpenses();
  }, [loadExpenses]);

  const availableCategories = useMemo(() => {
    const unique = new Set<string>(expenses.map((item) => item.category.trim()).filter(Boolean));
    return ["ALL", ...Array.from(unique).sort()];
  }, [expenses]);

  const visibleExpenses = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filtered = expenses.filter((item) => {
      const matchesCategory =
        selectedCategory === "ALL" || item.category.trim() === selectedCategory;

      if (!matchesCategory) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const inTitle = item.title.toLowerCase().includes(normalizedQuery);
      const inNote = (item.note ?? "").toLowerCase().includes(normalizedQuery);
      const inCategory = item.category.toLowerCase().includes(normalizedQuery);
      return inTitle || inNote || inCategory;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "date-asc":
          return a.date.localeCompare(b.date);
        case "date-desc":
          return b.date.localeCompare(a.date);
        case "amount-asc":
          return a.amount - b.amount;
        case "amount-desc":
          return b.amount - a.amount;
        default:
          return 0;
      }
    });
  }, [expenses, searchQuery, selectedCategory, sortBy]);

  function handleResetFilters() {
    setSearchQuery("");
    setSelectedCategory("ALL");
    setSortBy("date-desc");
  }

  async function handleBudgetUpdate(newBudget: number | undefined) {
    setBudget(newBudget);
    if (onTripBudgetChange) {
      await onTripBudgetChange(activeTripId, newBudget);
    }
  }

  async function handleSaveExpense(values: ExpenseFormValues) {
    setSubmitting(true);
    setError(null);
    try {
      if (editingExpense) {
        await updateExpense(activeTripId, editingExpense.id, values);
        setEditingExpense(null);
      } else {
        await addExpense(activeTripId, {
          ...values,
          userId: activeUserId,
        });
      }
      await loadExpenses();
    } catch (err) {
      setError(formatFirestoreError(err, "Failed to save expense."));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteExpense(expenseId: string) {
    setError(null);
    try {
      await deleteExpense(activeTripId, expenseId);
      if (editingExpense?.id === expenseId) {
        setEditingExpense(null);
      }
      await loadExpenses();
    } catch (err) {
      setError(formatFirestoreError(err, "Failed to delete expense."));
    }
  }

  const hasActiveFilters =
    searchQuery.trim() !== "" || selectedCategory !== "ALL" || sortBy !== "date-desc";

  const overviewLink =
    trip?.id || propTripId ? `/trips/${activeTripId}/overview` : "/budget/overview";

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
            {selectedTrip
              ? `${selectedTrip.destinationName ?? ""} · ${selectedTrip.startDate} → ${selectedTrip.endDate}`
              : "Trip Planner · Finance"}
          </div>
          <h1 style={{ margin: 0, fontSize: "1.75rem", color: "#ffffff" }}>
            {selectedTrip ? `${selectedTrip.name} — Budget` : "Trip Budget & Expenses"}
          </h1>

          {trip || propTripId ? (
            <p style={{ margin: "6px 0 0", fontSize: "0.86rem", opacity: 0.92 }}>
              Trip ID: <strong>{activeTripId}</strong> · Traveler: <strong>{activeUserId}</strong>
            </p>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "10px", flexWrap: "wrap" }}>
              <label htmlFor="active-trip-select" style={{ fontSize: "0.86rem", fontWeight: 600 }}>
                Trip:
              </label>
              <select
                id="active-trip-select"
                value={standaloneTripId}
                onChange={(e) => setStandaloneTripId(e.target.value)}
                style={{
                  padding: "5px 10px",
                  borderRadius: "8px",
                  border: "1px solid rgba(255,255,255,0.45)",
                  backgroundColor: "rgba(255,255,255,0.95)",
                  color: "#0f172a",
                  fontWeight: 700,
                  fontSize: "0.86rem",
                }}
              >
                {userTrips.map((t) => (
                  <option key={String(t.id)} value={String(t.id)}>
                    {t.name} ({String(t.id)})
                  </option>
                ))}
                <option value="demo-trip-1">Demo Trip (demo-trip-1)</option>
              </select>
              <span style={{ fontSize: "0.8rem", opacity: 0.9 }}>
                · User: <strong>{activeUserId}</strong>
              </span>
            </div>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <Link
            to={overviewLink}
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
            Overview & Comparisons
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

      <BudgetSummaryCard
        budget={budget}
        currency={activeCurrency}
        expenses={expenses}
        onBudgetChange={(val) => void handleBudgetUpdate(val)}
      />

      <ExpenseForm
        defaultCurrency={activeCurrency}
        editingExpense={editingExpense}
        submitting={submitting}
        onSubmit={handleSaveExpense}
        onCancelEdit={() => setEditingExpense(null)}
      />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "12px",
        }}
      >
        <h3 style={{ margin: 0, fontSize: "1.1rem", color: "#0f172a" }}>
          Expense History ({visibleExpenses.length}
          {visibleExpenses.length !== expenses.length ? ` of ${expenses.length}` : ""})
        </h3>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleResetFilters}
            style={{
              padding: "5px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              backgroundColor: "#ffffff",
              color: "#334155",
              fontSize: "0.82rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "10px",
          backgroundColor: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "14px",
          padding: "14px",
          marginBottom: "16px",
          boxShadow: "0 4px 12px rgba(15, 23, 42, 0.03)",
        }}
      >
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search title or note..."
          aria-label="Search expenses"
          style={{
            padding: "8px 11px",
            borderRadius: "9px",
            border: "1px solid #cbd5e1",
            fontSize: "0.88rem",
            color: "#0f172a",
            backgroundColor: "#ffffff",
          }}
        />

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          aria-label="Filter by category"
          style={{
            padding: "8px 11px",
            borderRadius: "9px",
            border: "1px solid #cbd5e1",
            fontSize: "0.88rem",
            color: "#0f172a",
            backgroundColor: "#ffffff",
          }}
        >
          {availableCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === "ALL" ? "All categories" : cat}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          aria-label="Sort expenses"
          style={{
            padding: "8px 11px",
            borderRadius: "9px",
            border: "1px solid #cbd5e1",
            fontSize: "0.88rem",
            color: "#0f172a",
            backgroundColor: "#ffffff",
          }}
        >
          <option value="date-desc">Date: Newest first</option>
          <option value="date-asc">Date: Oldest first</option>
          <option value="amount-desc">Amount: High to low</option>
          <option value="amount-asc">Amount: Low to high</option>
        </select>
      </div>

      {loading ? (
        <p style={{ color: "#475569", fontWeight: 500 }}>Loading trip expenses...</p>
      ) : (
        <ExpenseList
          expenses={visibleExpenses}
          totalCount={expenses.length}
          onEdit={setEditingExpense}
          onDelete={handleDeleteExpense}
          onResetFilters={handleResetFilters}
        />
      )}
    </div>
  );
}