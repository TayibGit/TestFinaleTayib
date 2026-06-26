import { test, expect } from "@playwright/test";

// Repart d'un etat propre avant chaque scenario (stockage en memoire partage).
test.beforeEach(async ({ request }) => {
  await request.post("/api/test/reset");
});

/**
 * Parcours utilisateur complet :
 * definir un budget, ajouter une depense, la voir dans la liste,
 * verifier que le budget restant se met a jour, puis declencher l'alerte de depassement.
 *
 * Selecteurs robustes : uniquement des data-testid (pas de texte ni de position).
 */
test("ajouter une depense met a jour la liste et le budget restant", async ({ page }) => {
  await page.goto("/");

  // Definir un budget mensuel de 200.
  await page.getByTestId("monthly-budget-input").fill("200");
  await page.getByTestId("save-budget-btn").click();

  // Ajouter une premiere depense de 50 (categorie food, date du jour).
  await page.getByTestId("amount-input").fill("50");
  await page.getByTestId("category-select").selectOption("food");
  await page.getByTestId("date-input").fill("2026-06-20");
  await page.getByTestId("add-expense-btn").click();

  // La depense apparait dans la liste.
  await expect(page.getByTestId("expense-item")).toHaveCount(1);

  // Le total et le restant sont mis a jour (200 - 50 = 150).
  await expect(page.getByTestId("total")).toHaveText("50.00");
  await expect(page.getByTestId("remaining")).toHaveText("150.00");

  // Pas d'alerte tant que le budget n'est pas depasse.
  await expect(page.getByTestId("over-budget-alert")).toBeHidden();

  // Ajouter une seconde depense qui fait depasser le budget (50 + 200 = 250 > 200).
  await page.getByTestId("amount-input").fill("200");
  await page.getByTestId("category-select").selectOption("leisure");
  await page.getByTestId("date-input").fill("2026-06-21");
  await page.getByTestId("add-expense-btn").click();

  await expect(page.getByTestId("expense-item")).toHaveCount(2);
  await expect(page.getByTestId("over-budget-alert")).toBeVisible();
  await expect(page.getByTestId("remaining")).toHaveText("-50.00");
});

test("une depense invalide affiche un message d'erreur et n'est pas ajoutee", async ({
  page,
}) => {
  await page.goto("/");

  await page.getByTestId("amount-input").fill("-30");
  await page.getByTestId("category-select").selectOption("food");
  await page.getByTestId("date-input").fill("2026-06-20");
  await page.getByTestId("add-expense-btn").click();

  await expect(page.getByTestId("form-error")).toContainText("strictement positif");
  await expect(page.getByTestId("expense-item")).toHaveCount(0);
});
