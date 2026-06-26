import { BudgetError } from "./errors.js";

/**
 * Categories de depenses autorisees.
 * Toute depense hors de cette liste est refusee (regle metier 2).
 */
export const ALLOWED_CATEGORIES = ["food", "transport", "leisure", "bills"];

/**
 * Logique metier pure du gestionnaire de budget.
 *
 * Aucune dependance a Express ou au stockage : ce service est testable
 * isolement et ne connait que des objets simples.
 *
 * Une depense valide a la forme :
 *   { amount: number > 0, category: string in ALLOWED_CATEGORIES, date: "YYYY-MM-DD" }
 */

/**
 * Valide et normalise une depense.
 * Applique les regles metier 1, 2 et 4.
 *
 * @param {object} expense
 * @param {object} [options]
 * @param {string} [options.today] date du jour au format YYYY-MM-DD (injectable pour les tests)
 * @returns {{ amount:number, category:string, date:string }}
 * @throws {BudgetError} si une regle metier est violee
 */
export function validateExpense(expense, options = {}) {
  if (!expense || typeof expense !== "object") {
    throw new BudgetError("Une depense est requise");
  }

  const { amount, category, date } = expense;

  // Regle 1 : montant strictement positif.
  if (typeof amount !== "number" || Number.isNaN(amount)) {
    throw new BudgetError("Le montant doit etre un nombre");
  }
  if (amount <= 0) {
    throw new BudgetError("Le montant doit etre strictement positif");
  }

  // Regle 2 : categorie valide.
  if (!ALLOWED_CATEGORIES.includes(category)) {
    throw new BudgetError(
      `Categorie invalide. Valeurs autorisees : ${ALLOWED_CATEGORIES.join(", ")}`
    );
  }

  // Date : format attendu YYYY-MM-DD.
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new BudgetError("La date doit etre au format YYYY-MM-DD");
  }

  // Regle 4 : une depense future est refusee.
  const today = options.today ?? new Date().toISOString().slice(0, 10);
  if (date > today) {
    throw new BudgetError("Une depense future est refusee");
  }

  return { amount, category, date };
}

/**
 * Calcule le total de toutes les depenses fournies.
 * @param {Array<{amount:number}>} expenses
 * @returns {number}
 */
export function totalExpenses(expenses) {
  return expenses.reduce((sum, e) => sum + e.amount, 0);
}

/**
 * Calcule le total par categorie.
 * @param {Array<{amount:number, category:string}>} expenses
 * @returns {Record<string, number>}
 */
export function totalByCategory(expenses) {
  const totals = {};
  for (const e of expenses) {
    totals[e.category] = (totals[e.category] ?? 0) + e.amount;
  }
  return totals;
}

/**
 * Indique si le budget mensuel est depasse.
 * Regle 3 : depasse si le total des depenses est STRICTEMENT superieur au seuil.
 * Atteindre exactement le seuil ne constitue pas un depassement (cas limite).
 *
 * @param {Array<{amount:number}>} expenses
 * @param {number} monthlyBudget seuil mensuel (>= 0)
 * @returns {boolean}
 */
export function isOverBudget(expenses, monthlyBudget) {
  if (typeof monthlyBudget !== "number" || monthlyBudget < 0) {
    throw new BudgetError("Le budget mensuel doit etre un nombre positif ou nul");
  }
  return totalExpenses(expenses) > monthlyBudget;
}

/**
 * Filtre les depenses dont la date est comprise dans [from, to] (bornes incluses).
 * @param {Array<{date:string}>} expenses
 * @param {string} from YYYY-MM-DD
 * @param {string} to YYYY-MM-DD
 * @returns {Array}
 */
export function filterByPeriod(expenses, from, to) {
  return expenses.filter((e) => e.date >= from && e.date <= to);
}

/**
 * Construit un resume du budget : total, restant, depassement et detail par categorie.
 * @param {Array} expenses
 * @param {number} monthlyBudget
 */
export function summarize(expenses, monthlyBudget) {
  const total = totalExpenses(expenses);
  return {
    total,
    monthlyBudget,
    remaining: monthlyBudget - total,
    overBudget: isOverBudget(expenses, monthlyBudget),
    byCategory: totalByCategory(expenses),
  };
}
