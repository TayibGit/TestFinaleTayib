# Rapport QA - Gestionnaire de budget

## 1. Presentation du projet

- **Theme** : gestionnaire de budget (suivi de depenses).
- **Objectif** : permettre d'enregistrer des depenses, de definir un budget mensuel et d'etre alerte en cas de depassement, le tout avec une logique metier clairement isolee et testable.
- **Stack** : Node.js + Express, frontend HTML/CSS/JS, Vitest + Supertest (unitaires/integration), Playwright (E2E), GitHub Actions (CI/CD).
- **Principales fonctionnalites** : ajouter une depense, categoriser, calculer le total global et par categorie, definir un budget mensuel, alerter en cas de depassement, filtrer les depenses par periode.

## 2. Fonctionnalites developpees

Perimetre volontairement restreint mais entierement termine, teste et documente :

- Ajout d'une depense avec validation metier (montant, categorie, date).
- Calcul du total global et du total par categorie.
- Definition d'un budget mensuel.
- Detection et alerte de depassement de budget.
- Filtrage des depenses par periode (`from` / `to`).
- Interface web permettant le parcours complet (definir budget -> ajouter depense -> voir le resume).

## 3. Regles metier principales

1. **Montant strictement positif** : une depense doit toujours avoir un montant > 0. Un montant nul ou negatif est refuse.
2. **Categorie valide** : seule une categorie de la liste autorisee (`food`, `transport`, `leisure`, `bills`) est acceptee.
3. **Depassement de budget** : le budget est depasse uniquement si le total des depenses est strictement superieur au seuil mensuel. Atteindre exactement le seuil ne declenche pas d'alerte.
4. **Refus des depenses futures** : une depense dont la date est posterieure a aujourd'hui est refusee.

## 4. Demarche TDD

La logique metier (`src/domain/budgetService.js`) a ete construite en TDD. Voici 3 cycles representatifs.

### Cycle 1 - Montant strictement positif

