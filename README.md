# RiskWatch

**Suivi des factures impayées et prédiction du risque de retard de paiement.**

Les petites entreprises manquent souvent de trésorerie à cause de factures payées en retard, et ne s'en aperçoivent qu'une fois le retard installé. RiskWatch est une application web full stack (React + FastAPI) qui estime, dès l'émission d'une facture, la probabilité qu'elle soit payée avec **plus de 30 jours de retard**, et calcule le **montant à risque** pour aider à choisir qui relancer en premier.

> ⚠️ Les données sont **synthétiques** (générées par un script) : les résultats valident la méthode, pas une performance réelle.

![Tableau de bord RiskWatch](docs/screenshots/dashboard.png)

| Score d'une facture | Fiabilité du modèle |
|---|---|
| ![Score de risque](docs/screenshots/score.png) | ![Fiabilité du modèle](docs/screenshots/modele.png) |

## Fonctionnalités

- **Authentification** par JWT dans un cookie `HttpOnly`, mots de passe hachés avec Argon2, contrôle de l'origine des requêtes qui modifient des données.
- **Rôles** (`lecteur`, `analyste`, `admin`) et **isolation stricte** : une organisation ne voit jamais les données d'une autre.
- **Clients** avec validation du SIREN (algorithme de Luhn).
- **Factures** : statut et jours de retard **calculés** (jamais stockés), paiement, modification et suppression encadrées, **import CSV** validé ligne par ligne (tout ou rien).
- **Score de risque** d'une facture : probabilité, niveau (faible, moyen, élevé), montant à risque.
- **Fiabilité du modèle** consultable : AUC et son intervalle, rappel, lift, score de Brier.
- **Tableau de bord** : encours, montant échu, retards confirmés, montant à risque prévu, clients les plus risqués.

### Interface web

| Page | Contenu | Accès |
|---|---|---|
| Tableau de bord | Indicateurs, répartition par niveau de risque, clients les plus risqués | Tous |
| Factures | Liste, filtre par statut, recherche, graphiques, détail et score | Tous |
| Clients | Liste, recherche, fiche avec factures | Tous (création : analyste, admin) |
| Paiement, import CSV | Enregistrer un paiement, importer des factures | Analyste, admin |
| Utilisateurs, fiabilité du modèle | Gérer les membres, consulter les métriques | Admin |
| Profil | Informations du compte | Tous |

Mode clair et sombre, menu adapté au rôle et au mobile. La création, la modification et la suppression de factures, ainsi que la modification et la suppression de clients, passent pour l'instant par l'API.

## Technologies

| Partie | Outils |
|---|---|
| Front-end | React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Axios, Recharts |
| Back-end | Python, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic |
| Base de données | PostgreSQL 16 |
| Machine learning | scikit-learn, pandas, NumPy, joblib |
| Tests et outils | pytest, Ruff, Oxlint, Docker Compose |

## Le volet machine learning

**Question :** une facture sera-t-elle payée avec plus de 30 jours de retard ?

**Démarche :**
- Données simulées avec des règles connues (secteur, taille, ancienneté, habitudes de paiement, facteur caché propre à chaque client) : 3 000 clients, environ 42 000 factures.
- Variables calculées **uniquement avec ce qu'on savait à la date d'émission** de la facture, pour éviter la fuite de données. Un test vérifie que le résultat est identique avec un historique tronqué.
- Étiquette définie seulement quand l'issue est certaine (échéance dépassée de plus de 30 jours), pour éviter le biais des factures récentes.
- **Découpage dans le temps** (entraînement 2024-2025, test 2026) avec purge à la frontière, et **validation glissante** pour choisir le modèle. Le jeu de test n'a servi qu'à confirmer.
- Chaque modèle est comparé à une **règle simple** : le taux de retard passé du client.

**Résultats (AUC, 0,5 = hasard) :**

