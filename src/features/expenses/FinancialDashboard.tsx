import { useMemo, useState } from "react";
import {
  calculateBudgetSummary,
  calculatePeriodComparisons,
  calculateTripComparisons,
  type TripFinancialInput,
} from "../../utils/budgetCalculations";
import "./travelFinances.css";

interface FinancialDashboardProps {
  tripsData: TripFinancialInput[];
  currency: string;
}

type ComparisonTab = "trips" | "periods";

const CATEGORY_PALETTE = ["#0284c7", "#0d9488", "#f59e0b", "#8b5cf6", "#ec4899", "#10b981"];

function formatMoney(amount: number, currency: string): string {
  return `${amount.toFixed(2)} ${currency}`;
}

export function FinancialDashboard({ tripsData, currency }: FinancialDashboardProps) {
  const [activeTab, setActiveTab] = useState<ComparisonTab>("trips");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("ALL");

  const allExpenses = useMemo(
    () => tripsData.flatMap((tripItem) => tripItem.expenses),
    [tripsData]
  );

  const filteredExpenses = useMemo(() => {
    if (selectedPeriod === "ALL") {
      return allExpenses;
    }
    return allExpenses.filter((exp) => exp.date.startsWith(selectedPeriod));
  }, [allExpenses, selectedPeriod]);

  const totalBudget = useMemo(() => {
    let sum = 0;
    let hasAny = false;
    for (const t of tripsData) {
      if (typeof t.budget === "number" && Number.isFinite(t.budget)) {
        sum += t.budget;
        hasAny = true;
      }
    }
    return hasAny ? sum : null;
  }, [tripsData]);

  const globalSummary = useMemo(
    () => calculateBudgetSummary(totalBudget ?? undefined, filteredExpenses),
    [totalBudget, filteredExpenses]
  );

  const tripComparisons = useMemo(
    () => calculateTripComparisons(tripsData),
    [tripsData]
  );

  const periodComparisons = useMemo(
    () => calculatePeriodComparisons(allExpenses),
    [allExpenses]
  );

  const categoryEntries = useMemo(() => {
    return Object.entries(globalSummary.byCategory).sort((a, b) => b[1] - a[1]);
  }, [globalSummary.byCategory]);

  const maxCategoryValue = useMemo(
    () => Math.max(0, ...categoryEntries.map(([, value]) => value)),
    [categoryEntries]
  );

  const maxTripSpent = useMemo(
    () => Math.max(0, ...tripComparisons.map((row) => row.totalSpent)),
    [tripComparisons]
  );

  const maxPeriodSpent = useMemo(
    () => Math.max(0, ...periodComparisons.map((row) => row.totalSpent)),
    [periodComparisons]
  );

  return (
    <section
      aria-label="Financial Dashboard"
      style={{
        backgroundColor: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "18px",
        padding: "22px",
        marginBottom: "22px",
        boxShadow: "0 8px 24px rgba(15, 23, 42, 0.05)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
        <h2 style={{ margin: 0, fontSize: "1.3rem", color: "#0f172a" }}>
          Financial Overview & Comparisons
        </h2>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <label
            htmlFor="dashboard-period-filter"
            style={{ fontSize: "0.84rem", fontWeight: 600, color: "#334155" }}
          >
            Period:
          </label>
          <select
            id="dashboard-period-filter"
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            style={{
              padding: "7px 11px",
              borderRadius: "9px",
              border: "1px solid #cbd5e1",
              backgroundColor: "#f8fafc",
              color: "#0f172a",
              fontSize: "0.86rem",
              fontWeight: 600,
            }}
          >
            <option value="ALL">All periods ({allExpenses.length})</option>
            {periodComparisons.map((p) => (
              <option key={p.period} value={p.period}>
                {p.period} ({p.expenseCount})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        <div
          style={{
            backgroundColor: "#f0f9ff",
            border: "1px solid #bae6fd",
            borderRadius: "14px",
            padding: "14px",
          }}
        >
          <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#0369a1" }}>
            Total Spent {selectedPeriod !== "ALL" ? `(${selectedPeriod})` : "(All Trips)"}
          </div>
          <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
            {formatMoney(globalSummary.totalSpent, currency)}
          </div>
        </div>

        <div
          style={{
            backgroundColor: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderRadius: "14px",
            padding: "14px",
          }}
        >
          <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#15803d" }}>
            Combined Budgets
          </div>
          <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
            {totalBudget !== null ? formatMoney(totalBudget, currency) : "No budget set"}
          </div>
        </div>

        <div
          style={{
            backgroundColor: "#fefce8",
            border: "1px solid #fde047",
            borderRadius: "14px",
            padding: "14px",
          }}
        >
          <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#a16207" }}>
            Tracked Trips / Expenses
          </div>
          <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
            {tripsData.length} trips · {filteredExpenses.length} items
          </div>
        </div>
      </div>

      <div
        style={{
          backgroundColor: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "16px",
          marginBottom: "20px",
        }}
      >
        <h3 style={{ margin: "0 0 12px", fontSize: "1rem", color: "#0f172a" }}>
          Spending by Category
        </h3>

        {categoryEntries.length === 0 ? (
          <p style={{ margin: 0, color: "#64748b", fontSize: "0.9rem" }}>
            No expenses recorded for this selection yet.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {categoryEntries.map(([category, amount], index) => {
              const widthPct =
                maxCategoryValue > 0 ? Math.max(6, Math.round((amount / maxCategoryValue) * 100)) : 0;
              const color = CATEGORY_PALETTE[index % CATEGORY_PALETTE.length];

              return (
                <div key={category}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.88rem",
                      fontWeight: 600,
                      color: "#1e293b",
                      marginBottom: "4px",
                    }}
                  >
                    <span>{category}</span>
                    <span>{formatMoney(amount, currency)}</span>
                  </div>
                  <div
                    style={{
                      height: "9px",
                      backgroundColor: "#e2e8f0",
                      borderRadius: "999px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${widthPct}%`,
                        height: "100%",
                        backgroundColor: color,
                        borderRadius: "999px",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: "8px", marginBottom: "14px" }}>
        <button
          type="button"
          onClick={() => setActiveTab("trips")}
          style={{
            padding: "8px 14px",
            borderRadius: "10px",
            border: "1px solid",
            borderColor: activeTab === "trips" ? "#0284c7" : "#cbd5e1",
            backgroundColor: activeTab === "trips" ? "#0284c7" : "#ffffff",
            color: activeTab === "trips" ? "#ffffff" : "#334155",
            fontWeight: 700,
            fontSize: "0.86rem",
            cursor: "pointer",
          }}
        >
          Compare by Trip ({tripComparisons.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("periods")}
          style={{
            padding: "8px 14px",
            borderRadius: "10px",
            border: "1px solid",
            borderColor: activeTab === "periods" ? "#0d9488" : "#cbd5e1",
            backgroundColor: activeTab === "periods" ? "#0d9488" : "#ffffff",
            color: activeTab === "periods" ? "#ffffff" : "#334155",
            fontWeight: 700,
            fontSize: "0.86rem",
            cursor: "pointer",
          }}
        >
          Compare by Period ({periodComparisons.length})
        </button>
      </div>

      {activeTab === "trips" ? (
        <div style={{ display: "grid", gap: "10px" }}>
          {tripComparisons.map((row) => {
            const barWidth =
              maxTripSpent > 0 ? Math.max(5, Math.round((row.totalSpent / maxTripSpent) * 100)) : 0;

            return (
              <div
                key={row.tripId}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "12px 14px",
                  backgroundColor: "#ffffff",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    flexWrap: "wrap",
                    gap: "8px",
                    marginBottom: "6px",
                  }}
                >
                  <div>
                    <strong style={{ color: "#0f172a", fontSize: "0.95rem" }}>{row.tripName}</strong>
                    <span style={{ color: "#64748b", fontSize: "0.84rem", marginLeft: "8px" }}>
                      ({row.destinationName} · {row.expenseCount} expenses)
                    </span>
                  </div>
                  <div style={{ fontSize: "0.88rem", fontWeight: 700, color: "#0f172a" }}>
                    Spent: {formatMoney(row.totalSpent, row.currency)}
                    {row.remaining !== null ? (
                      <span
                        style={{
                          marginLeft: "10px",
                          color: row.remaining >= 0 ? "#15803d" : "#be123c",
                        }}
                      >
                        · Remaining: {formatMoney(row.remaining, row.currency)}
                      </span>
                    ) : (
                      <span style={{ marginLeft: "10px", color: "#64748b", fontWeight: 600 }}>
                        · No budget set
                      </span>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    height: "8px",
                    backgroundColor: "#f1f5f9",
                    borderRadius: "999px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${barWidth}%`,
                      height: "100%",
                      backgroundColor:
                        row.remaining !== null && row.remaining < 0 ? "#e11d48" : "#0284c7",
                      borderRadius: "999px",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : periodComparisons.length === 0 ? (
        <p style={{ margin: 0, color: "#64748b", fontSize: "0.9rem" }}>
          No monthly periods available yet. Add expenses with dates to compare periods.
        </p>
      ) : (
        <div style={{ display: "grid", gap: "10px" }}>
          {periodComparisons.map((row) => {
            const barWidth =
              maxPeriodSpent > 0
                ? Math.max(5, Math.round((row.totalSpent / maxPeriodSpent) * 100))
                : 0;

            return (
              <div
                key={row.period}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "12px 14px",
                  backgroundColor: "#ffffff",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    flexWrap: "wrap",
                    gap: "8px",
                    marginBottom: "6px",
                  }}
                >
                  <div>
                    <strong style={{ color: "#0f172a", fontSize: "0.95rem" }}>{row.period}</strong>
                    <span style={{ color: "#64748b", fontSize: "0.84rem", marginLeft: "8px" }}>
                      ({row.expenseCount} expenses)
                    </span>
                  </div>
                  <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "#0f766e" }}>
                    {formatMoney(row.totalSpent, currency)}
                  </div>
                </div>

                <div
                  style={{
                    height: "8px",
                    backgroundColor: "#f1f5f9",
                    borderRadius: "999px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${barWidth}%`,
                      height: "100%",
                      backgroundColor: "#0d9488",
                      borderRadius: "999px",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}