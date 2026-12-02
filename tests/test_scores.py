from datetime import date, timedelta
from decimal import Decimal

import numpy as np
import pandas as pd
import pytest

from app.ml.modele import ModeleCharge, charger, niveau_de_risque, sauvegarder
from app.ml.train import COLONNES, OPTIONS_MODELE_RETENU, construire_pipeline
from app.services.features import COLONNES_NUMERIQUES

CLIENT = {
    "raison_sociale": "Hôtel du Parc",
    "secteur": "hotellerie_restauration",
    "tranche_effectif": "10-49",
}

METRIQUES = {
    "entraine_le": "2026-11-30",
    "donnees_jusqu_au": "2026-11-25",
    "n_train": 2000,
    "n_test": 1000,
    "taux_positifs_test": 0.126,
    "roc_auc": 0.68,
    "roc_auc_min": 0.66,
    "roc_auc_max": 0.70,
    "rappel_top_20pct": 0.39,
    "lift_top_20pct": 1.97,
    "brier": 0.11,
    "brier_reference": 0.12,
}


def jeu_aleatoire(n: int = 300) -> pd.DataFrame:
    rng = np.random.default_rng(0)
    df = pd.DataFrame({c: rng.random(n) for c in COLONNES_NUMERIQUES})
    df["secteur"] = rng.choice(["commerce", "hotellerie_restauration"], n)
    df["tranche_effectif"] = rng.choice(["0-9", "10-49"], n)
    return df


def petit_modele() -> ModeleCharge:
    df = jeu_aleatoire()
    cible = np.random.default_rng(1).integers(0, 2, len(df))
    pipeline = construire_pipeline(**OPTIONS_MODELE_RETENU)
    pipeline.fit(df[COLONNES], cible)
    return ModeleCharge(pipeline=pipeline, metriques=METRIQUES)


@pytest.fixture
def headers(make_headers):
    return make_headers()


@pytest.fixture
def facture_id(client, headers):
    cid = client.post("/clients", json=CLIENT, headers=headers).json()["id"]
    echeance = date.today() + timedelta(days=15)
    payload = {
        "client_id": cid,
        "numero": "F-001",
        "montant_ttc": "1200.50",
        "date_emission": (echeance - timedelta(days=30)).isoformat(),
        "date_echeance": echeance.isoformat(),
    }
    return client.post("/factures", json=payload, headers=headers).json()["id"]


def test_score_d_une_facture(client, headers, facture_id, monkeypatch):
    monkeypatch.setattr(client.app.state, "modele", petit_modele(), raising=False)

    r = client.get(f"/factures/{facture_id}/score", headers=headers)

    assert r.status_code == 200
    d = r.json()
    assert 0.0 <= d["probabilite"] <= 1.0
    assert d["niveau"] in {"faible", "moyen", "eleve"}
    attendu = (Decimal(str(d["probabilite"])) * Decimal("1200.50")).quantize(Decimal("0.01"))
    assert Decimal(d["montant_a_risque"]) == attendu
    assert d["modele_entraine_le"] == "2026-11-30"


def test_score_sans_modele(client, headers, facture_id, monkeypatch):
    monkeypatch.setattr(client.app.state, "modele", None, raising=False)

    r = client.get(f"/factures/{facture_id}/score", headers=headers)

    assert r.status_code == 503


def test_score_d_une_facture_d_une_autre_organisation(client, make_headers, monkeypatch):
    monkeypatch.setattr(client.app.state, "modele", petit_modele(), raising=False)
    headers_a = make_headers("alice@atelier-dupont.fr", nom_organisation="Atelier Dupont")
    headers_b = make_headers("bruno@autre-entreprise.fr", nom_organisation="Autre Entreprise")
    cid = client.post("/clients", json=CLIENT, headers=headers_a).json()["id"]
    echeance = date.today() + timedelta(days=15)
    fid = client.post(
        "/factures",
        json={
            "client_id": cid,
            "numero": "F-001",
            "montant_ttc": "100.00",
            "date_emission": (echeance - timedelta(days=30)).isoformat(),
            "date_echeance": echeance.isoformat(),
        },
        headers=headers_a,
    ).json()["id"]

    assert client.get(f"/factures/{fid}/score", headers=headers_b).status_code == 404


def test_score_sans_token(client):
    assert client.get("/factures/1/score").status_code == 401


def test_fiabilite_du_modele(client, headers, monkeypatch):
    monkeypatch.setattr(client.app.state, "modele", petit_modele(), raising=False)

    r = client.get("/ml/modele", headers=headers)

    assert r.status_code == 200
    assert r.json()["roc_auc"] == 0.68
    assert r.json()["n_entrainement"] == 2000


def test_fiabilite_sans_modele(client, headers, monkeypatch):
    monkeypatch.setattr(client.app.state, "modele", None, raising=False)

    assert client.get("/ml/modele", headers=headers).status_code == 503


@pytest.mark.parametrize(
    "probabilite, attendu",
    [
        (0.0, "faible"),
        (0.099, "faible"),
        (0.10, "moyen"),
        (0.199, "moyen"),
        (0.20, "eleve"),
        (0.9, "eleve"),
    ],
)
def test_niveau_de_risque(probabilite, attendu):
    assert niveau_de_risque(probabilite) == attendu


def test_sauvegarde_et_chargement(tmp_path):
    modele = petit_modele()
    sauvegarder(modele.pipeline, modele.metriques, tmp_path)

    recharge = charger(tmp_path)

    assert recharge.metriques == METRIQUES
    df = jeu_aleatoire(20)
    np.testing.assert_allclose(
        modele.pipeline.predict_proba(df[COLONNES]),
        recharge.pipeline.predict_proba(df[COLONNES]),
    )


def test_charger_sans_fichier(tmp_path):
    assert charger(tmp_path) is None