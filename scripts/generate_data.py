"""Génère un jeu de données FICTIF : data/clients.csv et data/factures.csv.

Usage, depuis la racine du projet :
    python -m scripts.generate_data
"""

import csv
import math
from datetime import date, timedelta
from pathlib import Path
import argparse

import numpy as np

from app.services.retards import jours_de_retard
from app.services.siren import siren_valide

SEED = 42
N_CLIENTS = 300
DEBUT = date(2024, 1, 1)
FIN_EMISSION = date(2026, 10, 31)
AS_OF = date(2026, 11, 25)  # date d'observation : on ne connaît rien après
SORTIE = Path("data")

SECTEURS = {
    "commerce": 0.25,
    "industrie": 0.15,
    "services": 0.25,
    "construction": 0.12,
    "transport": 0.07,
    "hotellerie_restauration": 0.08,
    "sante": 0.04,
    "autre": 0.04,
}
EFFET_SECTEUR = {
    "commerce": 0.0,
    "industrie": 0.1,
    "services": -0.2,
    "construction": 0.6,
    "transport": 0.3,
    "hotellerie_restauration": 0.4,
    "sante": -0.4,
    "autre": 0.0,
}
TRANCHES = {"0-9": 0.45, "10-49": 0.35, "50-249": 0.15, "250+": 0.05}
EFFET_TRANCHE = {"0-9": 0.5, "10-49": 0.2, "50-249": -0.1, "250+": -0.4}
FACTURES_PAR_TRANCHE = {"0-9": 8, "10-49": 15, "50-249": 24, "250+": 34}
MU_MONTANT = {"0-9": 6.5, "10-49": 7.3, "50-249": 8.0, "250+": 8.7}
EFFET_DELAI = {30: 0.2, 45: 0.0, 60: -0.2}
INTERCEPT = -1.2

COLONNES_CLIENTS = [
    "raison_sociale",
    "siren",
    "secteur",
    "tranche_effectif",
    "date_creation",
    "delai_paiement_jours",
]
COLONNES_FACTURES = [
    "numero",
    "siren_client",
    "montant_ttc",
    "date_emission",
    "date_echeance",
    "date_paiement",
]


def sigmoide(x: float) -> float:
    return 1 / (1 + math.exp(-x))


def generer_siren(rng, deja_pris: set) -> str:
    while True:
        base = "".join(str(c) for c in rng.integers(0, 10, size=8))
        for cle in range(10):
            siren = base + str(cle)
            if siren_valide(siren) and siren not in deja_pris:
                deja_pris.add(siren)
                return siren


def generer_clients(rng, n: int | None = None) -> list[dict]:
    n = n or N_CLIENTS
    sirens: set = set()
    clients = []
    for i in range(1, n + 1):
        age_ans = float(np.clip(rng.gamma(2.0, 6.0), 0.5, 60))
        clients.append(
            {
                "raison_sociale": f"Société {i:03d}",
                "siren": generer_siren(rng, sirens),
                "secteur": str(rng.choice(list(SECTEURS), p=list(SECTEURS.values()))),
                "tranche_effectif": str(
                    rng.choice(list(TRANCHES), p=list(TRANCHES.values()))
                ),
                "date_creation": AS_OF - timedelta(days=int(age_ans * 365)),
                "delai_paiement_jours": int(
                    rng.choice([30, 45, 60], p=[0.55, 0.30, 0.15])
                ),
                # Variables cachées : servent à simuler, jamais écrites dans les CSV
                "_age_ans": age_ans,
                "_fiabilite": float(rng.normal(0, 0.8)),
            }
        )
    return clients


