from decimal import Decimal

import pandas as pd
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, get_modele
from app.ml.modele import ModeleCharge, niveau_de_risque
from app.ml.train import COLONNES
from app.models import Facture, User
from app.routers.factures import get_facture_de_l_organisation
from app.schemas.scores import FiabiliteModele, ScoreRead
from app.services.features import ClientSimple, FactureSimple, calculer_features

router = APIRouter(tags=["Scores"])


def vers_simple(f: Facture) -> FactureSimple:
    return FactureSimple(
        id=f.id,
        montant=float(f.montant_ttc),
        date_emission=f.date_emission,
        date_echeance=f.date_echeance,
        date_paiement=f.date_paiement,
    )


@router.get("/factures/{facture_id}/score", response_model=ScoreRead)
def scorer_facture(
    facture: Facture = Depends(get_facture_de_l_organisation),
    modele: ModeleCharge = Depends(get_modele),
    db: Session = Depends(get_db),
):
    c = facture.client
    historique = db.scalars(select(Facture).where(Facture.client_id == c.id)).all()

    features = calculer_features(
        vers_simple(facture),
        ClientSimple(
            secteur=c.secteur,
            tranche_effectif=c.tranche_effectif,
            date_creation=c.date_creation,
            delai_paiement_jours=c.delai_paiement_jours,
        ),
        [vers_simple(f) for f in historique],
    )

    ligne = pd.DataFrame([features])[COLONNES]
    probabilite = round(float(modele.pipeline.predict_proba(ligne)[0, 1]), 4)

    return ScoreRead(
        facture_id=facture.id,
        probabilite=probabilite,
        niveau=niveau_de_risque(probabilite),
        montant_a_risque=(Decimal(str(probabilite)) * facture.montant_ttc).quantize(Decimal("0.01")),
        modele_entraine_le=modele.metriques.get("entraine_le"),
    )


@router.get("/ml/modele", response_model=FiabiliteModele)
def fiabilite_du_modele(
    modele: ModeleCharge = Depends(get_modele),
    user: User = Depends(get_current_user),
):
    m = modele.metriques
    return FiabiliteModele(
        entraine_le=m["entraine_le"],
        donnees_jusqu_au=m["donnees_jusqu_au"],
        n_entrainement=m["n_train"],
        n_test=m["n_test"],
        taux_retard_observe=m["taux_positifs_test"],
        roc_auc=m["roc_auc"],
        roc_auc_min=m["roc_auc_min"],
        roc_auc_max=m["roc_auc_max"],
        rappel_top_20pct=m["rappel_top_20pct"],
        lift_top_20pct=m["lift_top_20pct"],
        brier=m["brier"],
        brier_reference=m["brier_reference"],
    )