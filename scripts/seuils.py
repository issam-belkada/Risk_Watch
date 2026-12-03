"""Que se passe-t-il selon le seuil choisi ? (sur le jeu de test)

Usage : python -m scripts.seuils
"""

from datetime import date

import numpy as np
import pandas as pd
from sqlalchemy import select

from app.database import SessionLocal
from app.ml.dataset import CIBLE, construire_jeu
from app.ml.train import COLONNES, OPTIONS_MODELE_RETENU, decouper, entrainer
from app.models import Organisation
from scripts.generate_data import AS_OF
from scripts.seed import NOM_ORGANISATION

DATE_COUPURE = date(2026, 1, 1)


def main() -> None:
    with SessionLocal() as db:
        organisation = db.scalars(
            select(Organisation).where(Organisation.nom == NOM_ORGANISATION)
        ).first()
        if organisation is None:
            raise SystemExit("Organisation de démo absente : lance python -m scripts.seed")
        df = construire_jeu(db, organisation.id, AS_OF)

    pipeline, _ = entrainer(df, DATE_COUPURE, **OPTIONS_MODELE_RETENU)
    _, test = decouper(df, DATE_COUPURE)
    p = pipeline.predict_proba(test[COLONNES])[:, 1]
    y = test[CIBLE].to_numpy()

    print(f"Factures du test : {len(y)} | en retard : {y.sum()} ({y.mean():.1%})")
    print(f"Probabilité la plus basse : {p.min():.1%} | médiane : {np.median(p):.1%}"
          f" | la plus haute : {p.max():.1%}")
    print(f"Part des factures sous 20 % : {(p < 0.20).mean():.0%}\n")

    lignes = []
    for seuil in [0.10, 0.15, 0.20, 0.25, 0.30]:
        signalees = p >= seuil
        lignes.append(
            {
                "seuil": f"{seuil:.0%}",
                "factures signalées": f"{signalees.mean():.0%}",
                "retards attrapés": f"{y[signalees].sum() / y.sum():.0%}",
                "alertes justifiées": f"{y[signalees].mean():.0%}" if signalees.any() else "-",
            }
        )
    print(pd.DataFrame(lignes).to_string(index=False))


if __name__ == "__main__":
    main()