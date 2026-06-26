/**
 * Erreur metier dediee a la validation du domaine budget.
 * Permet de distinguer une regle metier violee (400) d'une erreur technique (500).
 */
export class BudgetError extends Error {
  constructor(message) {
    super(message);
    this.name = "BudgetError";
  }
}
