import { useEffect, useState } from "react";
import { validateExpenseInput, type ExpenseValidationResult } from "../../utils/budgetCalculations";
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
  editingExpense: Expense | null;
  submitting: boolean;
  onSubmit: (values: ExpenseFormValues) => Promise<void>;
  onCancelEdit: () => void;
}

const DEFAULT_CATEGORIES = ["Accommodation", "Transport", "Food", "Activities", "Shopping", "Other"];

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

export function ExpenseForm({
  defaultCurrency,
  editingExpense,
  submitting,
  onSubmit,
  onCancelEdit,
}: ExpenseFormProps) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState(defaultCurrency);
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<ExpenseValidationResult["errors"]>({});

  useEffect(() => {
    if (editingExpense) {
      setTitle(editingExpense.title);
      setAmount(String(editingExpense.amount));
      setCurrency(editingExpense.currency);
      setCategory(editingExpense.category);
      setDate(editingExpense.date);
      setNote(editingExpense.note ?? "");
      setErrors({});
    } else {
      setTitle("");
      setAmount("");
      setCurrency(defaultCurrency);
      setCategory(DEFAULT_CATEGORIES[0]);
      setDate(new Date().toISOString().slice(0, 10));
      setNote("");
      setErrors({});
    }
  }, [editingExpense, defaultCurrency]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const parsedAmount = amount.trim() === "" ? Number.NaN : Number(amount);
    const validation = validateExpenseInput({
      title,
      amount: parsedAmount,
      currency,
      category,
      date,
    });

    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    const trimmedNote = note.trim();

    await onSubmit({
      title: title.trim(),
      amount: parsedAmount,
      currency: currency.trim().toUpperCase(),
      category: category.trim(),
      date,
      ...(trimmedNote ? { note: trimmedNote } : {}),
    });

    if (!editingExpense) {
      setTitle("");
      setAmount("");
      setNote("");
    }
  }

  return (
   <form
      onSubmit={handleSubmit}
      style={{
        backgroundColor: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "18px",
        padding: "22px",
        boxShadow: "0 8px 24px rgba(15, 23, 42, 0.05)",
        marginBottom: "22px",
      }}
    >
      <div style={{ marginBottom: "16px" }}>
        <h3 style={{ margin: 0, fontSize: "1.12rem", color: "#0f172a" }}>
          {editingExpense ? "Edit Expense" : "Add New Expense"}
        </h3>
        <div
          style={{
            height: "3px",
            width: "54px",
            borderRadius: "999px",
            background: "linear-gradient(90deg, #0ea5e9 0%, #f97316 100%)",
            marginTop: "6px",
          }}
        />
      </div>
      <div style={{ display: "grid", gap: "14px" }}>
        <div>
          <label htmlFor="exp-title" style={labelStyle}>
            Title *
          </label>
          <input
            id="exp-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Boutique hotel in Lisbon"
            style={inputStyle}
          />
          {errors.title && <small style={errorTextStyle}>{errors.title}</small>}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "12px" }}>
          <div>
            <label htmlFor="exp-amount" style={labelStyle}>
              Amount *
            </label>
            <input
              id="exp-amount"
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              style={inputStyle}
            />
            {errors.amount && <small style={errorTextStyle}>{errors.amount}</small>}
          </div>

          <div>
            <label htmlFor="exp-currency" style={labelStyle}>
              Currency *
            </label>
            <input
              id="exp-currency"
              type="text"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              placeholder="EUR"
              style={inputStyle}
            />
            {errors.currency && <small style={errorTextStyle}>{errors.currency}</small>}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div>
            <label htmlFor="exp-category" style={labelStyle}>
              Category *
            </label>
            <select
              id="exp-category"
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
            {errors.category && <small style={errorTextStyle}>{errors.category}</small>}
          </div>

          <div>
            <label htmlFor="exp-date" style={labelStyle}>
              Date (YYYY-MM-DD) *
            </label>
            <input
              id="exp-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              style={inputStyle}
            />
            {errors.date && <small style={errorTextStyle}>{errors.date}</small>}
          </div>
        </div>

        <div>
          <label htmlFor="exp-note" style={labelStyle}>
            Note (optional)
          </label>
          <input
            id="exp-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Additional details or receipt reference..."
            style={inputStyle}
          />
        </div>

        <div style={{ display: "flex", gap: "10px", marginTop: "4px" }}>
          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: "10px 20px",
              borderRadius: "10px",
              border: "none",
              background: editingExpense
                ? "linear-gradient(135deg, #0d9488 0%, #0284c7 100%)"
                : "linear-gradient(135deg, #0284c7 0%, #0ea5e9 55%, #f97316 140%)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "0.9rem",
              cursor: submitting ? "not-allowed" : "pointer",
              opacity: submitting ? 0.7 : 1,
              boxShadow: "0 6px 14px -4px rgba(2, 132, 199, 0.35)",
            }}
          >
            {submitting ? "Saving..." : editingExpense ? "Update Expense" : "Add Expense"}
          </button>

          {editingExpense && (
            <button
              type="button"
              onClick={onCancelEdit}
              disabled={submitting}
              style={{
                padding: "10px 16px",
                borderRadius: "9px",
                border: "1px solid #cbd5e1",
                backgroundColor: "#ffffff",
                color: "#334155",
                fontWeight: 500,
                fontSize: "0.9rem",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </form>
  );
}