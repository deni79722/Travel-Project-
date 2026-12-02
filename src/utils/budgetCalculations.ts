import type { Expense } from "../models/Expense";

export interface BudgetSummary {
  totalSpent: number;
  remaining: number | null;
  byCategory: Record<string, number>;
}

export interface ExpenseValidationResult {
  isValid: boolean;
  errors: Partial<Record<"title" | "amount" | "currency" | "category" | "date", string>>;
}

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(dateStr: string): boolean {
  if (!ISO_DATE_REGEX.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function calculateBudgetSummary(
  budget: number | undefined,
  expenses: Expense[]
): BudgetSummary {
  const byCategory: Record<string, number> = {};
  let totalSpent = 0;

  for (const expense of expenses) {
    const safeAmount =
      typeof expense.amount === "number" && Number.isFinite(expense.amount) && expense.amount >= 0
        ? expense.amount
        : 0;
    const categoryKey = expense.category.trim() || "Uncategorized";

    totalSpent += safeAmount;
    byCategory[categoryKey] = (byCategory[categoryKey] ?? 0) + safeAmount;
  }

  const hasValidBudget = typeof budget === "number" && Number.isFinite(budget);
  const remaining = hasValidBudget ? budget - totalSpent : null;

  return {
    totalSpent,
    remaining,
    byCategory,
  };
}

export function validateExpenseInput(input: {
  title: string;
  amount: number;
  currency: string;
  category: string;
  date: string;
}): ExpenseValidationResult {
  const errors: ExpenseValidationResult["errors"] = {};

  if (!input.title.trim()) {
    errors.title = "Title is required.";
  }

  if (typeof input.amount !== "number" || !Number.isFinite(input.amount) || input.amount < 0) {
    errors.amount = "Amount must be a non-negative number.";
  }

  if (!input.currency.trim()) {
    errors.currency = "Currency is required.";
  }

  if (!input.category.trim()) {
    errors.category = "Category is required.";
  }

  if (!isValidIsoDate(input.date)) {
    errors.date = "Date must be in YYYY-MM-DD format.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}