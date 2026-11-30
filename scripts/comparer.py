"""Compare plusieurs modèles par validation glissante. Le jeu de TEST n'est pas utilisé.

Usage : python -m scripts.comparer
"""

from datetime import date

import pandas as pd
from sqlalchemy import select

from app.database import SessionLocal
from app.ml.dataset import CIBLE, construire_jeu
from app.ml.train import COLONNES, construire_pipeline, evaluer, plis_temporels
from app.models import Organisation
from app.services.features import COLONNES_NUMERIQUES
from scripts.seed import NOM_ORGANISATION
from scripts.generate_data import AS_OF

BORNES = [date(2025, 1, 1), date(2025, 5, 1), date(2025, 9, 1), date(2026, 1, 1)]
COMPTEURS = [
    "nb_factures_passees",
    "nb_factures_echues",
    "nb_factures_ouvertes",
    "encours_actuel",
]
SANS_COMPTEURS = [c for c in COLONNES_NUMERIQUES if c not in COMPTEURS]


def regle(colonne):
    return lambda entrainement, validation: validation[colonne]


def fabrique_modele(**options):
    def scorer(entrainement, validation):
        pipeline = construire_pipeline(**options)
        pipeline.fit(entrainement[COLONNES], entrainement[CIBLE])
        return pipeline.predict_proba(validation[COLONNES])[:, 1]

    return scorer


CANDIDATS = {
    "Règle : taux de retard passé": regle("taux_retard_passe"),
    "Règle : taux de retard > 30 j passé": regle("taux_retard_30j_passe"),
    "Logistique complète (C=1)": fabrique_modele(),
    "Logistique complète (C=0,05)": fabrique_modele(C=0.05),
    "Logistique sans compteurs (C=1)": fabrique_modele(colonnes_numeriques=SANS_COMPTEURS),
    "Logistique sans compteurs (C=0,05)": fabrique_modele(
        colonnes_numeriques=SANS_COMPTEURS, C=0.05
    ),
    "Gradient boosting": fabrique_modele(modele="gradient_boosting"),
}


def evaluer_plis(df: pd.DataFrame, scorer) -> pd.DataFrame:
    resultats = []
    for entrainement, validation in plis_temporels(df, BORNES):
        score = scorer(entrainement, validation)
        resultats.append(evaluer(validation[CIBLE], score))
    return pd.DataFrame(resultats)


def main() -> None:
    pd.set_option("display.width", 140)

    with SessionLocal() as db:
        organisation = db.scalars(
            select(Organisation).where(Organisation.nom == NOM_ORGANISATION)
        ).first()
        if organisation is None:
            raise SystemExit("Organisation de démo absente : lance python -m scripts.seed")
        df = construire_jeu(db, organisation.id, AS_OF)

    print("Fenêtres de validation :")
    for i, (entrainement, validation) in enumerate(plis_temporels(df, BORNES), start=1):
        print(
            f"  pli {i} : entraînement {len(entrainement)} | validation {len(validation)}"
            f" ({int(validation[CIBLE].sum())} retards)"
        )

    lignes = {}
    for nom, scorer in CANDIDATS.items():
        r = evaluer_plis(df, scorer)
        lignes[nom] = {
            "roc_auc": r["roc_auc"].mean(),
            "roc_min": r["roc_auc"].min(),
            "roc_max": r["roc_auc"].max(),
            "pr_auc": r["pr_auc"].mean(),
            "rappel_top_20pct": r["rappel_top_20pct"].mean(),
            "gain_brier": (r["brier_reference"] - r["brier"]).mean(),
        }
        if nom.startswith("Règle"):
            lignes[nom]["gain_brier"] = float("nan")

    tableau = pd.DataFrame(lignes).T.sort_values("roc_auc", ascending=False)
    print("\nRésultats moyens sur les fenêtres de validation :")
    print(tableau.round(3).to_string())
    print("\n(gain_brier > 0 : meilleur qu'un taux constant ; < 0 : pire)\n")

    df["trimestre"] = pd.to_datetime(df["date_emission"]).dt.to_period("Q")
    par_trimestre = df.groupby("trimestre", observed=True).agg(
        taux=(CIBLE, "mean"),
        historique_moyen=("nb_factures_passees", "mean"),
        n=(CIBLE, "count"),
    )
    print("Par trimestre d'émission (hypothèse 1) :")
    print(par_trimestre.round(3).to_string())


if __name__ == "__main__":
    main()