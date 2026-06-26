import { describe, it, expect } from "vitest";
import {
  validateExpense,
  totalExpenses,
  totalByCategory,
  isOverBudget,
  filterByPeriod,
  summarize,
  ALLOWED_CATEGORIES,
} from "../../src/domain/budgetService.js";
import { BudgetError } from "../../src/domain/errors.js";

const TODAY = "2026-06-26";
const validExpense = { amount: 50, category: "food", date: "2026-06-20" };

describe("validateExpense", () => {
  it("accepte une depense valide (cas nominal)", () => {
    const result = validateExpense(validExpense, { today: TODAY });
    expect(result).toEqual(validExpense);
  });

  it("refuse un montant negatif (cas d'erreur)", () => {
    expect(() =>
      validateExpense({ ...validExpense, amount: -10 }, { today: TODAY })
    ).toThrow(BudgetError);
  });

  it("refuse un montant nul (cas limite : 0 n'est pas strictement positif)", () => {
    expect(() =>
      validateExpense({ ...validExpense, amount: 0 }, { today: TODAY })
    ).toThrow(/strictement positif/);
  });

  it("refuse une categorie hors liste autorisee (cas d'erreur)", () => {
    expect(() =>
      validateExpense({ ...validExpense, category: "casino" }, { today: TODAY })
    ).toThrow(/Categorie invalide/);
  });

  it("refuse une depense future (regle metier 4)", () => {
    expect(() =>
      validateExpense({ ...validExpense, date: "2026-06-27" }, { today: TODAY })
    ).toThrow(/future/);
  });

  it("accepte une depense datee d'aujourd'hui (cas limite : date == today)", () => {
    const result = validateExpense(
      { ...validExpense, date: TODAY },
      { today: TODAY }
    );
    expect(result.date).toBe(TODAY);
  });

  it("refuse un format de date invalide (cas d'erreur)", () => {
    expect(() =>
      validateExpense({ ...validExpense, date: "26/06/2026" }, { today: TODAY })
    ).toThrow(/format YYYY-MM-DD/);
  });

  it("expose les categories autorisees attendues", () => {
    expect(ALLOWED_CATEGORIES).toContain("food");
    expect(ALLOWED_CATEGORIES).toContain("bills");
  });
});

describe("totalExpenses / totalByCategory", () => {
  const expenses = [
    { amount: 20, category: "food", date: "2026-06-01" },
    { amount: 30, category: "food", date: "2026-06-02" },
    { amount: 15, category: "transport", date: "2026-06-03" },
  ];

  it("calcule le total global", () => {
    expect(totalExpenses(expenses)).toBe(65);
  });

  it("calcule le total par categorie", () => {
    expect(totalByCategory(expenses)).toEqual({ food: 50, transport: 15 });
  });

  it("retourne 0 et un objet vide pour une liste vide (cas limite)", () => {
    expect(totalExpenses([])).toBe(0);
    expect(totalByCategory([])).toEqual({});
  });
});

describe("isOverBudget (regle metier 3)", () => {
  const expenses = [{ amount: 600, category: "food", date: "2026-06-01" }];

  it("detecte un depassement quand le total depasse le seuil", () => {
    expect(isOverBudget(expenses, 500)).toBe(true);
  });

  it("ne signale pas de depassement sous le seuil", () => {
    expect(isOverBudget(expenses, 1000)).toBe(false);
  });

  it("ne signale pas de depassement quand le total egale le seuil (cas limite)", () => {
    expect(isOverBudget(expenses, 600)).toBe(false);
  });

  it("refuse un budget negatif (cas d'erreur)", () => {
    expect(() => isOverBudget(expenses, -1)).toThrow(BudgetError);
  });
});

describe("filterByPeriod", () => {
  const expenses = [
    { amount: 10, category: "food", date: "2026-05-31" },
    { amount: 10, category: "food", date: "2026-06-01" },
    { amount: 10, category: "food", date: "2026-06-30" },
    { amount: 10, category: "food", date: "2026-07-01" },
  ];

  it("ne garde que les depenses dans la periode (bornes incluses)", () => {
    const result = filterByPeriod(expenses, "2026-06-01", "2026-06-30");
    expect(result).toHaveLength(2);
  });
});

describe("summarize", () => {
  it("agrege total, restant, depassement et detail par categorie", () => {
    const expenses = [
      { amount: 700, category: "bills", date: "2026-06-01" },
      { amount: 100, category: "food", date: "2026-06-02" },
    ];
    const summary = summarize(expenses, 500);
    expect(summary).toEqual({
      total: 800,
      monthlyBudget: 500,
      remaining: -300,
      overBudget: true,
      byCategory: { bills: 700, food: 100 },
    });
  });
});
