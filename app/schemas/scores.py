from decimal import Decimal

from pydantic import BaseModel


class ScoreRead(BaseModel):
    facture_id: int
    probabilite: float
    niveau: str
    montant_a_risque: Decimal
    modele_entraine_le: str | None = None


class FiabiliteModele(BaseModel):
    entraine_le: str
    donnees_jusqu_au: str
    n_entrainement: int
    n_test: int
    taux_retard_observe: float
    roc_auc: float
    roc_auc_min: float
    roc_auc_max: float
    rappel_top_20pct: float
    lift_top_20pct: float
    brier: float
    brier_reference: float