def generer_factures(rng, clients: list[dict]) -> list[dict]:
    factures = []
    compteur = 0
    jours_periode = (FIN_EMISSION - DEBUT).days

    for c in clients:
        tranche = c["tranche_effectif"]
        n = int(rng.poisson(FACTURES_PAR_TRANCHE[tranche]))
        decalages = sorted(int(j) for j in rng.integers(0, jours_periode + 1, size=n))
        recent = 0.0  # mémoire des retards récents de ce client

        for decalage in decalages:
            compteur += 1
            emission = DEBUT + timedelta(days=decalage)
            echeance = emission + timedelta(days=c["delai_paiement_jours"])
            montant = round(
                float(np.clip(rng.lognormal(MU_MONTANT[tranche], 0.8), 50, 200_000)), 2
            )

            z = (
                INTERCEPT
                + EFFET_SECTEUR[c["secteur"]]
                + EFFET_TRANCHE[tranche]
                - 0.03 * min(c["_age_ans"], 30)
                + EFFET_DELAI[c["delai_paiement_jours"]]
                + c["_fiabilite"]
                + 0.35 * (math.log(montant) - 7.0)
                + 0.8 * recent
                + (0.3 if emission.month in (8, 12) else 0.0)
            )
            en_retard = bool(rng.random() < sigmoide(z))

            if en_retard and rng.random() < 0.05:
                retard = None  # facture jamais payée
            elif en_retard:
                retard = min(1 + int(rng.lognormal(3.0 + 0.3 * c["_fiabilite"], 0.8)), 365)
            else:
                retard = -int(rng.integers(0, 8))  # payée 0 à 7 jours avant l'échéance

            date_paiement = None
            if retard is not None:
                paiement = echeance + timedelta(days=retard)
                if paiement <= AS_OF:  # un paiement futur n'est pas encore connu
                    date_paiement = paiement

            recent = 0.6 * recent + 0.4 * (1.0 if en_retard else 0.0)

            factures.append(
                {
                    "numero": f"F-{compteur:05d}",
                    "siren_client": c["siren"],
                    "montant_ttc": f"{montant:.2f}",
                    "date_emission": emission,
                    "date_echeance": echeance,
                    "date_paiement": date_paiement,
                }
            )
    return factures


def resultat_connu(f: dict) -> bool:
    """Issue certaine : l'échéance remonte à plus de 30 jours."""
    return (AS_OF - f["date_echeance"]).days > 30


def retard_superieur_30j(f: dict) -> bool:
    return jours_de_retard(f["date_echeance"], f["date_paiement"], AS_OF) > 30


def ecrire_csv(chemin: Path, colonnes: list[str], lignes: list[dict]) -> None:
    with open(chemin, "w", newline="", encoding="utf-8") as fichier:
        ecrivain = csv.DictWriter(fichier, fieldnames=colonnes, extrasaction="ignore")
        ecrivain.writeheader()
        for ligne in lignes:
            ecrivain.writerow(
                {c: ("" if ligne[c] is None else ligne[c]) for c in colonnes}
            )


def afficher_resume(clients: list[dict], factures: list[dict]) -> None:
    payees = [f for f in factures if f["date_paiement"] is not None]
    connues = [f for f in factures if resultat_connu(f)]
    positives = [f for f in connues if retard_superieur_30j(f)]
    print(f"Clients : {len(clients)}")
    print(f"Factures : {len(factures)} (payées : {len(payees)})")
    print(f"Issue connue : {len(connues)} factures")
    print(f"Payées ou impayées avec plus de 30 jours de retard : {len(positives)}")
    print(f"Taux : {len(positives) / len(connues):.1%}")
    print(f"Fichiers écrits dans : {SORTIE.resolve()}")


def main(n_clients: int | None = None) -> None:
    rng = np.random.default_rng(SEED)
    clients = generer_clients(rng, n_clients)
    factures = generer_factures(rng, clients)
    SORTIE.mkdir(exist_ok=True)
    ecrire_csv(SORTIE / "clients.csv", COLONNES_CLIENTS, clients)
    ecrire_csv(SORTIE / "factures.csv", COLONNES_FACTURES, factures)
    afficher_resume(clients, factures)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--clients", type=int, default=None, help=f"nombre de clients (défaut : {N_CLIENTS})"
    )
    main(parser.parse_args().clients)