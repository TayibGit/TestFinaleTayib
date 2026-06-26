/**
 * Stockage en memoire des depenses et du budget mensuel.
 *
 * Volontairement simple (pas de base de donnees)
 */
export function createExpenseRepo() {
  let expenses = [];
  let monthlyBudget = 1000;
  let nextId = 1;

  return {
    add(expense) {
      const stored = { id: nextId++, ...expense };
      expenses.push(stored);
      return stored;
    },
    all() {
      return [...expenses];
    },
    getMonthlyBudget() {
      return monthlyBudget;
    },
    setMonthlyBudget(value) {
      monthlyBudget = value;
    },
    reset() {
      expenses = [];
      monthlyBudget = 1000;
      nextId = 1;
    },
  };
}
