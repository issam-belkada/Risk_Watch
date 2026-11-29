import numpy as np
import pandas as pd
from sqlalchemy import select

from app.ml.dataset import CIBLE, construire_jeu
from app.models import Organisation
from app.services.features import COLONNES_CATEGORIELLES, COLONNES_NUMERIQUES
from scripts import generate_data, seed


def charger_demo(db, tmp_path, monkeypatch):
    monkeypatch.setattr(generate_data, "SORTIE", tmp_path)
    generate_data.main()
    monkeypatch.setattr(seed, "DONNEES", tmp_path)
    seed.peupler(db)
    return db.scalars(
        select(Organisation).where(Organisation.nom == seed.NOM_ORGANISATION)
    ).one()


def test_jeu_contient_les_variables_et_la_cible(db, tmp_path, monkeypatch):
    organisation = charger_demo(db, tmp_path, monkeypatch)

    df = construire_jeu(db, organisation.id, generate_data.AS_OF)

    attendues = COLONNES_NUMERIQUES + COLONNES_CATEGORIELLES + [
        CIBLE,
        "facture_id",
        "client_id",
        "date_emission",
    ]
    assert set(attendues) <= set(df.columns)
    assert set(df[CIBLE].unique()) <= {0, 1}
    assert not df[COLONNES_NUMERIQUES].isna().any().any()


def test_jeu_ne_garde_que_les_fenetres_completes(db, tmp_path, monkeypatch):
    organisation = charger_demo(db, tmp_path, monkeypatch)

    df = construire_jeu(db, organisation.id, generate_data.AS_OF)

    echeance = pd.to_datetime(df["date_emission"]) + pd.to_timedelta(
        df["delai_paiement_jours"], unit="D"
    )
    anciennete = (pd.Timestamp(generate_data.AS_OF) - echeance).dt.days
    assert (anciennete > 30).all()

    rng = np.random.default_rng(generate_data.SEED)
    clients = generate_data.generer_clients(rng)
    factures = generate_data.generer_factures(rng, clients)
    assert len(df) == sum(1 for f in factures if generate_data.resultat_connu(f))


def test_taux_de_retard_plausible_et_stable_dans_le_temps(db, tmp_path, monkeypatch):
    organisation = charger_demo(db, tmp_path, monkeypatch)

    df = construire_jeu(db, organisation.id, generate_data.AS_OF)

    assert 0.05 < df[CIBLE].mean() < 0.30
    par_annee = df.groupby(pd.to_datetime(df["date_emission"]).dt.year)[CIBLE].mean()
    assert (par_annee > 0.03).all()


def test_jeu_vide_pour_une_autre_organisation(db, tmp_path, monkeypatch):
    charger_demo(db, tmp_path, monkeypatch)
    autre = Organisation(nom="Autre entreprise")
    db.add(autre)
    db.flush()

    df = construire_jeu(db, autre.id, generate_data.AS_OF)

    assert df.empty