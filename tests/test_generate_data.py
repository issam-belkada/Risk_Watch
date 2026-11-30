import numpy as np

from app.services.import_factures import lire_csv
from app.services.siren import siren_valide
from scripts import generate_data as gd


def generer():
    rng = np.random.default_rng(gd.SEED)
    clients = gd.generer_clients(rng)
    factures = gd.generer_factures(rng, clients)
    return clients, factures


def test_donnees_reproductibles():
    assert generer()[1] == generer()[1]


def test_sirens_valides_et_uniques():
    clients, _ = generer()
    sirens = [c["siren"] for c in clients]

    assert len(sirens) == gd.N_CLIENTS
    assert len(set(sirens)) == len(sirens)
    assert all(siren_valide(s) for s in sirens)


def test_dates_coherentes():
    _, factures = generer()

    for f in factures:
        assert f["date_emission"] <= f["date_echeance"]
        assert gd.DEBUT <= f["date_emission"] <= gd.FIN_EMISSION
        if f["date_paiement"] is not None:
            assert f["date_emission"] <= f["date_paiement"] <= gd.AS_OF


def test_taux_de_retard_plausible():
    _, factures = generer()
    connues = [f for f in factures if gd.resultat_connu(f)]
    positives = [f for f in connues if gd.retard_superieur_30j(f)]

    assert 0.05 < len(positives) / len(connues) < 0.30


def test_fichiers_importables_par_l_api(tmp_path, monkeypatch):
    monkeypatch.setattr(gd, "SORTIE", tmp_path)

    gd.main()

    valides, erreurs, nb = lire_csv((tmp_path / "factures.csv").read_bytes())
    assert erreurs == []
    assert nb == len(valides) > 0


def test_nombre_de_clients_reglable():
    rng = np.random.default_rng(gd.SEED)

    assert len(gd.generer_clients(rng, 7)) == 7