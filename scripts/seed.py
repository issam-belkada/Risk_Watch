"""Charge le jeu de données fictif dans la base de DÉVELOPPEMENT.

Usage, depuis la racine du projet :
    python -m scripts.seed           # crée l'organisation de démo si elle n'existe pas
    python -m scripts.seed --reset   # la supprime, puis la recrée
"""

import argparse
import csv
import os
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import SessionLocal
from app.models import Client, Facture, Organisation, User
from app.schemas.clients import ClientCreate
from app.security import hasher_mot_de_passe
from app.services.import_factures import lire_csv

DONNEES = Path("data")
NOM_ORGANISATION = "Démo RiskWatch"
EMAIL_ADMIN = "demo@riskwatch.fr"
MOT_DE_PASSE = os.getenv("DEMO_PASSWORD", "demo-riskwatch-2026")


def lire_clients() -> list[ClientCreate]:
    with open(DONNEES / "clients.csv", encoding="utf-8", newline="") as fichier:
        return [
            ClientCreate(**{k: v for k, v in ligne.items() if v != ""})
            for ligne in csv.DictReader(fichier)
        ]


def peupler(db: Session) -> tuple[int, int]:
    organisation = Organisation(nom=NOM_ORGANISATION)
    admin = User(
        email=EMAIL_ADMIN,
        nom="Admin Démo",
        mot_de_passe_hache=hasher_mot_de_passe(MOT_DE_PASSE),
        role="admin",
        organisation=organisation,
    )
    db.add(admin)
    db.flush()

    clients_par_siren: dict[str, Client] = {}
    for c in lire_clients():
        client = Client(
            organisation_id=organisation.id,
            raison_sociale=c.raison_sociale,
            siren=c.siren,
            secteur=c.secteur.value,
            tranche_effectif=c.tranche_effectif.value,
            date_creation=c.date_creation,
            delai_paiement_jours=c.delai_paiement_jours,
        )
        db.add(client)
        clients_par_siren[c.siren] = client
    db.flush()

    valides, erreurs, _ = lire_csv(
        (DONNEES / "factures.csv").read_bytes(), max_lignes=1_000_000
    )
    if erreurs:
        raise SystemExit(f"factures.csv invalide : {erreurs[:3]}")

    db.add_all(
        Facture(
            client_id=clients_par_siren[f.siren_client].id,
            numero=f.numero,
            montant_ttc=f.montant_ttc,
            date_emission=f.date_emission,
            date_echeance=f.date_echeance,
            date_paiement=f.date_paiement,
        )
        for _, f in valides
    )
    db.commit()
    return len(clients_par_siren), len(valides)


def main() -> None:
    if settings.environment == "prod":
        raise SystemExit("Refus : ce script ne doit jamais tourner en production.")

    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--reset",
        action="store_true",
        help="supprime l'organisation de démo avant de la recréer",
    )
    args = parser.parse_args()

    with SessionLocal() as db:
        existante = db.scalars(
            select(Organisation).where(Organisation.nom == NOM_ORGANISATION)
        ).first()

        if existante and not args.reset:
            print("L'organisation de démo existe déjà (utilise --reset pour la recréer).")
            return
        if existante:
            db.delete(existante)
            db.commit()

        nb_clients, nb_factures = peupler(db)

    print(f"Organisation de démo créée : {nb_clients} clients, {nb_factures} factures.")
    print(f"Connexion : {EMAIL_ADMIN} / {MOT_DE_PASSE}")


if __name__ == "__main__":
    main()