import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { createExpenseRepo } from "../../src/repository/expenseRepo.js";

let app;
let repo;

beforeEach(() => {
  repo = createExpenseRepo();
  app = createApp(repo);
});

describe("POST /api/expenses", () => {
  it("cree une depense valide et renvoie 201 avec un id (cas nominal)", async () => {
    const res = await request(app)
      .post("/api/expenses")
      .send({ amount: 42, category: "food", date: "2026-06-20" });

    expect(res.status).toBe(201);
    expect(res.headers["content-type"]).toMatch(/json/);
    expect(res.body).toMatchObject({
      id: 1,
      amount: 42,
      category: "food",
      date: "2026-06-20",
    });
  });

  it("refuse une depense au montant negatif avec 400 (cas d'erreur)", async () => {
    const res = await request(app)
      .post("/api/expenses")
      .send({ amount: -5, category: "food", date: "2026-06-20" });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/strictement positif/);
  });

  it("refuse une categorie invalide avec 400 (cas d'erreur)", async () => {
    const res = await request(app)
      .post("/api/expenses")
      .send({ amount: 10, category: "casino", date: "2026-06-20" });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Categorie invalide/);
  });
});

describe("GET /api/expenses avec filtre par periode", () => {
  it("ne renvoie que les depenses de la periode demandee", async () => {
    await request(app)
      .post("/api/expenses")
      .send({ amount: 10, category: "food", date: "2026-05-31" });
    await request(app)
      .post("/api/expenses")
      .send({ amount: 20, category: "food", date: "2026-06-15" });

    const res = await request(app)
      .get("/api/expenses")
      .query({ from: "2026-06-01", to: "2026-06-30" });

    expect(res.status).toBe(200);
    expect(res.body.expenses).toHaveLength(1);
    expect(res.body.expenses[0].date).toBe("2026-06-15");
  });
});

describe("PUT /api/budget + GET /api/summary", () => {
  it("definit le budget puis detecte un depassement dans le resume (cas nominal)", async () => {
    await request(app).put("/api/budget").send({ monthlyBudget: 100 });
    await request(app)
      .post("/api/expenses")
      .send({ amount: 150, category: "bills", date: "2026-06-10" });

    const res = await request(app).get("/api/summary");

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(150);
    expect(res.body.monthlyBudget).toBe(100);
    expect(res.body.remaining).toBe(-50);
    expect(res.body.overBudget).toBe(true);
    expect(res.body.byCategory).toEqual({ bills: 150 });
  });

  it("refuse un budget negatif avec 400 (cas d'erreur)", async () => {
    const res = await request(app).put("/api/budget").send({ monthlyBudget: -10 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/positif/);
  });
});
