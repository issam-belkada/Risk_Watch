from datetime import date

import numpy as np
import pandas as pd
import pytest
from sqlalchemy import select

from app.ml.dataset import CIBLE, construire_jeu
from app.ml.train import (
    COLONNES,
    COLONNES_RETENUES,
    OPTIONS_MODELE_RETENU,
    coefficients,
    construire_pipeline,
    decouper,
    difference_auc_bootstrap,
    entrainer,
    evaluer,
    plis_temporels,
    table_calibration,
)
from app.models import Organisation
from app.services.features import COLONNES_NUMERIQUES
from scripts import generate_data, seed


def test_decoupage_temporel_avec_purge():
    df = pd.DataFrame(
        {
            "date_emission": [date(2025, 6, 1), date(2025, 12, 15), date(2026, 1, 10)],
            "date_echeance": [date(2025, 7, 1), date(2026, 1, 14), date(2026, 2, 9)],
            CIBLE: [0, 1, 0],
        }
    )

    entrainement, test = decouper(df, date(2026, 1, 1))

    # La 2e facture est émise avant la coupure, mais son issue n'était pas encore connue.
    assert list(entrainement.index) == [0]
    assert list(test.index) == [2]


def test_evaluer_scores_parfaits():
    m = evaluer([0, 0, 1, 1], [0.1, 0.2, 0.8, 0.9])

    assert m["roc_auc"] == 1.0
    assert m["pr_auc"] == 1.0
    assert m["brier"] == pytest.approx(0.025)
    assert m["brier_reference"] == pytest.approx(0.25)
    assert m["rappel_top_20pct"] == pytest.approx(0.5)
    assert m["lift_top_20pct"] == pytest.approx(2.0)


def test_evaluer_scores_inverses():
    m = evaluer([0, 0, 1, 1], [0.9, 0.8, 0.2, 0.1])

    assert m["roc_auc"] == 0.0


def test_pipeline_sur_le_jeu_de_demo(db, tmp_path, monkeypatch):
    monkeypatch.setattr(generate_data, "SORTIE", tmp_path)
    generate_data.main()
    monkeypatch.setattr(seed, "DONNEES", tmp_path)
    seed.peupler(db)
    organisation = db.scalars(
        select(Organisation).where(Organisation.nom == seed.NOM_ORGANISATION)
    ).one()
    df = construire_jeu(db, organisation.id, generate_data.AS_OF)

    pipeline, metriques = entrainer(df, date(2026, 1, 1))

    assert metriques["n_train"] > 500
    assert metriques["n_test"] > 100
    assert metriques["roc_auc"] > 0.58
    assert metriques["pr_auc"] > metriques["pr_auc_reference"]
    assert metriques["lift_top_20pct"] > 1.0

    nouvelle = pd.DataFrame(
        [
            {
                "montant_ttc": 1500.0,
                "delai_paiement_jours": 30,
                "age_entreprise_ans": None,
                "mois_emission": 3,
                "nb_factures_passees": 0,
                "nb_factures_echues": 0,
                "retard_moyen_passe": 0.0,
                "taux_retard_passe": 0.0,
                "encours_actuel": 0.0,
                "ratio_montant_moyen": 1.0,
                "secteur": "secteur_jamais_vu",
                "tranche_effectif": "10-49",
                "nb_factures_ouvertes": 0,
                "retard_max_passe": 0.0,
                "retard_derniere_echue": 0.0,
                "taux_retard_30j_passe": 0.0,
            }
        ]
    )
    probabilite = pipeline.predict_proba(nouvelle[COLONNES])[0, 1]
    assert 0.0 <= probabilite <= 1.0

    noms = coefficients(pipeline).index
    assert "num__taux_retard_passe" in noms
    assert "cat__secteur_construction" in noms


def test_plis_temporels_sans_fuite_ni_chevauchement():
    jours = pd.date_range("2025-01-01", "2026-03-01", freq="D")
    df = pd.DataFrame(
        {
            "date_emission": jours.date,
            "date_echeance": (jours + pd.Timedelta(days=30)).date,
            CIBLE: 0,
        }
    )
    bornes = [date(2025, 5, 1), date(2025, 9, 1), date(2026, 1, 1)]

    plis = list(plis_temporels(df, bornes))

    assert len(plis) == 2
    for (debut, fin), (entrainement, validation) in zip(zip(bornes, bornes[1:]), plis):
        emission_entr = pd.to_datetime(entrainement["date_emission"])
        echeance_entr = pd.to_datetime(entrainement["date_echeance"])
        emission_val = pd.to_datetime(validation["date_emission"])

        assert emission_entr.max() < pd.Timestamp(debut)
        assert (echeance_entr + pd.Timedelta(days=30) < pd.Timestamp(debut)).all()
        assert emission_val.min() >= pd.Timestamp(debut)
        assert emission_val.max() < pd.Timestamp(fin)
        assert emission_val.max() < pd.Timestamp(bornes[-1])


@pytest.mark.parametrize(
    "options",
    [
        {},
        {"colonnes_numeriques": ["montant_ttc", "taux_retard_30j_passe"], "C": 0.05},
        {"modele": "gradient_boosting"},
    ],
)
def test_construire_pipeline_variantes(options):
    rng = np.random.default_rng(0)
    n = 300
    df = pd.DataFrame({c: rng.random(n) for c in COLONNES_NUMERIQUES})
    df["secteur"] = rng.choice(["commerce", "sante"], n)
    df["tranche_effectif"] = rng.choice(["0-9", "10-49"], n)
    df.loc[:10, "age_entreprise_ans"] = np.nan
    cible = rng.integers(0, 2, n)

    pipeline = construire_pipeline(**options)
    pipeline.fit(df[COLONNES], cible)
    probabilites = pipeline.predict_proba(df[COLONNES])[:, 1]

    assert probabilites.shape == (n,)
    assert ((probabilites >= 0) & (probabilites <= 1)).all()

def test_modele_retenu_sans_compteurs():
    assert "taux_retard_passe" in COLONNES_RETENUES
    assert "retard_derniere_echue" in COLONNES_RETENUES
    for compteur in ["nb_factures_passees", "nb_factures_echues", "encours_actuel"]:
        assert compteur not in COLONNES_RETENUES
    assert OPTIONS_MODELE_RETENU["C"] == 0.05


def test_bootstrap_scores_identiques():
    rng = np.random.default_rng(1)
    y = rng.integers(0, 2, 200)
    score = rng.random(200)

    assert difference_auc_bootstrap(y, score, score) == (0.0, 0.0)


def test_bootstrap_modele_parfait_contre_hasard():
    rng = np.random.default_rng(1)
    y = rng.integers(0, 2, 200)

    bas, haut = difference_auc_bootstrap(y, y.astype(float), rng.random(200))

    assert bas > 0.3
    assert haut <= 0.6


def test_table_calibration():
    p = np.linspace(0.01, 0.99, 100)
    y = (p > 0.5).astype(int)

    table = table_calibration(y, p)

    assert len(table) == 5
    assert table["n"].sum() == 100
    assert table["taux_observe"].is_monotonic_increasing