from datetime import date

import pandas as pd
import pytest
from sqlalchemy import select

from app.ml.dataset import CIBLE, construire_jeu
from app.ml.train import COLONNES, coefficients, decouper, entrainer, evaluer
from app.models import Organisation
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
            }
        ]
    )
    probabilite = pipeline.predict_proba(nouvelle[COLONNES])[0, 1]
    assert 0.0 <= probabilite <= 1.0

    noms = coefficients(pipeline).index
    assert "num__taux_retard_passe" in noms
    assert "cat__secteur_construction" in noms