from sqlalchemy import func, select

from app.models import Client, Facture
from app.services.import_factures import lire_csv
from scripts import generate_data, seed


def preparer_donnees(tmp_path, monkeypatch):
    monkeypatch.setattr(generate_data, "SORTIE", tmp_path)
    generate_data.main()
    monkeypatch.setattr(seed, "DONNEES", tmp_path)
    return tmp_path


def test_peupler_charge_tous_les_clients_et_toutes_les_factures(db, tmp_path, monkeypatch):
    dossier = preparer_donnees(tmp_path, monkeypatch)
    attendues, _, _ = lire_csv((dossier / "factures.csv").read_bytes())

    seed.peupler(db)

    assert db.scalar(select(func.count(Client.id))) == generate_data.N_CLIENTS
    assert db.scalar(select(func.count(Facture.id))) == len(attendues)


def test_donnees_demo_isolees_des_autres_organisations(
    client, db, tmp_path, monkeypatch, make_headers, se_connecter
):
    preparer_donnees(tmp_path, monkeypatch)
    seed.peupler(db)

    headers_demo = se_connecter(seed.EMAIL_ADMIN, seed.MOT_DE_PASSE)
    headers_autre = make_headers("alice@atelier-dupont.fr", nom_organisation="Atelier Dupont")

    assert len(client.get("/clients?limite=100", headers=headers_demo).json()) == 100
    assert client.get("/clients", headers=headers_autre).json() == []
    assert client.get("/factures", headers=headers_autre).json() == []