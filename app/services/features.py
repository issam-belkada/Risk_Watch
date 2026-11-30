from dataclasses import dataclass
from datetime import date

from app.services.retards import jours_de_retard

SEUIL_RETARD_JOURS = 30

COLONNES_NUMERIQUES = [
    "montant_ttc",
    "delai_paiement_jours",
    "age_entreprise_ans",
    "mois_emission",
    "nb_factures_passees",
    "nb_factures_echues",
    "nb_factures_ouvertes",
    "retard_moyen_passe",
    "retard_max_passe",
    "retard_derniere_echue",
    "taux_retard_passe",
    "taux_retard_30j_passe",
    "encours_actuel",
    "ratio_montant_moyen",
]
COLONNES_CATEGORIELLES = ["secteur", "tranche_effectif"]


@dataclass(frozen=True)
class ClientSimple:
    secteur: str
    tranche_effectif: str
    date_creation: date | None
    delai_paiement_jours: int


@dataclass(frozen=True)
class FactureSimple:
    id: int
    montant: float
    date_emission: date
    date_echeance: date
    date_paiement: date | None


def calculer_features(
    facture: FactureSimple,
    client: ClientSimple,
    factures_du_client: list[FactureSimple],
) -> dict:
    t = facture.date_emission

    # Seules les factures émises AVANT t sont connues.
    passees = [f for f in factures_du_client if f.date_emission < t]

    def paiement_connu(f: FactureSimple) -> date | None:
        # Un paiement n'est connu que s'il a eu lieu AVANT t.
        if f.date_paiement is not None and f.date_paiement < t:
            return f.date_paiement
        return None

    # Factures dont on connaît déjà le comportement : payées ou échues à la date t.
    echues = [f for f in passees if paiement_connu(f) is not None or f.date_echeance < t]
    couples = [(f, jours_de_retard(f.date_echeance, paiement_connu(f), t)) for f in echues]
    retards = [r for _, r in couples]

    # Le comportement observé sur la facture échue la plus récente.
    retard_derniere_echue = (
        max(couples, key=lambda c: (c[0].date_echeance, c[0].id))[1] if couples else 0
    )

    encours = sum(f.montant for f in passees if paiement_connu(f) is None)
    montant_moyen = sum(f.montant for f in passees) / len(passees) if passees else None

    age = None
    if client.date_creation is not None:
        age = max(0, (t - client.date_creation).days) / 365.25

    return {
        "montant_ttc": facture.montant,
        "delai_paiement_jours": client.delai_paiement_jours,
        "age_entreprise_ans": age,
        "mois_emission": t.month,
        "secteur": client.secteur,
        "tranche_effectif": client.tranche_effectif,
        "nb_factures_passees": len(passees),
        "nb_factures_echues": len(echues),
        "nb_factures_ouvertes": len(passees) - len(echues),
        "retard_moyen_passe": sum(retards) / len(retards) if retards else 0.0,
        "retard_max_passe": float(max(retards)) if retards else 0.0,
        "retard_derniere_echue": float(retard_derniere_echue),
        "taux_retard_passe": (
            sum(1 for r in retards if r > 0) / len(retards) if retards else 0.0
        ),
        "taux_retard_30j_passe": (
            sum(1 for r in retards if r > SEUIL_RETARD_JOURS) / len(retards)
            if retards
            else 0.0
        ),
        "encours_actuel": encours,
        "ratio_montant_moyen": facture.montant / montant_moyen if montant_moyen else 1.0,
    }


def etiquette(facture: FactureSimple, aujourdhui: date) -> bool | None:
    """La réponse à prédire : retard de plus de 30 jours ?

    Renvoie None tant que la fenêtre d'observation est incomplète, c'est-à-dire
    tant que l'échéance date de 30 jours ou moins : garder seulement les factures
    déjà payées dans cette période biaiserait le taux de retard vers le bas.
    """
    if (aujourdhui - facture.date_echeance).days <= SEUIL_RETARD_JOURS:
        return None

    paiement = facture.date_paiement
    if paiement is not None and paiement > aujourdhui:
        paiement = None  # ce paiement n'a pas encore eu lieu à cette date

    return jours_de_retard(facture.date_echeance, paiement, aujourdhui) > SEUIL_RETARD_JOURS