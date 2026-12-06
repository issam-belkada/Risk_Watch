# RiskWatch

**Suivi des factures impayées et prédiction du risque de retard de paiement.**

Les petites entreprises manquent souvent de trésorerie à cause de factures payées en retard, et ne s'en aperçoivent qu'une fois le retard installé. RiskWatch est une API qui estime, dès l'émission d'une facture, la probabilité qu'elle soit payée avec **plus de 30 jours de retard**, et calcule le **montant à risque** pour aider à choisir qui relancer en premier.

> ⚠️ Les données sont **synthétiques** (générées par un script) : les résultats valident la méthode, pas une performance réelle.

## Fonctionnalités

- **Authentification** par JWT, mots de passe hachés avec Argon2.
- **Rôles** (`lecteur`, `analyste`, `admin`) et **isolation stricte** : une organisation ne voit jamais les données d'une autre.
- **Clients** avec validation du SIREN (algorithme de Luhn).
- **Factures** : statut et jours de retard **calculés** (jamais stockés), paiement, modification et suppression encadrées, **import CSV** validé ligne par ligne (tout ou rien).
- **Score de risque** d'une facture : probabilité, niveau (faible, moyen, élevé), montant à risque.
- **Fiabilité du modèle** exposée par l'API.
- **Tableau de bord** : encours, montant échu, retards confirmés, montant à risque prévu, clients les plus risqués.

## Technologies

Python, FastAPI, Pydantic v2, SQLAlchemy 2, PostgreSQL, Alembic, pytest, scikit-learn, pandas, numpy, joblib.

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

## Démarrage rapide (Docker)

**Prérequis :** Docker et Docker Compose. Rien d'autre : PostgreSQL est fourni par un conteneur.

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

L'API est sur http://localhost:8000 (la racine redirige vers la documentation interactive, `/docs`).
Compte de démonstration (développement uniquement) : `demo@riskwatch.fr` / `demo-riskwatch-2026`.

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

## Tests

Les tests utilisent une base séparée (`TEST_DATABASE_URL` dans `.env`).

```bash
pytest
```

Plus de 170 tests : règles métier, validation, rôles, isolation entre organisations, absence de fuite de données, découpage temporel, API.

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
```

## Choix de conception

- Les calculs sont des **fonctions pures** dans `services/`, testables sans base ni serveur.
- Le statut d'une facture n'est **pas stocké** : il se calcule à partir des dates, donc il ne peut jamais être périmé.
- Les montants sont en `Decimal` (`Numeric` en base), jamais en `float`.
- Les règles importantes sont vérifiées **deux fois** : par Pydantic, puis par des contraintes PostgreSQL.
- L'entraînement et le service utilisent **les mêmes fonctions** de calcul des variables.

## Limites et pistes d'amélioration

- Données synthétiques uniquement.
- Un seul modèle, entraîné par un script : pas de versionnage ni de ré-entraînement automatique.
- Les scores sont recalculés à chaque requête : sur de gros volumes, il faudrait les précalculer.
- Les retards ne sont pas plafonnés : une facture jamais payée peut dominer certaines variables.
- Pas de jetons de rafraîchissement, pas de limitation du nombre de tentatives de connexion.
- À venir : Docker, interface web.

## Auteur

Projet personnel d'Issam Belkada.