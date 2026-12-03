from datetime import date, timedelta

import numpy as np
import pytest

from app.ml.modele import ModeleCharge

CLIENT = {
    "raison_sociale": "Hôtel du Parc",
    "secteur": "hotellerie_restauration",
    "tranche_effectif": "10-49",
}


class FauxPipeline:
    """Donne 20 % de risque à toutes les factures."""

    def predict_proba(self, X):
        n = len(X)
        return np.column_stack([np.full(n, 0.8), np.full(n, 0.2)])


def modele_faux():
    return ModeleCharge(pipeline=FauxPipeline(), metriques={"entraine_le": "2026-11-30"})


def facture(client_id, numero, montant, echeance_dans):
    echeance = date.today() + timedelta(days=echeance_dans)
    return {
        "client_id": client_id,
        "numero": numero,
        "montant_ttc": montant,
        "date_emission": (echeance - timedelta(days=30)).isoformat(),
        "date_echeance": echeance.isoformat(),
    }


@pytest.fixture
def headers(make_headers):
    return make_headers()


@pytest.fixture
def donnees(client, headers):
    cid = client.post("/clients", json=CLIENT, headers=headers).json()["id"]
    # Facture 1 : échue depuis 60 jours, non payée, donc retard de plus de 30 jours confirmé.
    f1 = client.post("/factures", json=facture(cid, "F-1", "1000.00", -60), headers=headers).json()["id"]
    # Facture 2 : pas encore échue, donc issue incertaine (le modèle donne 20 %).
    f2 = client.post("/factures", json=facture(cid, "F-2", "500.00", 10), headers=headers).json()["id"]
    return cid, f1, f2


def test_tableau_de_bord(client, headers, donnees, monkeypatch):
    monkeypatch.setattr(client.app.state, "modele", modele_faux(), raising=False)

    r = client.get("/dashboard", headers=headers)

    assert r.status_code == 200
    d = r.json()
    assert d["nb_factures_ouvertes"] == 2
    assert d["encours_total"] == "1500.00"
    assert d["montant_echu"] == "1000.00"
    assert d["montant_retard_confirme_30j"] == "1000.00"
    assert d["montant_a_risque_prevu"] == "100.00"
    assert d["repartition_par_niveau"]["eleve"] == {"nb_factures": 1, "montant": "500.00"}
    assert d["modele_entraine_le"] == "2026-11-30"
    top = d["clients_a_risque"][0]
    assert top["raison_sociale"] == "Hôtel du Parc"
    assert top["montant_a_risque_total"] == "1100.00"


def test_une_facture_payee_sort_du_tableau_de_bord(client, headers, donnees, monkeypatch):
    monkeypatch.setattr(client.app.state, "modele", modele_faux(), raising=False)
    _, f1, _ = donnees
    paiement = (date.today() - timedelta(days=5)).isoformat()
    client.post(f"/factures/{f1}/paiement", json={"date_paiement": paiement}, headers=headers)

    d = client.get("/dashboard", headers=headers).json()

    assert d["nb_factures_ouvertes"] == 1
    assert d["encours_total"] == "500.00"
    assert d["montant_retard_confirme_30j"] == "0.00"


def test_tableau_de_bord_isole_par_organisation(client, make_headers, monkeypatch):
    monkeypatch.setattr(client.app.state, "modele", modele_faux(), raising=False)
    headers_a = make_headers("alice@atelier-dupont.fr", nom_organisation="Atelier Dupont")
    headers_b = make_headers("bruno@autre-entreprise.fr", nom_organisation="Autre Entreprise")
    cid = client.post("/clients", json=CLIENT, headers=headers_a).json()["id"]
    client.post("/factures", json=facture(cid, "F-1", "1000.00", 10), headers=headers_a)

    d_a = client.get("/dashboard", headers=headers_a).json()
    d_b = client.get("/dashboard", headers=headers_b).json()

    assert d_a["nb_factures_ouvertes"] == 1
    assert d_b["nb_factures_ouvertes"] == 0
    assert d_b["encours_total"] == "0.00"
    assert d_b["clients_a_risque"] == []


def test_tableau_de_bord_sans_modele(client, headers, monkeypatch):
    monkeypatch.setattr(client.app.state, "modele", None, raising=False)

    assert client.get("/dashboard", headers=headers).status_code == 503


def test_tableau_de_bord_sans_token(client):
    assert client.get("/dashboard").status_code == 401