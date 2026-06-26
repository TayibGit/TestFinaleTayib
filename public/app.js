const $ = (sel) => document.querySelector(sel);

const expenseForm = $('[data-testid="expense-form"]');
const budgetForm = $('[data-testid="budget-form"]');
const formError = $('[data-testid="form-error"]');
const list = $('[data-testid="expense-list"]');
const totalEl = $('[data-testid="total"]');
const remainingEl = $('[data-testid="remaining"]');
const overBudgetAlert = $('[data-testid="over-budget-alert"]');
const categorySelect = $('[data-testid="category-select"]');

async function loadCategories() {
  const res = await fetch("/api/categories");
  const { categories } = await res.json();
  categorySelect.innerHTML = categories
    .map((c) => `<option value="${c}">${c}</option>`)
    .join("");
}

async function refresh() {
  const [expensesRes, summaryRes] = await Promise.all([
    fetch("/api/expenses"),
    fetch("/api/summary"),
  ]);
  const { expenses } = await expensesRes.json();
  const summary = await summaryRes.json();

  list.innerHTML = expenses
    .map(
      (e) =>
        `<li data-testid="expense-item"><span>${e.category} - ${e.date}</span><strong>${e.amount.toFixed(2)} EUR</strong></li>`
    )
    .join("");

  totalEl.textContent = summary.total.toFixed(2);
  remainingEl.textContent = summary.remaining.toFixed(2);
  overBudgetAlert.classList.toggle("hidden", !summary.overBudget);
}

expenseForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  formError.textContent = "";

  const payload = {
    amount: Number($('[data-testid="amount-input"]').value),
    category: $('[data-testid="category-select"]').value,
    date: $('[data-testid="date-input"]').value,
  };

  const res = await fetch("/api/expenses", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const { error } = await res.json();
    formError.textContent = error;
    return;
  }

  expenseForm.reset();
  await refresh();
});

budgetForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const monthlyBudget = Number($('[data-testid="monthly-budget-input"]').value);
  await fetch("/api/budget", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ monthlyBudget }),
  });
  await refresh();
});

loadCategories();
refresh();
