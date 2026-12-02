"""Entraîne le modèle retenu, mesure sa fiabilité sur le test et le sauvegarde.

Usage : python -m scripts.entrainer_modele
"""

from datetime import date

from sqlalchemy import select

from app.database import SessionLocal
from app.ml import modele as registre
from app.ml.dataset import CIBLE, construire_jeu
from app.ml.train import (
    COLONNES,
    OPTIONS_MODELE_RETENU,
    decouper,
    entrainer,
    intervalle_auc_bootstrap,
)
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

    pipeline, metriques = entrainer(df, DATE_COUPURE, **OPTIONS_MODELE_RETENU)

    _, test = decouper(df, DATE_COUPURE)
    probabilites = pipeline.predict_proba(test[COLONNES])[:, 1]
    bas, haut = intervalle_auc_bootstrap(test[CIBLE], probabilites)
    metriques.update(
        {
            "roc_auc_min": bas,
            "roc_auc_max": haut,
            "entraine_le": date.today().isoformat(),
            "donnees_jusqu_au": AS_OF.isoformat(),
        }
    )

    registre.sauvegarder(pipeline, metriques)

    taux = metriques["taux_positifs_test"]
    print(f"Modèle sauvegardé dans {registre.DOSSIER / 'modele.joblib'}\n")
    print(f"Entraîné sur {metriques['n_train']} factures, testé sur {metriques['n_test']}.")
    print(f"AUC sur le test : {metriques['roc_auc']:.3f} (intervalle à 95 % : {bas:.3f} à {haut:.3f})")
    print(f"Brier : {metriques['brier']:.4f} (un taux constant donnerait {metriques['brier_reference']:.4f})\n")
    print("En clair :")
    print(f"  Sur 100 factures, environ {100 * taux:.0f} seront payées avec plus de 30 jours de retard.")
    print(
        f"  En relançant les 20 mieux notées, on en couvre environ {100 * 0.2 * taux * metriques['lift_top_20pct']:.1f}"
        f" ({metriques['rappel_top_20pct']:.0%}), contre {20 * taux:.1f} en choisissant au hasard."
    )


if __name__ == "__main__":
    main()