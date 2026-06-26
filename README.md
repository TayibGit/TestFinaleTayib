# Gestionnaire de budget

[![CI](https://github.com/TayibGit/TestFinaleTayib/actions/workflows/ci.yml/badge.svg)](https://github.com/TayibGit/TestFinaleTayib/actions/workflows/ci.yml)

Mini-projet QA (qualite logicielle & tests) developpe en TDD avec une strategie de tests complete : tests unitaires, tests d'integration, test E2E et pipeline CI/CD.

Theme : suivi de depenses avec budget mensuel et alerte de depassement.

## Stack

- **Backend** : Node.js + Express (API REST)
- **Frontend** : HTML / CSS / JS simple (`public/`)
- **Tests unitaires & integration** : Vitest + Supertest
- **Tests E2E** : Playwright
- **CI/CD** : GitHub Actions

## Structure du projet

```
src/
  domain/budgetService.js   logique metier pure (regles, calculs) - cible TDD
  domain/errors.js          erreur metier dediee (BudgetError)
  repository/expenseRepo.js  stockage en memoire (reinitialisable)
  app.js                    application Express (routes API)
  server.js                 point d'entree du serveur
public/                     interface utilisateur (formulaires + resume)
tests/
  unit/                     tests unitaires de la logique metier
  integration/              tests d'integration de l'API (Supertest)
  e2e/                      test end-to-end (Playwright)
.github/workflows/ci.yml    pipeline CI
docs/preuves-tests.txt      preuve d'execution des tests
QA_REPORT.md                rapport qualite
```

## Installation

```bash
npm install
```

## Lancer l'application

```bash
npm run dev
```

L'application est disponible sur http://localhost:3000

## Commandes de test

```bash
npm test                 # tous les tests Vitest (unitaires + integration)
npm run test:unit        # tests unitaires uniquement
npm run test:integration # tests d'integration uniquement
npm run coverage         # tests + rapport de couverture
npm run e2e:install      # installe le navigateur Playwright (une fois)
npm run e2e              # tests end-to-end (lance l'app automatiquement)
```

## Regles metier

1. Une depense doit avoir un montant strictement positif.
2. La categorie doit appartenir a la liste autorisee : `food`, `transport`, `leisure`, `bills`.
3. Le budget mensuel est depasse si le total des depenses est strictement superieur au seuil.
4. Une depense future (date posterieure a aujourd'hui) est refusee.

## API

| Methode | Route               | Description                                   |
| ------- | ------------------- | --------------------------------------------- |
| GET     | `/api/categories`   | Liste des categories autorisees               |
| POST    | `/api/expenses`     | Ajouter une depense (201) / erreur metier (400) |
| GET     | `/api/expenses`     | Lister les depenses (filtre `?from=&to=`)     |
| PUT     | `/api/budget`       | Definir le budget mensuel                     |
| GET     | `/api/summary`      | Total, restant, depassement, detail categorie |

## Preuve d'execution des tests

Resultat le plus recent (voir aussi `docs/preuves-tests.txt`) :

```
Test Files  2 passed (2)
     Tests  23 passed (23)        <- 17 unitaires + 6 integration

Couverture globale : 94.44 % statements

E2E Playwright : 2 passed
```

La pipeline GitHub Actions rejoue l'ensemble de ces tests a chaque push / pull request.
