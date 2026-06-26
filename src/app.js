import express from "express";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createExpenseRepo } from "./repository/expenseRepo.js";
import {
  validateExpense,
  summarize,
  filterByPeriod,
  ALLOWED_CATEGORIES,
} from "./domain/budgetService.js";
import { BudgetError } from "./domain/errors.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Construit l'application Express.
 * Le repository est injectable pour faciliter les tests d'integration.
 */
export function createApp(repo = createExpenseRepo()) {
  const app = express();
  app.use(express.json());
  app.use(express.static(join(__dirname, "..", "public")));

  app.get("/api/categories", (_req, res) => {
    res.json({ categories: ALLOWED_CATEGORIES });
  });

  // Ajouter une depense (regles metier appliquees via validateExpense).
  app.post("/api/expenses", (req, res) => {
    try {
      const valid = validateExpense(req.body);
      const stored = repo.add(valid);
      res.status(201).json(stored);
    } catch (err) {
      if (err instanceof BudgetError) {
        return res.status(400).json({ error: err.message });
      }
      throw err;
    }
  });

  // Lister les depenses, avec filtre optionnel par periode (?from=&to=).
  app.get("/api/expenses", (req, res) => {
    const { from, to } = req.query;
    let expenses = repo.all();
    if (from && to) {
      expenses = filterByPeriod(expenses, String(from), String(to));
    }
    res.json({ expenses });
  });

  // Definir le budget mensuel.
  app.put("/api/budget", (req, res) => {
    const { monthlyBudget } = req.body;
    if (typeof monthlyBudget !== "number" || monthlyBudget < 0) {
      return res
        .status(400)
        .json({ error: "Le budget mensuel doit etre un nombre positif ou nul" });
    }
    repo.setMonthlyBudget(monthlyBudget);
    res.json({ monthlyBudget });
  });

  // Resume : total, restant, alerte de depassement, detail par categorie.
  app.get("/api/summary", (_req, res) => {
    res.json(summarize(repo.all(), repo.getMonthlyBudget()));
  });

  // Route de reset reservee aux tests (desactivee en production) :
  // permet aux tests E2E de repartir d'un etat propre avant chaque scenario.
  if (process.env.NODE_ENV !== "production") {
    app.post("/api/test/reset", (_req, res) => {
      repo.reset();
      res.status(204).end();
    });
  }

  return app;
}
