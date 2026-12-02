import type { Expense } from "../../models/Expense";

interface ExpenseListProps {
  expenses: Expense[];
  totalCount: number;
  onEdit: (expense: Expense) => void;
  onDelete: (expenseId: string) => Promise<void>;
  onResetFilters: () => void;
}

export function ExpenseList({
  expenses,
  totalCount,
  onEdit,
  onDelete,
  onResetFilters,
}: ExpenseListProps) {
  if (totalCount === 0) {
    return (
      <div
        style={{
          backgroundColor: "#ffffff",
          border: "2px dashed #99f6e4",
          borderRadius: "16px",
          padding: "30px",
          textAlign: "center",
          color: "#475569",
          fontWeight: 500,
        }}
      >
        No expenses logged for this trip yet. Add your first expense above to start tracking!
      </div>
    );
  }

  if (expenses.length === 0) {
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
          No expenses match the current search or filter criteria.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          style={{
            padding: "8px 16px",
            borderRadius: "9px",
            border: "1px solid #7dd3fc",
            backgroundColor: "#f0f9ff",
            color: "#0369a1",
            fontWeight: 600,
            fontSize: "0.86rem",
            cursor: "pointer",
          }}
        >
          Reset Filters
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        backgroundColor: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "18px",
        overflowX: "auto",
        boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.05)",
      }}
    >
      <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
        <thead>
          <tr
            style={{
              backgroundColor: "#f0fdfa",
              borderBottom: "1px solid #ccfbf1",
              color: "#0f766e",
              fontSize: "0.78rem",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            <th style={{ padding: "13px 15px" }}>Date</th>
            <th style={{ padding: "13px 15px" }}>Title</th>
            <th style={{ padding: "13px 15px" }}>Category</th>
            <th style={{ padding: "13px 15px" }}>Amount</th>
            <th style={{ padding: "13px 15px" }}>Note</th>
            <th style={{ padding: "13px 15px", textAlign: "right" }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((expense) => (
            <tr
              key={expense.id}
              style={{
                borderBottom: "1px solid #f1f5f9",
                fontSize: "0.92rem",
                color: "#0f172a",
              }}
            >
              <td style={{ padding: "13px 15px", whiteSpace: "nowrap", color: "#475569" }}>
                {expense.date}
              </td>
              <td style={{ padding: "13px 15px", fontWeight: 700, color: "#0f172a" }}>
                {expense.title}
              </td>
              <td style={{ padding: "13px 15px" }}>
                <span
                  style={{
                    padding: "4px 11px",
                    borderRadius: "999px",
                    backgroundColor: "#e0f2fe",
                    color: "#0369a1",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                  }}
                >
                  {expense.category}
                </span>
              </td>
              <td
                style={{
                  padding: "13px 15px",
                  fontWeight: 700,
                  color: "#0f766e",
                  whiteSpace: "nowrap",
                }}
              >
                {expense.amount.toFixed(2)} {expense.currency}
              </td>
              <td style={{ padding: "13px 15px", color: "#64748b" }}>
                {expense.note || "—"}
              </td>
              <td style={{ padding: "13px 15px", textAlign: "right", whiteSpace: "nowrap" }}>
                <div style={{ display: "inline-flex", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => onEdit(expense)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "8px",
                      border: "1px solid #7dd3fc",
                      backgroundColor: "#f0f9ff",
                      color: "#0369a1",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(expense.id)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "8px",
                      border: "1px solid #fda4af",
                      backgroundColor: "#fff1f2",
                      color: "#be123c",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}