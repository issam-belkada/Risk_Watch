from datetime import date
from decimal import Decimal

from pydantic import BaseModel


class Niveau(BaseModel):
    nb_factures: int
    montant: Decimal


class ClientARisque(BaseModel):
    client_id: int
    raison_sociale: str
    nb_factures_ouvertes: int
    encours: Decimal
    montant_retard_confirme: Decimal
    montant_a_risque_prevu: Decimal
    montant_a_risque_total: Decimal


class TableauDeBord(BaseModel):
    date_du_jour: date
    nb_factures_ouvertes: int
    encours_total: Decimal
    montant_echu: Decimal
    montant_retard_confirme_30j: Decimal
    montant_a_risque_prevu: Decimal
    repartition_par_niveau: dict[str, Niveau]
    clients_a_risque: list[ClientARisque]
    modele_entraine_le: str | None = None