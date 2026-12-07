import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  addExpense,
  deleteExpense,
  getExpenses,
  updateExpense,
} from "../../services/expenseService";
import { getUserTrips } from "../../services/tripService";
import { sendNotificationEmail } from "../../services/emailService";
import type { Expense } from "../../models/Expense";
import type { Trip } from "../../models/Trip";
import { BudgetSummaryCard } from "../../features/expenses/BudgetSummaryCard";
import { ExpenseForm, type ExpenseFormValues } from "../../features/expenses/ExpenseForm";
import { ExpenseList } from "../../features/expenses/ExpenseList";

interface BudgetPageProps {
  trip?: Trip;
  tripId?: string;
  userId?: string;
  userEmail?: string;
  userName?: string;
  initialBudget?: number;
  currency?: string;
  onTripBudgetChange?: (tripId: string, newBudget: number | undefined) => Promise<void> | void;
}

type SortOption = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";

const BUDGET_ALERT_THRESHOLD = 0.8;
const BUDGET_STORAGE_PREFIX = "travel_project_budget_override_";

function readStoredBudget(tripKey: string): number | undefined | null {
  try {
    const raw = window.localStorage.getItem(`${BUDGET_STORAGE_PREFIX}${tripKey}`);
    if (raw === null) return null;
    if (raw === "undefined") return undefined;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredBudget(tripKey: string, value: number | undefined): void {
  try {
    const key = `${BUDGET_STORAGE_PREFIX}${tripKey}`;
    if (value === undefined) {
      window.localStorage.setItem(key, "undefined");
    } else {
      window.localStorage.setItem(key, String(value));
    }
  } catch {
    // Ignore storage errors (private mode or restricted storage)
  }
}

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
  userEmail,
  userName,
  initialBudget,
  currency: propCurrency,
  onTripBudgetChange,
}: BudgetPageProps) {
  const [userTrips, setUserTrips] = useState<Trip[]>([]);
  const [standaloneTripId, setStandaloneTripId] = useState(propTripId ?? "demo-trip-1");
  const hasAutoSelectedTrip = useRef(false);
  const lastAlertedTripKey = useRef<string | null>(null);

  const activeUserId = propUserId ?? trip?.ownerId ?? "demo-user-1";
  const activeTripId = trip?.id ?? propTripId ?? standaloneTripId;
  const recipientEmail = (userEmail ?? "timeea.grigorean@student.upt.ro").trim();

  const selectedTrip = useMemo(() => {
    if (trip) return trip;
    return userTrips.find((t) => String(t.id) === activeTripId);
  }, [trip, userTrips, activeTripId]);

  const activeCurrency = selectedTrip?.currency ?? propCurrency ?? "EUR";

  const derivedBudget = useMemo<number | undefined>(() => {
    if (selectedTrip?.budget !== undefined) return selectedTrip.budget;
    if (trip?.budget !== undefined) return trip.budget;
    if (initialBudget !== undefined) return initialBudget;
    return 1500;
  }, [selectedTrip, trip, initialBudget]);

const [customBudgetOverride, setCustomBudgetOverride] = useState<{
    tripKey: string;
    value: number | undefined;
  } | null>(null);

  const budget = useMemo<number | undefined>(() => {
    if (customBudgetOverride && customBudgetOverride.tripKey === activeTripId) {
      return customBudgetOverride.value;
    }
    const stored = readStoredBudget(activeTripId);
    if (stored !== null) {
      return stored;
    }
    return derivedBudget;
  }, [customBudgetOverride, activeTripId, derivedBudget]);

  const setBudget = useCallback(
    (nextBudget: number | undefined) => {
      setCustomBudgetOverride({ tripKey: activeTripId, value: nextBudget });
      writeStoredBudget(activeTripId, nextBudget);
    },
    [activeTripId]
  );
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [justRefreshed, setJustRefreshed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("date-desc");

  useEffect(() => {
    hasAutoSelectedTrip.current = false;
  }, [activeUserId]);

  useEffect(() => {
    let active = true;

    async function fetchUserTrips() {
      if (activeUserId === "demo-user-1") {
        if (active) setUserTrips([]);
        return;
      }
      try {
        const tripsList = await getUserTrips(activeUserId);
        if (!active) return;
        setUserTrips(tripsList);

        if (!propTripId && tripsList.length > 0 && !hasAutoSelectedTrip.current) {
          hasAutoSelectedTrip.current = true;
          setStandaloneTripId(String(tripsList[0].id));
        }
      } catch {
        // Ignore trip list errors so budget page still works in standalone/demo mode
      }
    }

    void fetchUserTrips();
    return () => {
      active = false;
    };
  }, [activeUserId, propTripId]);

  useEffect(() => {
    let active = true;

    async function fetchInitialExpenses() {
      setLoading(true);
      setError(null);
      try {
        const data = await getExpenses(activeTripId);
        if (active) {
          setExpenses(data);
        }
      } catch (err) {
        if (active) {
          setError(formatFirestoreError(err, "Failed to load expenses."));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchInitialExpenses();
    return () => {
      active = false;
    };
  }, [activeTripId]);

  const refreshExpenses = useCallback(
    async (isManualRefresh = false): Promise<Expense[]> => {
      if (isManualRefresh) {
        setRefreshing(true);
      }
      setError(null);
      try {
        const data = await getExpenses(activeTripId);
        setExpenses(data);
        if (isManualRefresh) {
          setJustRefreshed(true);
          window.setTimeout(() => setJustRefreshed(false), 1500);
        }
        return data;
      } catch (err) {
        setError(formatFirestoreError(err, "Failed to load expenses."));
        return [];
      } finally {
        if (isManualRefresh) {
          setRefreshing(false);
        }
      }
    },
    [activeTripId]
  );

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
    lastAlertedTripKey.current = null;
    if (onTripBudgetChange) {
      await onTripBudgetChange(activeTripId, newBudget);
    }
  }

  async function maybeSendBudgetAlert(updatedExpenses: Expense[]) {
    if (!budget || budget <= 0 || !recipientEmail) {
      return;
    }

    const totalSpent = updatedExpenses.reduce((sum, item) => sum + item.amount, 0);
    const ratio = totalSpent / budget;

    if (ratio < BUDGET_ALERT_THRESHOLD) {
      lastAlertedTripKey.current = null;
      return;
    }

    const percent = Math.round(ratio * 100);
    const isExceeded = totalSpent > budget;
    const alertState = isExceeded ? "exceeded" : "threshold";
    const alertKey = `${activeTripId}:${budget}:${alertState}:${percent}`;

    if (lastAlertedTripKey.current === alertKey) {
      return;
    }

    const tripLabel = selectedTrip?.name ?? activeTripId;

    try {
      const sent = await sendNotificationEmail({
        toEmail: recipientEmail,
        toName: userName ?? activeUserId,
        subject: isExceeded
          ? `Budget exceeded for ${tripLabel}`
          : `Budget alert (${percent}%) for ${tripLabel}`,
        message: `You have spent ${totalSpent} ${activeCurrency} out of ${budget} ${activeCurrency} (${percent}%) on "${tripLabel}".`,
      });
      if (sent) {
        lastAlertedTripKey.current = alertKey;
      }
    } catch (notifyErr) {
      console.warn("Budget email notification failed:", notifyErr);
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
      const latestExpenses = await refreshExpenses(false);
      await maybeSendBudgetAlert(latestExpenses);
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
      const latestExpenses = await refreshExpenses(false);
      const totalSpent = latestExpenses.reduce((sum, item) => sum + item.amount, 0);
      if (!budget || budget <= 0 || totalSpent / budget < BUDGET_ALERT_THRESHOLD) {
        lastAlertedTripKey.current = null;
      }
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
                onChange={(e) => {
                  setEditingExpense(null);
                  setStandaloneTripId(e.target.value);
                }}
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
                    {t.name}
                  </option>
                ))}
                <option value="demo-trip-1">Demo Trip</option>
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
            disabled={refreshing || loading}
            onClick={() => void refreshExpenses(true)}
            style={{
              padding: "9px 16px",
              borderRadius: "10px",
              border: "1px solid rgba(255,255,255,0.5)",
              backgroundColor: "rgba(255,255,255,0.18)",
              color: "#ffffff",
              fontSize: "0.88rem",
              fontWeight: 700,
              cursor: refreshing || loading ? "not-allowed" : "pointer",
              opacity: refreshing || loading ? 0.75 : 1,
            }}
          >
            {refreshing ? "Refreshing..." : justRefreshed ? "Refreshed ✓" : "Refresh Data"}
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
        key={editingExpense?.id ?? "new"}
        defaultCurrency={activeCurrency}
        budget={budget}
        expenses={expenses}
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