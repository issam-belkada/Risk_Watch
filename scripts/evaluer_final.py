"""Évaluation finale du modèle retenu sur le jeu de TEST.

Usage : python -m scripts.evaluer_final
"""

from datetime import date

import pandas as pd
from sqlalchemy import select

from app.database import SessionLocal
from app.ml.dataset import CIBLE, construire_jeu
from app.ml.train import (
    OPTIONS_MODELE_RETENU,
    coefficients,
    decouper,
    difference_auc_bootstrap,
    entrainer,
    evaluer,
    table_calibration,
)
from app.models import Organisation
from scripts.seed import NOM_ORGANISATION
from scripts.generate_data import AS_OF

DATE_COUPURE = date(2026, 1, 1)


def main() -> None:
    pd.set_option("display.width", 140)

    with SessionLocal() as db:
        organisation = db.scalars(
            select(Organisation).where(Organisation.nom == NOM_ORGANISATION)
        ).first()
        if organisation is None:
            raise SystemExit("Organisation de démo absente : lance python -m scripts.seed")
        df = construire_jeu(db, organisation.id, AS_OF)
        

    pipeline, metriques = entrainer(df, DATE_COUPURE, **OPTIONS_MODELE_RETENU)
    _, test = decouper(df, DATE_COUPURE)

    colonnes_modele = list(pipeline.named_steps["prepro"].feature_names_in_)
    probabilites = pipeline.predict_proba(test[colonnes_modele])[:, 1]
    regle = test["taux_retard_passe"].to_numpy()
    regle_eval = evaluer(test[CIBLE], regle)

    print(f"Test : {metriques['n_test']} factures, {metriques['taux_positifs_test']:.1%} de retards\n")

    colonnes = ["roc_auc", "pr_auc", "rappel_top_20pct", "lift_top_20pct"]
    tableau = pd.DataFrame(
        {
            "Hasard": {
                "roc_auc": 0.5,
                "pr_auc": metriques["pr_auc_reference"],
                "rappel_top_20pct": 0.2,
                "lift_top_20pct": 1.0,
            },
            "Règle (taux de retard passé)": {c: regle_eval[c] for c in colonnes},
            "Logistique retenue": {c: metriques[c] for c in colonnes},
        }
    ).round(3)
    print(tableau.to_string(), "\n")

    bas, haut = difference_auc_bootstrap(test[CIBLE], probabilites, regle)
    print(f"Différence d'AUC (modèle - règle) : intervalle à 95 % = [{bas:+.3f} ; {haut:+.3f}]")
    print("  (si l'intervalle contient 0, rien ne prouve une différence)\n")

    print(
        f"Brier : modèle {metriques['brier']:.4f} | référence (taux constant) "
        f"{metriques['brier_reference']:.4f}\n"
    )

    print("Calibration (probabilité annoncée contre fréquence observée) :")
    print(table_calibration(test[CIBLE], probabilites).round(3).to_string(), "\n")

    print("Coefficients :")
    print(coefficients(pipeline).round(3).to_string())


if __name__ == "__main__":
    main()