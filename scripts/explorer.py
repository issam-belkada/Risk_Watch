"""Explore le jeu d'entraînement de l'organisation de démo.

Usage : python -m scripts.explorer
"""

import pandas as pd
from sqlalchemy import select

from app.database import SessionLocal
from app.ml.dataset import CIBLE, construire_jeu
from app.models import Organisation
from scripts.seed import NOM_ORGANISATION
from scripts.generate_data import AS_OF


def taux_par(df: pd.DataFrame, colonne: str) -> pd.DataFrame:
    return df.groupby(colonne, observed=True)[CIBLE].agg(taux="mean", n="count").round(3)


def main() -> None:
    pd.set_option("display.width", 120)

    with SessionLocal() as db:
        organisation = db.scalars(
            select(Organisation).where(Organisation.nom == NOM_ORGANISATION)
        ).first()
        if organisation is None:
            raise SystemExit("Organisation de démo absente : lance python -m scripts.seed")
        df = construire_jeu(db, organisation.id, AS_OF)

    print(f"{len(df)} factures exploitables")
    print(f"Taux de retard de plus de 30 jours : {df[CIBLE].mean():.1%}\n")

    manquantes = df.isna().sum()
    print("Valeurs manquantes :")
    print(manquantes[manquantes > 0].to_string() or "aucune", "\n")

    print("Par secteur :")
    print(taux_par(df, "secteur"), "\n")

    print("Par taille :")
    print(taux_par(df, "tranche_effectif"), "\n")

    df["taux_retard_passe_classe"] = pd.cut(df["taux_retard_passe"], [-0.01, 0, 0.25, 0.5, 1.0])
    print("Par taux de retard passé :")
    print(taux_par(df, "taux_retard_passe_classe"), "\n")

    df["trimestre"] = pd.to_datetime(df["date_emission"]).dt.to_period("Q")
    print("Par trimestre d'émission :")
    print(taux_par(df, "trimestre"))


if __name__ == "__main__":
    main()