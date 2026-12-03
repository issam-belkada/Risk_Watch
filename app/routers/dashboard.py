from collections import defaultdict
from datetime import date

import pandas as pd
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, get_modele
from app.ml.modele import ModeleCharge
from app.ml.train import COLONNES
from app.models import Client, Facture, User
from app.schemas.dashboard import TableauDeBord
from app.services.dashboard import ClientAvecNom, calculer_tableau_de_bord
from app.services.features import ClientSimple, FactureSimple

router = APIRouter(tags=["Tableau de bord"])


@router.get("/dashboard", response_model=TableauDeBord)
def tableau_de_bord(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    modele: ModeleCharge = Depends(get_modele),
):
    clients_db = db.scalars(
        select(Client).where(Client.organisation_id == user.organisation_id)
    ).all()

    lignes = db.execute(
        select(
            Facture.id,
            Facture.client_id,
            Facture.montant_ttc,
            Facture.date_emission,
            Facture.date_echeance,
            Facture.date_paiement,
        )
        .join(Client, Facture.client_id == Client.id)
        .where(Client.organisation_id == user.organisation_id)
    ).all()

    par_client = defaultdict(list)
    for id_, client_id, montant, emission, echeance, paiement in lignes:
        par_client[client_id].append(
            FactureSimple(
                id=id_,
                montant=float(montant),
                date_emission=emission,
                date_echeance=echeance,
                date_paiement=paiement,
            )
        )

    clients = [
        ClientAvecNom(
            id=c.id,
            nom=c.raison_sociale,
            simple=ClientSimple(
                c.secteur, c.tranche_effectif, c.date_creation, c.delai_paiement_jours
            ),
        )
        for c in clients_db
    ]

    def predire(lignes_features):
        df = pd.DataFrame(lignes_features)[COLONNES]
        return modele.pipeline.predict_proba(df)[:, 1].tolist()

    resultat = calculer_tableau_de_bord(clients, par_client, predire, date.today())
    resultat["modele_entraine_le"] = modele.metriques.get("entraine_le")
    return resultat