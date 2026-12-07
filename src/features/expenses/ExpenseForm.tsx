import { useMemo, useState } from "react";
import {
  validateExpenseInput,
  type ExpenseValidationResult,
} from "../../utils/budgetCalculations";
import type { Expense } from "../../models/Expense";

export interface ExpenseFormValues {
  title: string;
  amount: number;
  currency: string;
  category: string;
  date: string;
  note?: string;
}

interface ExpenseFormProps {
  defaultCurrency: string;
  budget?: number;
  expenses?: Expense[];
  editingExpense: Expense | null;
  submitting: boolean;
  onSubmit: (values: ExpenseFormValues) => Promise<void>;
  onCancelEdit: () => void;
}

const DEFAULT_CATEGORIES = [
  "Accommodation",
  "Transport",
  "Food",
  "Activities",
  "Shopping",
  "Other",
];

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "9px 12px",
  borderRadius: "10px",
  border: "1px solid #cbd5e1",
  fontSize: "0.92rem",
  color: "#0f172a",
  backgroundColor: "#f8fafc",
  boxSizing: "border-box",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "0.84rem",
  fontWeight: 700,
  color: "#1e293b",
  marginBottom: "5px",
};

const errorTextStyle: React.CSSProperties = {
  display: "block",
  color: "#dc2626",
  fontSize: "0.78rem",
  marginTop: "4px",
};

const EMPTY_VALIDATION: ExpenseValidationResult = { isValid: true, errors: {} };

