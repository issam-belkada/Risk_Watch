from datetime import date
from decimal import Decimal

from app.services.dashboard import ClientAvecNom, calculer_tableau_de_bord
from app.services.features import ClientSimple, FactureSimple

AUJOURDHUI = date(2026, 6, 30)


class Faux:
    """Une fausse fonction de prédiction : même probabilité pour tout le monde."""

    def __init__(self, p=0.2):
        self.p = p
        self.recus = []

    def __call__(self, lignes):
        self.recus.extend(lignes)
        return [self.p] * len(lignes)


def fac(id, montant, emission, echeance, paiement=None):
    return FactureSimple(
        id=id,
        montant=montant,
        date_emission=emission,
        date_echeance=echeance,
        date_paiement=paiement,
    )


def client(id, nom):
    return ClientAvecNom(
        id=id,
        nom=nom,
        simple=ClientSimple("commerce", "10-49", date(2020, 1, 1), 30),
    )


def donnees():
    clients = [client(1, "Alpha"), client(2, "Beta")]
    factures = {
        1: [
            fac(1, 1000.0, date(2026, 1, 1), date(2026, 1, 31)),
            fac(2, 500.0, date(2026, 5, 1), date(2026, 5, 31)),
            fac(3, 200.0, date(2026, 6, 15), date(2026, 7, 15)),
            fac(4, 300.0, date(2026, 2, 1), date(2026, 3, 3), paiement=date(2026, 3, 1)),
        ],
        2: [fac(5, 400.0, date(2026, 6, 1), date(2026, 7, 1))],
    }
    return clients, factures


def test_totaux_et_classement():
    clients, factures = donnees()

    r = calculer_tableau_de_bord(clients, factures, Faux(0.2), AUJOURDHUI)

    assert r["nb_factures_ouvertes"] == 4
    assert r["encours_total"] == Decimal("2100.00")
    assert r["montant_echu"] == Decimal("1500.00")
    assert r["montant_retard_confirme_30j"] == Decimal("1000.00")
    assert r["montant_a_risque_prevu"] == Decimal("220.00")
    assert r["repartition_par_niveau"]["eleve"] == {"nb_factures": 3, "montant": Decimal("1100.00")}
    assert r["repartition_par_niveau"]["faible"]["nb_factures"] == 0

    alpha, beta = r["clients_a_risque"]
    assert alpha["raison_sociale"] == "Alpha"
    assert alpha["nb_factures_ouvertes"] == 3
    assert alpha["encours"] == Decimal("1700.00")
    assert alpha["montant_retard_confirme"] == Decimal("1000.00")
    assert alpha["montant_a_risque_prevu"] == Decimal("140.00")
    assert alpha["montant_a_risque_total"] == Decimal("1140.00")
    assert beta["montant_a_risque_total"] == Decimal("80.00")


def test_le_modele_ne_note_que_les_factures_incertaines():
    clients, factures = donnees()
    predire = Faux()

    calculer_tableau_de_bord(clients, factures, predire, AUJOURDHUI)

    # La facture 1 (150 jours de retard) est confirmée : elle n'est pas envoyée au modèle.
    # La facture 2 a exactement 30 jours de retard : pas encore « plus de 30 », donc incertaine.
    assert len(predire.recus) == 3


def test_aucune_facture_ouverte():
    predire = Faux()

    r = calculer_tableau_de_bord([client(1, "Alpha")], {1: []}, predire, AUJOURDHUI)

    assert r["nb_factures_ouvertes"] == 0
    assert r["encours_total"] == Decimal("0.00")
    assert r["clients_a_risque"] == []
    assert predire.recus == []


def test_seuls_les_dix_premiers_clients():
    clients = [client(i, f"Client {i}") for i in range(1, 13)]
    factures = {i: [fac(i, 100.0 * i, date(2026, 6, 1), date(2026, 7, 1))] for i in range(1, 13)}

    r = calculer_tableau_de_bord(clients, factures, Faux(0.2), AUJOURDHUI)

    assert [c["client_id"] for c in r["clients_a_risque"]] == list(range(12, 2, -1))


def test_les_montants_restent_exacts():
    factures = {1: [fac(i, 0.1, date(2026, 6, 1), date(2026, 7, 1)) for i in (1, 2, 3)]}

    r = calculer_tableau_de_bord([client(1, "Alpha")], factures, Faux(0.2), AUJOURDHUI)

    assert r["encours_total"] == Decimal("0.30")