| | Validation glissante | Test |
|---|---|---|
| Gradient boosting | 0,693 | |
| Règle : taux de retard passé | 0,688 | 0,694 |
| Régression logistique (retenue) | 0,681 | 0,685 |

**Conclusion :** le machine learning ne fait pas mieux que la règle simple sur ces données (intervalle de la différence sur le test : [−0,015 ; −0,002]). Le plafond vient du monde simulé, pas du volume : passer de 4 000 à 42 000 factures a resserré les mesures sans dépasser 0,69. La régression logistique est retenue pour ses **probabilités** (Brier 5 % meilleur qu'un taux constant), nécessaires au montant à risque, et pour ses coefficients lisibles. Elle est bien calibrée pour les risques élevés mais surestime d'environ 2 points les risques faibles.

## Démarrage rapide

**Prérequis :** Docker et Docker Compose pour l'API et PostgreSQL, Node.js 22+ pour l'interface web.

### 1. API et base de données

```bash
git clone https://github.com/issam-belkada/Risk_Watch.git
cd Risk_Watch
echo "SECRET_KEY=$(openssl rand -hex 32)" > .env
docker compose up --build -d
```

Puis, une seule fois, générer les données de démonstration et entraîner le modèle :

```bash
docker compose exec api python -m scripts.generate_data --clients 3000
docker compose exec api python -m scripts.seed
docker compose exec api python -m scripts.entrainer_modele
docker compose restart api
```

### 2. Interface web

```bash
cd frontend
npm install
npm run dev
```

| Service | Adresse |
|---|---|
| Interface web | http://localhost:5173 |
| API | http://localhost:8000 |
| Documentation de l'API | http://localhost:8000/redoc ou http://localhost:8000/docs |

Compte de démonstration (développement uniquement) : `demo@riskwatch.fr` / `demo-riskwatch-2026`.

> Utiliser `localhost:5173`, et non `127.0.0.1:5173` : l'API refuse (403) les requêtes `POST`, `PATCH` et `DELETE` dont l'en-tête `Origin` n'est pas autorisé. Pour la même raison, « Try it out » dans `/docs` ne fonctionne que pour les lectures, sauf si `http://localhost:8000` est ajouté à `CORS_ORIGINS`.

### Conteneurs

Deux conteneurs sont lancés : `db` (image officielle `postgres:16`) et `api` (construite par le `Dockerfile`). Les migrations s'appliquent automatiquement au démarrage. Les données, la base et le modèle sont conservés dans des volumes Docker.

| Commande | Effet |
|---|---|
| `docker compose down` | Arrête les conteneurs, garde les données |
| `docker compose up -d` | Relance (ajouter `--build` si le code a changé) |
| `docker compose down -v` | Supprime aussi la base, les données et le modèle |

## Développement local (sans Docker)

**Prérequis :** Python 3.12+, PostgreSQL.

```bash
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # puis remplir DATABASE_URL, TEST_DATABASE_URL et SECRET_KEY
alembic upgrade head
python -m scripts.generate_data --clients 3000
python -m scripts.seed
python -m scripts.entrainer_modele
uvicorn app.main:app --reload
```

L'interface web se lance comme à l'étape 2 ci-dessus.

## Configuration

| Variable | Rôle | Défaut |
|---|---|---|
| `DATABASE_URL` | Base PostgreSQL | obligatoire |
| `SECRET_KEY` | Signature des JWT | obligatoire |
| `TEST_DATABASE_URL` | Base des tests | nécessaire pour `pytest` |
| `ENVIRONMENT` | `dev`, `test` ou `prod` (`prod` : cookie `Secure`) | `dev` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Durée de la session | `30` |
| `CORS_ORIGINS` | Origines autorisées à modifier des données, en JSON : `["http://localhost:5173"]` | `localhost:5173` |
| `COOKIE_SAMESITE` | `lax`, `strict` ou `none` | `lax` |
| `VITE_API_URL` (dans `frontend/.env`) | Adresse de l'API | `http://localhost:8000` |

Avec Docker, `docker-compose.yml` ne transmet que `SECRET_KEY` et `POSTGRES_PASSWORD` depuis `.env` : les autres variables s'ajoutent dans la section `environment` du service `api`.

## API

| Méthode | Route | Rôle minimum |
|---|---|---|
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | public |
| GET | `/auth/me` | lecteur |
| GET, POST | `/users` | admin |
| GET | `/clients`, `/clients/{id}` | lecteur |
| POST, PATCH | `/clients`, `/clients/{id}` | analyste |
| DELETE | `/clients/{id}` | admin |
| GET | `/factures`, `/factures/{id}`, `/factures/{id}/score` | lecteur |
| POST, PATCH | `/factures`, `/factures/{id}` | analyste |
| POST | `/factures/{id}/paiement`, `/factures/import` | analyste |
| DELETE | `/factures/{id}` | admin |
| GET | `/dashboard`, `/ml/modele` | lecteur |
| GET | `/health` | public |

### Format de l'import CSV

Fichier UTF-8, séparateur `;` ou `,`, 2 Mo et 5 000 lignes maximum. `date_paiement` est facultative et le client doit déjà exister (repéré par son SIREN).

```csv
numero;siren_client;montant_ttc;date_emission;date_echeance;date_paiement
F-2026-001;480620590;1250,50;2026-10-01;2026-10-31;2026-11-05
F-2026-002;480620590;890,00;2026-11-15;2026-12-15;
```

## Tests

Les tests utilisent une base séparée (`TEST_DATABASE_URL` dans `.env`).

```bash
pytest
```

178 tests (back-end) : règles métier, validation, rôles, isolation entre organisations, absence de fuite de données, découpage temporel, API.

## Structure

```
app/
  routers/    # routes HTTP (auth, users, clients, factures, scores, dashboard)
  schemas/    # schémas Pydantic (entrées et sorties)
  services/   # logique métier pure : retards, variables ML, import CSV, tableau de bord
  ml/         # jeu d'entraînement, entraînement, sauvegarde du modèle
  models.py   # tables SQLAlchemy
scripts/      # génération de données, chargement, entraînement, expériences
alembic/      # migrations
tests/
frontend/src/
  pages/      # une page par écran
  components/ # mise en page, composants d'interface, protection des routes
  contexts/   # session et thème
  services/   # appels d'authentification
  lib/        # client Axios
  router/     # routes et accès par rôle
```

## Choix de conception

- Les calculs sont des **fonctions pures** dans `services/`, testables sans base ni serveur.
- Le statut d'une facture n'est **pas stocké** : il se calcule à partir des dates, donc il ne peut jamais être périmé.
- Les montants sont en `Decimal` (`Numeric` en base), jamais en `float`.
- Les règles importantes sont vérifiées **deux fois** : par Pydantic, puis par des contraintes PostgreSQL.
- Le JWT est dans un cookie **`HttpOnly`** : le JavaScript de la page ne peut pas le lire.
- Les rôles sont vérifiés **par l'API** ; l'interface masque seulement ce qui n'est pas accessible.
- L'entraînement et le service utilisent **les mêmes fonctions** de calcul des variables.

## Limites et pistes d'amélioration

- Données synthétiques uniquement.
- Un seul modèle, entraîné par un script : pas de versionnage ni de ré-entraînement automatique.
- Les scores sont recalculés à chaque requête : sur de gros volumes, il faudrait les précalculer.
- Les retards ne sont pas plafonnés : une facture jamais payée peut dominer certaines variables.
- Pas de jetons de rafraîchissement, pas de limitation du nombre de tentatives de connexion.
- L'interface affiche seulement les 10 premiers clients et les 10 premières factures : la pagination existe dans l'API, pas encore dans l'interface. Les recherches et les totaux de ces pages portent donc sur ces lignes.
- L'interface web n'a pas de tests automatisés et n'est pas incluse dans Docker Compose.

## Auteur

Projet personnel d'Issam Belkada.
