import { calculateBudgetSummary } from "../../utils/budgetCalculations";
import type { Expense } from "../../models/Expense";

interface BudgetSummaryCardProps {
  budget: number | undefined;
  currency: string;
  expenses: Expense[];
  onBudgetChange: (newBudget: number | undefined) => void;
}

const CATEGORY_PALETTE = [
  { bg: "#e0f2fe", border: "#7dd3fc", text: "#0369a1" },
  { bg: "#fef3c7", border: "#fcd34d", text: "#b45309" },
  { bg: "#fce7f3", border: "#f9a8d4", text: "#be185d" },
  { bg: "#dcfce7", border: "#86efac", text: "#15803d" },
  { bg: "#ede9fe", border: "#c4b5fd", text: "#6d28d9" },
  { bg: "#ffedd5", border: "#fdba74", text: "#c2410c" },
];

export function BudgetSummaryCard({
  budget,
  currency,
  expenses,
  onBudgetChange,
}: BudgetSummaryCardProps) {
  const summary = calculateBudgetSummary(budget, expenses);
  const categories = Object.entries(summary.byCategory);
  const isOverBudget = summary.remaining !== null && summary.remaining < 0;

  const progressRatio =
    budget && budget > 0 ? Math.min(100, (summary.totalSpent / budget) * 100) : 0;

  return (
    <section
      style={{
        backgroundColor: "#ffffff",
        color: "#1e293b",
        border: "1px solid #cbd5e1",
        borderRadius: "18px",
        padding: "24px",
        boxShadow: "0 10px 25px -5px rgba(13, 148, 136, 0.08)",
        marginBottom: "22px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "14px",
          marginBottom: "20px",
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
              backgroundColor: "#ccfbf1",
              padding: "3px 10px",
              borderRadius: "999px",
              marginBottom: "6px",
            }}
          >
            Trip Wallet
          </span>
          <h2 style={{ margin: 0, fontSize: "1.25rem", color: "#0f172a" }}>
            Budget Overview
          </h2>
        </div>

        <label
          htmlFor="trip-budget-input"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            fontSize: "0.9rem",
            color: "#0f172a",
            fontWeight: 600,
            backgroundColor: "#f0fdfa",
            border: "1px solid #99f6e4",
            padding: "8px 12px",
            borderRadius: "12px",
          }}
        >
          <span>Trip Budget ({currency}):</span>
          <input
            id="trip-budget-input"
            type="number"
            min="0"
            step="0.01"
            placeholder="No budget"
            value={budget ?? ""}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === "") {
                onBudgetChange(undefined);
                return;
              }
              const parsed = Number(raw);
              if (Number.isFinite(parsed) && parsed >= 0) {
                onBudgetChange(parsed);
              }
            }}
            style={{
              width: "115px",
              padding: "6px 10px",
              borderRadius: "8px",
              border: "1px solid #5eead4",
              fontSize: "0.92rem",
              color: "#0f172a",
              backgroundColor: "#ffffff",
              fontWeight: 600,
            }}
          />
        </label>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "14px",
          marginBottom: "20px",
        }}
      >
        <div
          style={{
            background: "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)",
            border: "1px solid #bae6fd",
            borderRadius: "14px",
            padding: "16px 18px",
          }}
        >
          <div style={{ fontSize: "0.82rem", color: "#0369a1", fontWeight: 600, marginBottom: "4px" }}>
            Total Spent
          </div>
          <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#0c4a6e" }}>
            {summary.totalSpent.toFixed(2)} {currency}
          </div>
        </div>

        <div
          style={{
            background: isOverBudget
              ? "linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)"
              : "linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)",
            border: `1px solid ${isOverBudget ? "#fda4af" : "#6ee7b7"}`,
            borderRadius: "14px",
            padding: "16px 18px",
          }}
        >
          <div
            style={{
              fontSize: "0.82rem",
              color: isOverBudget ? "#be123c" : "#047857",
              fontWeight: 600,
              marginBottom: "4px",
            }}
          >
            Remaining Balance
          </div>
          <div
            style={{
              fontSize: "1.45rem",
              fontWeight: 800,
              color:
                summary.remaining === null
                  ? "#334155"
                  : isOverBudget
                    ? "#e11d48"
                    : "#065f46",
            }}
          >
            {summary.remaining === null
              ? "Not set"
              : `${summary.remaining.toFixed(2)} ${currency}`}
          </div>
          {isOverBudget && (
            <div style={{ fontSize: "0.8rem", color: "#be123c", marginTop: "3px", fontWeight: 700 }}>
              Over planned trip budget
            </div>
          )}
        </div>
      </div>

      {budget !== undefined && budget > 0 && (
        <div style={{ marginBottom: "20px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "0.82rem",
              color: "#475569",
              fontWeight: 600,
              marginBottom: "6px",
            }}
          >
            <span>Budget used</span>
            <span>{progressRatio.toFixed(0)}%</span>
          </div>
          <div
            style={{
              height: "10px",
              backgroundColor: "#e2e8f0",
              borderRadius: "999px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${progressRatio}%`,
                height: "100%",
                background: isOverBudget
                  ? "linear-gradient(90deg, #f43f5e, #e11d48)"
                  : "linear-gradient(90deg, #0d9488, #0284c7)",
                transition: "width 0.25s ease",
              }}
            />
          </div>
        </div>
      )}

      <div>
        <div
          style={{
            fontSize: "0.86rem",
            fontWeight: 700,
            color: "#0f172a",
            marginBottom: "10px",
          }}
        >
          Spending by Category
        </div>
        {categories.length === 0 ? (
          <p style={{ margin: 0, fontSize: "0.9rem", color: "#64748b" }}>
            No expenses recorded yet for this trip.
          </p>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {categories.map(([category, amount], idx) => {
              const tone = CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length];
              return (
                <span
                  key={category}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "6px 13px",
                    borderRadius: "999px",
                    backgroundColor: tone.bg,
                    border: `1px solid ${tone.border}`,
                    color: tone.text,
                    fontSize: "0.85rem",
                    fontWeight: 600,
                  }}
                >
                  <span>{category}</span>
                  <span>
                    {amount.toFixed(2)} {currency}
                  </span>
                </span>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}