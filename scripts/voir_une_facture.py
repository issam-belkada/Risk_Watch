"""Suit une facture à travers le pipeline : variables, vérité, probabilité.

Usage :
    python -m scripts.voir_une_facture          # une facture au hasard de la démo
    python -m scripts.voir_une_facture 1234     # une facture précise (son id)
"""

import sys
from datetime import date

import pandas as pd
from sqlalchemy import func, select

from app.database import SessionLocal
from app.ml import modele as registre
from app.ml.train import COLONNES
from app.models import Client, Facture, Organisation
from app.routers.scores import vers_simple
from app.services.features import ClientSimple, calculer_features, etiquette
from scripts.generate_data import AS_OF
from scripts.seed import NOM_ORGANISATION


def main() -> None:
    modele = registre.charger()
    if modele is None:
        raise SystemExit("Aucun modèle : lance d'abord python -m scripts.entrainer_modele")

    with SessionLocal() as db:
        if len(sys.argv) > 1:
            f = db.get(Facture, int(sys.argv[1]))
        else:
            f = db.scalars(
                select(Facture)
                .join(Client, Facture.client_id == Client.id)
                .join(Organisation, Client.organisation_id == Organisation.id)
                .where(
                    Organisation.nom == NOM_ORGANISATION,
                    Facture.date_emission >= date(2026, 1, 1),
                    Facture.date_emission < date(2026, 6, 1),
                )
                .order_by(func.random())
                .limit(1)
            ).first()
        if f is None:
            raise SystemExit("Facture introuvable")

        c = f.client
        historique = [vers_simple(x) for x in c.factures]
        client = ClientSimple(
            c.secteur, c.tranche_effectif, c.date_creation, c.delai_paiement_jours
        )
        simple = vers_simple(f)

        features = calculer_features(simple, client, historique)
        verite = etiquette(simple, AS_OF)
        probabilite = modele.pipeline.predict_proba(
            pd.DataFrame([features])[COLONNES]
        )[0, 1]

    print(
        f"Facture {f.numero} (id {f.id}) | émise le {f.date_emission}"
        f" | échéance {f.date_echeance} | payée : {f.date_paiement}"
    )
    print(f"Client : {c.raison_sociale} ({c.secteur}, {c.tranche_effectif})\n")
    print("Variables calculées à la date d'émission :")
    for nom, valeur in features.items():
        print(f"  {nom:26} {valeur}")
    print(f"\nProbabilité de retard > 30 j annoncée par le modèle : {probabilite:.1%}")
    reponse = {
        True: "OUI, en retard de plus de 30 jours",
        False: "NON",
        None: "inconnue (trop récente)",
    }[verite]
    print(f"Ce qui s'est réellement passé : {reponse}")


if __name__ == "__main__":
    main()