export function ExpenseForm({
  defaultCurrency,
  budget,
  expenses = [],
  editingExpense,
  submitting,
  onSubmit,
  onCancelEdit,
}: ExpenseFormProps) {
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [title, setTitle] = useState(() => editingExpense?.title ?? "");
  const [amount, setAmount] = useState(() =>
    editingExpense ? String(editingExpense.amount) : ""
  );
  const [currency, setCurrency] = useState(
    () => editingExpense?.currency || defaultCurrency
  );
  const [category, setCategory] = useState(
    () => editingExpense?.category || "Food"
  );
  const [date, setDate] = useState(() => editingExpense?.date || todayStr);
  const [note, setNote] = useState(() => editingExpense?.note ?? "");
  const [validation, setValidation] =
    useState<ExpenseValidationResult>(EMPTY_VALIDATION);

  const remainingBeforeThis = useMemo(() => {
    if (
      budget === undefined ||
      budget === null ||
      Number.isNaN(Number(budget))
    ) {
      return undefined;
    }
    const spentOther = expenses
      .filter((item) => item.id !== editingExpense?.id)
      .reduce(
        (sum, item) => sum + (Number.isFinite(item.amount) ? item.amount : 0),
        0
      );
    return Number(budget) - spentOther;
  }, [budget, expenses, editingExpense]);

  const enteredAmount = useMemo(() => {
    const parsed = Number(amount);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }, [amount]);

  const remainingAfterThis = useMemo(() => {
    if (remainingBeforeThis === undefined) return undefined;
    return remainingBeforeThis - enteredAmount;
  }, [remainingBeforeThis, enteredAmount]);

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();

    const parsedAmount = Number(amount);
    const check = validateExpenseInput({
      title,
      amount: Number.isFinite(parsedAmount) ? parsedAmount : NaN,
      currency,
      category,
      date,
    });
    setValidation(check);

    if (!check.isValid) {
      return;
    }

    await onSubmit({
      title: title.trim(),
      amount: parsedAmount,
      currency: currency.trim().toUpperCase(),
      category: category.trim(),
      date,
      note: note.trim() ? note.trim() : undefined,
    });

    if (!editingExpense) {
      setTitle("");
      setAmount("");
      setCategory("Food");
      setDate(todayStr);
      setNote("");
      setValidation(EMPTY_VALIDATION);
    }
  }

  const isOverRemaining =
    remainingAfterThis !== undefined && remainingAfterThis < 0;
  const isNearLimit =
    !isOverRemaining &&
    remainingAfterThis !== undefined &&
    budget !== undefined &&
    budget > 0 &&
    remainingAfterThis <= budget * 0.15;

  return (
    <form
      onSubmit={(e) => void handleFormSubmit(e)}
      style={{
        backgroundColor: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "16px",
        padding: "20px",
        marginBottom: "22px",
        boxShadow: "0 4px 12px rgba(15, 23, 42, 0.04)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "14px",
        }}
      >
        <h2 style={{ margin: 0, fontSize: "1.15rem", color: "#0f172a" }}>
          {editingExpense ? "Edit Expense" : "Add New Expense"}
        </h2>
        {editingExpense && (
          <button
            type="button"
            onClick={() => {
              setValidation(EMPTY_VALIDATION);
              onCancelEdit();
            }}
            style={{
              padding: "6px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              backgroundColor: "#f8fafc",
              color: "#334155",
              fontSize: "0.82rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Cancel Edit
          </button>
        )}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "12px",
          marginBottom: "12px",
        }}
      >
        <div style={{ gridColumn: "1 / -1" }}>
          <label htmlFor="expense-title" style={labelStyle}>
            Title
          </label>
          <input
            id="expense-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Ferry tickets, Trattoria dinner"
            style={inputStyle}
          />
          {validation.errors.title && (
            <span style={errorTextStyle}>{validation.errors.title}</span>
          )}
        </div>

        <div>
          <label htmlFor="expense-amount" style={labelStyle}>
            Amount ({currency})
          </label>
          <input
            id="expense-amount"
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            style={inputStyle}
          />
          {validation.errors.amount && (
            <span style={errorTextStyle}>{validation.errors.amount}</span>
          )}
        </div>

        <div>
          <label htmlFor="expense-currency" style={labelStyle}>
            Currency
          </label>
          <input
            id="expense-currency"
            type="text"
            maxLength={3}
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            style={inputStyle}
          />
          {validation.errors.currency && (
            <span style={errorTextStyle}>{validation.errors.currency}</span>
          )}
        </div>

        <div>
          <label htmlFor="expense-date" style={labelStyle}>
            Date
          </label>
          <input
            id="expense-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={inputStyle}
          />
          {validation.errors.date && (
            <span style={errorTextStyle}>{validation.errors.date}</span>
          )}
        </div>

        <div>
          <label htmlFor="expense-category" style={labelStyle}>
            Category
          </label>
          <select
            id="expense-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            style={inputStyle}
          >
            {DEFAULT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {validation.errors.category && (
            <span style={errorTextStyle}>{validation.errors.category}</span>
          )}
        </div>

        <div style={{ gridColumn: "1 / -1" }}>
          <label htmlFor="expense-note" style={labelStyle}>
            Note (optional)
          </label>
          <input
            id="expense-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional details..."
            style={inputStyle}
          />
        </div>
      </div>

      {remainingBeforeThis !== undefined && (
        <div
          role="status"
          style={{
            padding: "10px 12px",
            borderRadius: "10px",
            marginBottom: "14px",
            fontSize: "0.84rem",
            fontWeight: 600,
            backgroundColor: isOverRemaining
              ? "#fff1f2"
              : isNearLimit
                ? "#fefce8"
                : "#f0fdf4",
            border: isOverRemaining
              ? "1px solid #fda4af"
              : isNearLimit
                ? "1px solid #fde047"
                : "1px solid #bbf7d0",
            color: isOverRemaining
              ? "#be123c"
              : isNearLimit
                ? "#a16207"
                : "#166534",
          }}
        >
          {isOverRemaining && remainingAfterThis !== undefined ? (
            <>
              Remaining budget warning: This amount exceeds your remaining budget
              by{" "}
              <strong>
                {Math.abs(remainingAfterThis).toFixed(2)} {currency}
              </strong>{" "}
              (Available before this expense:{" "}
              {remainingBeforeThis.toFixed(2)} {currency}).
            </>
          ) : (
            <>
              Remaining budget after this expense:{" "}
              <strong>
                {(remainingAfterThis ?? remainingBeforeThis).toFixed(2)}{" "}
                {currency}
              </strong>{" "}
              (Available now: {remainingBeforeThis.toFixed(2)} {currency}).
            </>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        style={{
          width: "100%",
          padding: "11px 16px",
          borderRadius: "10px",
          border: "none",
          backgroundColor: "#0284c7",
          color: "#ffffff",
          fontSize: "0.94rem",
          fontWeight: 700,
          cursor: submitting ? "not-allowed" : "pointer",
          opacity: submitting ? 0.7 : 1,
        }}
      >
        {submitting
          ? "Saving..."
          : editingExpense
            ? "Save Changes"
            : "Add Expense"}
      </button>
    </form>
  );
}