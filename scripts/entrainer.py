"""Entraîne un premier modèle sur le jeu de démo et affiche les résultats.

Usage : python -m scripts.entrainer
"""

from datetime import date

import pandas as pd
from sqlalchemy import select

from app.database import SessionLocal
from app.ml.dataset import CIBLE, construire_jeu
from app.ml.train import coefficients, decouper, entrainer, evaluer
from app.models import Organisation
from scripts.seed import NOM_ORGANISATION
from scripts.generate_data import AS_OF

DATE_COUPURE = date(2026, 1, 1)


def main() -> None:
    pd.set_option("display.width", 120)

    with SessionLocal() as db:
        organisation = db.scalars(
            select(Organisation).where(Organisation.nom == NOM_ORGANISATION)
        ).first()
        if organisation is None:
            raise SystemExit("Organisation de démo absente : lance python -m scripts.seed")
        df = construire_jeu(db, organisation.id, AS_OF)

    pipeline, metriques = entrainer(df, DATE_COUPURE)
    _, test = decouper(df, DATE_COUPURE)
    regle = evaluer(test[CIBLE], test["taux_retard_passe"])

    print(f"Entraînement : {metriques['n_train']} factures | Test : {metriques['n_test']} factures")
    print(
        f"Taux de retard > 30 j : entraînement {metriques['taux_positifs_train']:.1%}"
        f" | test {metriques['taux_positifs_test']:.1%}\n"
    )

    colonnes = ["roc_auc", "pr_auc", "rappel_top_20pct", "lift_top_20pct"]
    tableau = pd.DataFrame(
        {
            "Hasard": {
                "roc_auc": 0.5,
                "pr_auc": metriques["pr_auc_reference"],
                "rappel_top_20pct": 0.2,
                "lift_top_20pct": 1.0,
            },
            "Règle naïve (taux de retard passé)": {c: regle[c] for c in colonnes},
            "Régression logistique": {c: metriques[c] for c in colonnes},
        }
    ).round(3)
    print(tableau.to_string(), "\n")
    print(
        f"Brier : modèle {metriques['brier']:.4f}"
        f" | référence (taux constant) {metriques['brier_reference']:.4f}\n"
    )
    print("Coefficients les plus forts :")
    print(coefficients(pipeline).head(10).round(3))


if __name__ == "__main__":
    main()