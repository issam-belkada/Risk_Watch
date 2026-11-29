from collections import defaultdict
from datetime import date

import pandas as pd
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Client, Facture
from app.services.features import (
    ClientSimple,
    FactureSimple,
    calculer_features,
    etiquette,
)

CIBLE = "en_retard_30j"


def construire_jeu(
    db: Session, organisation_id: int, aujourdhui: date | None = None
) -> pd.DataFrame:
    aujourdhui = aujourdhui or date.today()

    clients = db.scalars(
        select(Client).where(Client.organisation_id == organisation_id)
    ).all()
    factures = db.scalars(
        select(Facture)
        .join(Client, Facture.client_id == Client.id)
        .where(Client.organisation_id == organisation_id)
    ).all()

    par_client: dict[int, list[FactureSimple]] = defaultdict(list)
    for f in factures:
        par_client[f.client_id].append(
            FactureSimple(
                id=f.id,
                montant=float(f.montant_ttc),
                date_emission=f.date_emission,
                date_echeance=f.date_echeance,
                date_paiement=f.date_paiement,
            )
        )

    lignes = []
    for c in clients:
        client = ClientSimple(
            secteur=c.secteur,
            tranche_effectif=c.tranche_effectif,
            date_creation=c.date_creation,
            delai_paiement_jours=c.delai_paiement_jours,
        )
        historique = par_client.get(c.id, [])
        for f in historique:
            cible = etiquette(f, aujourdhui)
            if cible is None:
                continue
            ligne = calculer_features(f, client, historique)
            ligne.update(
                {
                    "facture_id": f.id,
                    "client_id": c.id,
                    "date_emission": f.date_emission,
                    "date_echeance": f.date_echeance,
                    CIBLE: int(cible),
                }
            )
            lignes.append(ligne)

    return pd.DataFrame(lignes)