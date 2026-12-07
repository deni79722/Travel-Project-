import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getExpenses } from "../../services/expenseService";
import { getUserTrips } from "../../services/tripService";
import type { Expense } from "../../models/Expense";
import type { Trip } from "../../models/Trip";

interface FinancialOverviewPageProps {
  trip?: Trip;
  tripId?: string;
  userId?: string;
  initialBudget?: number;
  currency?: string;
}

interface TripMeta {
  id: string;
  name: string;
  destinationName?: string;
  startDate?: string;
  endDate?: string;
  currency: string;
  budget?: number;
}

function getPeriodFromDate(dateStr?: string): string | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  if (/^\d{4}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 7);
  }
  return null;
}

function formatFirestoreError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : fallback;
  if (
    raw.toLowerCase().includes("insufficient permissions") ||
    raw.includes("permission-denied")
  ) {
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
  const [userTrips, setUserTrips] = useState<Trip[]>([]);
  const [standaloneTripId, setStandaloneTripId] = useState(
    propTripId ?? "demo-trip-1"
  );
  const [expensesByTrip, setExpensesByTrip] = useState<
    Record<string, Expense[]>
  >({});
  const hasAutoSelectedTrip = useRef(false);

  const activeTripId = trip?.id ?? propTripId ?? standaloneTripId;
  const activeUserId = propUserId ?? trip?.ownerId ?? "demo-user-1";

  const [selectedPeriod, setSelectedPeriod] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [justRefreshed, setJustRefreshed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    hasAutoSelectedTrip.current = false;
  }, [activeUserId]);

  const tripsListMeta = useMemo<TripMeta[]>(() => {
    const map = new Map<string, TripMeta>();

    for (const t of userTrips) {
      const id = String(t.id);
      map.set(id, {
        id,
        name: t.name,
        destinationName: t.destinationName,
        startDate: t.startDate,
        endDate: t.endDate,
        currency: t.currency ?? propCurrency ?? "EUR",
        budget: t.budget,
      });
    }

    if (trip) {
      const id = String(trip.id);
      map.set(id, {
        id,
        name: trip.name,
        destinationName: trip.destinationName,
        startDate: trip.startDate,
        endDate: trip.endDate,
        currency: trip.currency ?? propCurrency ?? "EUR",
        budget: trip.budget,
      });
    }

    if (map.size === 0) {
      map.set("demo-trip-1", {
        id: "demo-trip-1",
        name: "Demo Trip",
        destinationName: "Sample Destination",
        currency: propCurrency ?? "EUR",
        budget: initialBudget ?? 1500,
      });
    }

    return Array.from(map.values());
  }, [userTrips, trip, propCurrency, initialBudget]);

  const fetchOverviewPayload = useCallback(async () => {
    let loadedTrips: Trip[] = [];
    if (activeUserId !== "demo-user-1") {
      loadedTrips = await getUserTrips(activeUserId);
    }

    const idsToLoad = new Set<string>();
    for (const t of loadedTrips) {
      idsToLoad.add(String(t.id));
    }
    if (trip?.id) idsToLoad.add(String(trip.id));
    if (propTripId) idsToLoad.add(propTripId);
    if (idsToLoad.size === 0) idsToLoad.add("demo-trip-1");

    const entries = await Promise.all(
      Array.from(idsToLoad).map(async (id) => {
        try {
          const items = await getExpenses(id);
          return [id, [...items]] as const;
        } catch (err) {
          if (id !== "demo-trip-1") throw err;
          return [id, []] as const;
        }
      })
    );

    const nextMap: Record<string, Expense[]> = {};
    for (const [id, items] of entries) {
      nextMap[id] = [...items];
    }

    return { loadedTrips, nextMap };
  }, [activeUserId, trip, propTripId]);

  useEffect(() => {
    let active = true;

    async function loadInitial() {
      setLoading(true);
      setError(null);

      try {
        const { loadedTrips, nextMap } = await fetchOverviewPayload();
        if (!active) return;

        setUserTrips(loadedTrips);
        if (
          activeUserId !== "demo-user-1" &&
          !propTripId &&
          loadedTrips.length > 0 &&
          !hasAutoSelectedTrip.current
        ) {
          hasAutoSelectedTrip.current = true;
          setStandaloneTripId(String(loadedTrips[0].id));
        }
        setExpensesByTrip(nextMap);
      } catch (err) {
        if (active) {
          setError(
            formatFirestoreError(err, "Failed to load financial overview.")
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadInitial();

    return () => {
      active = false;
    };
  }, [fetchOverviewPayload, activeUserId, propTripId]);

  const handleManualRefresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);

    try {
      const { loadedTrips, nextMap } = await fetchOverviewPayload();
      setUserTrips(loadedTrips);
      if (
        activeUserId !== "demo-user-1" &&
        !propTripId &&
        loadedTrips.length > 0 &&
        !hasAutoSelectedTrip.current
      ) {
        hasAutoSelectedTrip.current = true;
        setStandaloneTripId(String(loadedTrips[0].id));
      }
      setExpensesByTrip(nextMap);
      setJustRefreshed(true);
      window.setTimeout(() => setJustRefreshed(false), 1500);
    } catch (err) {
      setError(
        formatFirestoreError(err, "Failed to load financial overview.")
      );
    } finally {
      setRefreshing(false);
    }
  }, [fetchOverviewPayload, activeUserId, propTripId]);

  const selectedTrip = useMemo<TripMeta>(() => {
    return (
      tripsListMeta.find((t) => t.id === activeTripId) ??
      tripsListMeta[0] ?? {
        id: activeTripId,
        name: trip?.name ?? "Trip",
        destinationName: trip?.destinationName ?? "",
        startDate: trip?.startDate,
        endDate: trip?.endDate,
        currency: propCurrency ?? "EUR",
        budget: trip?.budget ?? initialBudget,
      }
    );
  }, [tripsListMeta, activeTripId, trip, propCurrency, initialBudget]);

  const selectedTripExpenses = useMemo(() => {
    return [...(expensesByTrip[selectedTrip.id] ?? [])].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
  }, [expensesByTrip, selectedTrip.id]);

  const selectedTripSpent = useMemo(() => {
    return selectedTripExpenses.reduce(
      (sum, e) => sum + (Number.isFinite(e.amount) ? e.amount : 0),
      0
    );
  }, [selectedTripExpenses]);

  const expensesWithTripPeriod = useMemo(() => {
    const items: Array<{
      expense: Expense;
      trip: TripMeta;
      period: string | null;
    }> = [];

    for (const t of tripsListMeta) {
      const tripPeriod =
        getPeriodFromDate(t.startDate) ?? getPeriodFromDate(t.endDate);

      for (const exp of expensesByTrip[t.id] ?? []) {
        const effectivePeriod = tripPeriod ?? getPeriodFromDate(exp.date);
        items.push({
          expense: exp,
          trip: t,
          period: effectivePeriod,
        });
      }
    }

    return items;
  }, [tripsListMeta, expensesByTrip]);

  const availablePeriods = useMemo(() => {
    const set = new Set<string>();

    for (const t of tripsListMeta) {
      const pStart = getPeriodFromDate(t.startDate);
      const pEnd = getPeriodFromDate(t.endDate);
      if (pStart) set.add(pStart);
      if (pEnd) set.add(pEnd);
    }

    for (const item of expensesWithTripPeriod) {
      if (item.period) set.add(item.period);
      const expPeriod = getPeriodFromDate(item.expense.date);
      if (expPeriod) set.add(expPeriod);
    }

    return Array.from(set).sort();
  }, [tripsListMeta, expensesWithTripPeriod]);

  const periodExpenses = useMemo(() => {
    if (selectedPeriod === "ALL") {
      return expensesWithTripPeriod;
    }
    return expensesWithTripPeriod.filter(
      (item) => item.period === selectedPeriod
    );
  }, [expensesWithTripPeriod, selectedPeriod]);

  const periodTotal = useMemo(() => {
    return periodExpenses.reduce(
      (sum, item) =>
        sum + (Number.isFinite(item.expense.amount) ? item.expense.amount : 0),
      0
    );
  }, [periodExpenses]);

  const categoriesInPeriod = useMemo(() => {
    const map = new Map<
      string,
      { category: string; amount: number; count: number }
    >();
    for (const item of periodExpenses) {
      const key = (item.expense.category || "Other").trim();
      const prev = map.get(key) ?? { category: key, amount: 0, count: 0 };
      prev.amount += Number.isFinite(item.expense.amount)
        ? item.expense.amount
        : 0;
      prev.count += 1;
      map.set(key, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
  }, [periodExpenses]);

  const tripComparisonRows = useMemo(() => {
    const rows = tripsListMeta.map((t) => {
      const matchingItems = periodExpenses.filter(
        (item) => item.trip.id === t.id
      );
      const spent = matchingItems.reduce(
        (sum, item) =>
          sum + (Number.isFinite(item.expense.amount) ? item.expense.amount : 0),
        0
      );
      return {
        ...t,
        spent,
        count: matchingItems.length,
      };
    });

    const grandTotal = rows.reduce((sum, r) => sum + r.spent, 0);
    return rows.map((r) => ({
      ...r,
      percent: grandTotal > 0 ? (r.spent / grandTotal) * 100 : 0,
    }));
  }, [tripsListMeta, periodExpenses]);

  const displayCurrency = selectedTrip.currency || propCurrency || "EUR";
  const budgetLink =
    trip?.id || propTripId ? `/trips/${selectedTrip.id}/budget` : "/budget";

  return (
    <div style={{ maxWidth: "940px", margin: "0 auto", padding: "24px 20px 52px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          padding: "20px 24px",
          marginBottom: "22px",
          borderRadius: "16px",
          background:
            "linear-gradient(125deg, #f0fdfa 0%, #f0f9ff 55%, #fffbeb 100%)",
          border: "1px solid #bae6fd",
        }}
      >
        <div>
          <span
            style={{
              display: "inline-block",
              fontSize: "0.74rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "#0f766e",
              marginBottom: "4px",
            }}
          >
            Travel Journal · Finances
          </span>
          <h1 style={{ margin: 0, fontSize: "1.65rem", color: "#0f172a" }}>
            Financial Overview & Comparisons
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: "0.9rem", color: "#475569" }}>
            Trip expenses, spending comparisons, and category breakdown.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <Link
            to={budgetLink}
            style={{
              padding: "8px 14px",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              backgroundColor: "#ffffff",
              color: "#0f172a",
              fontSize: "0.86rem",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Back to Budget
          </Link>
          <button
            type="button"
            disabled={refreshing || loading}
            onClick={() => void handleManualRefresh()}
            style={{
              padding: "8px 14px",
              borderRadius: "10px",
              border: "1px solid #0f766e",
              backgroundColor: "#0f766e",
              color: "#ffffff",
              fontSize: "0.86rem",
              fontWeight: 600,
              cursor: refreshing || loading ? "not-allowed" : "pointer",
            }}
          >
            {refreshing
              ? "Refreshing..."
              : justRefreshed
                ? "Refreshed ✓"
                : "Refresh"}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            padding: "12px 16px",
            borderRadius: "10px",
            backgroundColor: "#fff1f2",
            color: "#be123c",
            border: "1px solid #fecdd3",
            marginBottom: "20px",
            fontSize: "0.88rem",
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <p style={{ color: "#64748b" }}>Loading overview...</p>
      ) : (
        <div style={{ display: "grid", gap: "22px" }}>
          <section
            style={{
              backgroundColor: "#ffffff",
              border: "1px solid #bae6fd",
              borderLeft: "4px solid #0284c7",
              borderRadius: "14px",
              padding: "18px 20px",
              boxShadow: "0 4px 14px rgba(2, 132, 199, 0.05)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: "12px",
                paddingBottom: "14px",
                borderBottom: "1px solid #e2e8f0",
                marginBottom: "14px",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    style={{
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      color: "#0284c7",
                    }}
                  >
                    Selected Trip:
                  </span>
                  {!(trip || propTripId) && tripsListMeta.length > 0 ? (
                    <select
                      aria-label="Choose trip"
                      value={selectedTrip.id}
                      onChange={(e) => setStandaloneTripId(e.target.value)}
                      style={{
                        padding: "6px 10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        backgroundColor: "#f0f9ff",
                        color: "#0f172a",
                        fontWeight: 700,
                        fontSize: "0.92rem",
                      }}
                    >
                      {tripsListMeta.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <strong style={{ fontSize: "1.05rem", color: "#0f172a" }}>
                      {selectedTrip.name}
                    </strong>
                  )}
                </div>

                {(selectedTrip.destinationName || selectedTrip.startDate) && (
                  <div
                    style={{
                      marginTop: "6px",
                      fontSize: "0.86rem",
                      color: "#475569",
                    }}
                  >
                    {selectedTrip.destinationName && (
                      <span style={{ fontWeight: 600, color: "#0f766e" }}>
                        · {selectedTrip.destinationName}
                      </span>
                    )}
                    {selectedTrip.startDate && (
                      <span style={{ marginLeft: "6px", color: "#64748b" }}>
                        ({selectedTrip.startDate}
                        {selectedTrip.endDate ? ` → ${selectedTrip.endDate}` : ""})
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div
                style={{
                  backgroundColor: "#f0f9ff",
                  border: "1px solid #bae6fd",
                  borderRadius: "10px",
                  padding: "8px 12px",
                  fontSize: "0.9rem",
                  color: "#0f172a",
                }}
              >
                Total spent:{" "}
                <strong style={{ color: "#0369a1" }}>
                  {selectedTripSpent.toFixed(2)} {displayCurrency}
                </strong>{" "}
                <span style={{ color: "#64748b", fontSize: "0.82rem" }}>
                  ({selectedTripExpenses.length}{" "}
                  {selectedTripExpenses.length === 1 ? "expense" : "expenses"})
                </span>
              </div>
            </div>

            {selectedTripExpenses.length === 0 ? (
              <p style={{ margin: 0, fontSize: "0.9rem", color: "#64748b" }}>
                No expenses for this trip yet.
              </p>
            ) : (
              <div style={{ display: "grid", gap: "6px" }}>
                {selectedTripExpenses.map((exp) => (
                  <div
                    key={exp.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      backgroundColor: "#f8fafc",
                      borderBottom: "1px solid #f1f5f9",
                      fontSize: "0.92rem",
                    }}
                  >
                    <div>
                      <span style={{ fontWeight: 600, color: "#0f172a" }}>
                        {exp.title}
                      </span>
                      <span
                        style={{
                          marginLeft: "10px",
                          fontSize: "0.8rem",
                          color: "#64748b",
                        }}
                      >
                        {exp.category || "Other"} · {exp.date || "—"}
                      </span>
                    </div>
                    <strong style={{ color: "#0f172a" }}>
                      {exp.amount.toFixed(2)} {exp.currency || displayCurrency}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section
            style={{
              backgroundColor: "#ffffff",
              border: "1px solid #99f6e4",
              borderLeft: "4px solid #0f766e",
              borderRadius: "14px",
              padding: "18px 20px",
              boxShadow: "0 4px 14px rgba(15, 118, 110, 0.05)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
                paddingBottom: "12px",
                borderBottom: "1px solid #e2e8f0",
                marginBottom: "18px",
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: "1.2rem", color: "#0f172a" }}>
                  Overview & Comparisons
                </h2>
                <p
                  style={{
                    margin: "2px 0 0",
                    fontSize: "0.84rem",
                    color: "#64748b",
                  }}
                >
                  {periodExpenses.length}{" "}
                  {periodExpenses.length === 1 ? "expense" : "expenses"} ·{" "}
                  <strong style={{ color: "#0f766e" }}>
                    {periodTotal.toFixed(2)} {displayCurrency}
                  </strong>{" "}
                  in{" "}
                  {selectedPeriod === "ALL" ? "all periods" : selectedPeriod}
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <label
                  htmlFor="period-filter"
                  style={{
                    fontSize: "0.85rem",
                    fontWeight: 700,
                    color: "#0f766e",
                  }}
                >
                  Period:
                </label>
                <select
                  id="period-filter"
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  style={{
                    padding: "6px 10px",
                    borderRadius: "8px",
                    border: "1px solid #99f6e4",
                    backgroundColor: "#f0fdfa",
                    color: "#0f172a",
                    fontWeight: 600,
                    fontSize: "0.88rem",
                  }}
                >
                  <option value="ALL">All periods</option>
                  {availablePeriods.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
                gap: "20px",
              }}
            >
              <div
                style={{
                  border: "1px solid #bae6fd",
                  borderRadius: "12px",
                  padding: "14px 16px",
                  backgroundColor: "#f0f9ff",
                }}
              >
                <h3
                  style={{
                    margin: "0 0 12px",
                    paddingBottom: "8px",
                    borderBottom: "1px solid #bae6fd",
                    fontSize: "0.95rem",
                    fontWeight: 700,
                    color: "#0369a1",
                  }}
                >
                  By Category (
                  {selectedPeriod === "ALL" ? "All periods" : selectedPeriod})
                </h3>

                {categoriesInPeriod.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "0.88rem", color: "#64748b" }}>
                    No expenses in this period.
                  </p>
                ) : (
                  <div style={{ display: "grid", gap: "12px" }}>
                    {categoriesInPeriod.map((cat) => {
                      const pct =
                        periodTotal > 0
                          ? ((cat.amount / periodTotal) * 100).toFixed(1)
                          : "0.0";
                      return (
                        <div key={cat.category}>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: "0.86rem",
                              marginBottom: "4px",
                            }}
                          >
                            <span>
                              <strong style={{ color: "#0f172a" }}>
                                {cat.category}
                              </strong>{" "}
                              <span
                                style={{ color: "#64748b", fontSize: "0.8rem" }}
                              >
                                ({cat.count})
                              </span>
                            </span>
                            <span style={{ fontWeight: 600, color: "#0f172a" }}>
                              {cat.amount.toFixed(2)} {displayCurrency}{" "}
                              <span
                                style={{ color: "#0284c7", fontSize: "0.8rem" }}
                              >
                                {pct}%
                              </span>
                            </span>
                          </div>
                          <div
                            style={{
                              height: "8px",
                              borderRadius: "999px",
                              backgroundColor: "#e0f2fe",
                              overflow: "hidden",
                            }}
                          >
                            <div
                              style={{
                                width: `${Math.min(100, Number(pct))}%`,
                                height: "100%",
                                borderRadius: "999px",
                                backgroundColor: "#0284c7",
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div
                style={{
                  border: "1px solid #fde68a",
                  borderRadius: "12px",
                  padding: "14px 16px",
                  backgroundColor: "#fffbeb",
                }}
              >
                <h3
                  style={{
                    margin: "0 0 12px",
                    paddingBottom: "8px",
                    borderBottom: "1px solid #fde68a",
                    fontSize: "0.95rem",
                    fontWeight: 700,
                    color: "#b45309",
                  }}
                >
                  Trip Comparison (
                  {selectedPeriod === "ALL" ? "All periods" : selectedPeriod})
                </h3>

                <div style={{ display: "grid", gap: "12px" }}>
                  {tripComparisonRows.map((row) => (
                    <div key={row.id}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "0.86rem",
                          marginBottom: "4px",
                        }}
                      >
                        <span>
                          <strong style={{ color: "#0f172a" }}>
                            {row.name}
                          </strong>{" "}
                          <span
                            style={{ color: "#64748b", fontSize: "0.8rem" }}
                          >
                            ({row.count} {row.count === 1 ? "item" : "items"})
                          </span>
                        </span>
                        <span style={{ fontWeight: 600, color: "#0f172a" }}>
                          {row.spent.toFixed(2)} {displayCurrency}{" "}
                          <span
                            style={{ color: "#b45309", fontSize: "0.8rem" }}
                          >
                            {row.percent.toFixed(1)}%
                          </span>
                        </span>
                      </div>
                      <div
                        style={{
                          height: "8px",
                          borderRadius: "999px",
                          backgroundColor: "#fef3c7",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            width: `${Math.min(100, row.percent)}%`,
                            height: "100%",
                            borderRadius: "999px",
                            backgroundColor: "#d97706",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}