- **Comportement attendu** : une depense avec un montant <= 0 doit etre refusee.
- **Test ecrit** : `refuse un montant nul (cas limite)` et `refuse un montant negatif` dans `tests/unit/budgetService.test.js`, attendant qu'un `BudgetError` soit leve.
- **Resultat initial** : echec (la fonction `validateExpense` n'existait pas encore).
- **Code ajoute** : creation de `validateExpense` avec la verification `amount <= 0` levant `BudgetError("Le montant doit etre strictement positif")`.
- **Resultat final** : succes.

### Cycle 2 - Detection du depassement de budget

- **Comportement attendu** : le budget est depasse uniquement si le total est strictement superieur au seuil ; egalite = pas de depassement.
- **Test ecrit** : `detecte un depassement quand le total depasse le seuil` et le cas limite `ne signale pas de depassement quand le total egale le seuil`.
- **Resultat initial** : echec (`isOverBudget` absente).
- **Code ajoute** : `isOverBudget(expenses, monthlyBudget)` retournant `totalExpenses(expenses) > monthlyBudget`.
- **Resultat final** : succes. Le choix du comparateur strict `>` est directement valide par le cas limite (egalite).

### Cycle 3 - Refus d'une depense future

- **Comportement attendu** : une depense datee apres aujourd'hui est refusee, mais une depense datee d'aujourd'hui est acceptee.
- **Test ecrit** : `refuse une depense future (regle metier 4)` et le cas limite `accepte une depense datee d'aujourd'hui`. La date du jour est injectee (`{ today }`) pour rendre le test deterministe.
- **Resultat initial** : echec (aucun controle de date).
- **Code ajoute** : comparaison `date > today` levant `BudgetError("Une depense future est refusee")`, avec `today` injectable pour la testabilite.
- **Resultat final** : succes.

## 5. Risques qualite identifies

- **Mauvaise validation des donnees** : une route API qui accepterait un montant negatif ou une categorie inconnue. Couvert par la validation centralisee `validateExpense` et des tests d'integration sur les cas d'erreur (statut 400).
- **Erreur de calcul** : total ou total par categorie incorrect. Couvert par des tests unitaires dedies, dont des listes vides.
- **Erreur sur le cas limite du seuil** : confusion entre `>` et `>=` pour le depassement. Verrouille par un test de cas limite (total == seuil).
- **Regression sur une regle metier** : la suite de tests unitaires + la CI empechent une regression silencieuse.
- **Etat incoherent entre tests** : le stockage en memoire est partage ; une route de reset dediee (desactivee en production) garantit un etat propre avant chaque scenario E2E.

## 6. Strategie de tests

- **Tests unitaires** sur la logique metier pure (`budgetService`) : rapides, sans dependance reseau, ils verrouillent chaque regle metier et chaque calcul, cas limites inclus. C'est le coeur de la valeur metier, donc le plus densement teste.
- **Tests d'integration** (Supertest) sur l'API : ils verifient que routes + validation + stockage fonctionnent ensemble, avec verification du statut HTTP et du format de reponse JSON. Ils couvrent ce que les tests unitaires ne voient pas : le branchement Express et la traduction des erreurs metier en 400.
- **Test E2E** (Playwright) : il valide le parcours utilisateur reel via le navigateur (definir un budget, ajouter une depense, voir la liste et le budget restant, declencher l'alerte). Pertinent car c'est le scenario central du produit du point de vue utilisateur.

**Ce qui est couvert** : regles metier, calculs, validation API, format/statut des reponses, parcours utilisateur principal, cas d'erreur.

**Ce qui n'est pas couvert** : persistance reelle en base de donnees (stockage en memoire volontaire), authentification, concurrence multi-utilisateurs, internationalisation. Ces points sont hors perimetre assume.

## 7. Tests unitaires realises

Fichier : `tests/unit/budgetService.test.js` (17 tests).

- Cas nominal : depense valide acceptee, total et total par categorie corrects, resume complet.
- Cas limites : montant = 0 refuse, total == seuil (pas de depassement), depense datee du jour acceptee, listes vides.
- Cas d'erreur : montant negatif, categorie invalide, date future, format de date invalide, budget negatif.

## 8. Tests d'integration realises

Fichier : `tests/integration/api.test.js` (6 tests, Supertest).

- Cas nominal : `POST /api/expenses` -> 201 + JSON avec id ; `PUT /api/budget` + `GET /api/summary` -> total, restant et depassement corrects ; filtre par periode sur `GET /api/expenses`.
- Cas d'erreur : montant negatif -> 400, categorie invalide -> 400, budget negatif -> 400.
- Verifications : statut HTTP et format de reponse (`content-type` JSON, structure du body).

## 9. Test E2E realise

Fichier : `tests/e2e/budget.spec.js` (Playwright, 2 scenarios).

- **Parcours principal** : ouverture de l'app -> definition d'un budget de 200 -> ajout d'une depense de 50 -> verification de son apparition dans la liste et du budget restant (150) -> ajout d'une seconde depense qui declenche l'alerte de depassement.
- **Parcours d'erreur** : tentative d'ajout d'une depense au montant negatif -> message d'erreur affiche et aucune depense ajoutee.
- **Selecteurs robustes** : uniquement des `data-testid`, jamais de texte visible ni de position, pour resister aux changements de mise en forme.
- **Resultat visible verifie** : contenu de la liste, valeurs total/restant, visibilite de l'alerte.

## 10. Pipeline CI/CD

- **Ou** : `.github/workflows/ci.yml` (GitHub Actions).
- **Quand** : a chaque `push` sur `main`/`master` et a chaque `pull_request`.
- **Commandes executees** : `npm ci`, `npm run test:unit`, `npm run test:integration`, installation du navigateur Playwright puis `npm run e2e`.
- **En cas d'echec d'un test** : l'etape correspondante echoue, le job passe au rouge et la fusion peut etre bloquee. Le rapport Playwright est publie en artefact meme en cas d'echec (`if: always()`).
- **Limites actuelles** : pas de cache du navigateur Playwright (reinstalle a chaque run), pas de seuil de couverture bloquant, pas de deploiement (CI seulement, pas de CD reel).

## 11. Utilisation de l'IA generative

- **Outil utilise** : Claude (Claude Code).
- **Prompts utilises** (resume) : lecture du sujet PDF et synthese des attendus ; choix de la stack et du theme ; generation du squelette, de la logique metier en TDD, des tests et de la pipeline.
- **Ce qui a ete conserve** : la structure du projet (domaine / repository / app), les regles metier et leur formulation, l'organisation des suites de tests.
- **Ce qui a ete modifie / corrige** : ajout d'une route de reset dediee aux tests E2E apres detection d'un etat partage entre scenarios (test initialement en echec), puis correction validee par re-execution.
- **Ce qui a ete refuse** : aucune dependance superflue ni complexite inutile (pas de base de donnees, pas de framework front lourd) afin de garder un perimetre simple et maitrise.
- **Limites observees** : l'IA ne detecte pas seule les effets de bord d'etat partage entre tests ; c'est l'execution reelle des tests qui a revele le probleme. L'etudiant reste responsable du code et des tests rendus, qui ont tous ete executes et verifies.

## 12. Limites actuelles

- Stockage en memoire : les donnees sont perdues au redemarrage du serveur.
- Pas d'authentification ni de gestion multi-utilisateurs.
- Periode budgetaire non segmentee par mois calendaire (budget global sur l'ensemble des depenses enregistrees).

## 13. Ameliorations possibles

- Persistance via une base de donnees (SQLite/PostgreSQL) avec une base de test dediee.
- Gestion du budget par mois calendaire et historique.
- Ajout d'un seuil de couverture bloquant dans la CI et mise en cache du navigateur Playwright.
- Authentification et budgets par utilisateur.

## Preuve d'execution

Voir `docs/preuves-tests.txt`. Synthese :

```
Test Files  2 passed (2)
     Tests  23 passed (23)     (17 unitaires + 6 integration)
Couverture globale : 94.44 %
E2E Playwright : 2 passed
```
