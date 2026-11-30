from dataclasses import replace
from datetime import date

import numpy as np
import pytest

from app.services.features import (
    ClientSimple,
    FactureSimple,
    calculer_features,
    etiquette,
)
from scripts import generate_data as gd

CLIENT = ClientSimple(
    secteur="commerce",
    tranche_effectif="10-49",
    date_creation=date(2020, 1, 1),
    delai_paiement_jours=30,
)


def fac(id, emission, echeance, paiement=None, montant=1000.0):
    return FactureSimple(
        id=id,
        montant=montant,
        date_emission=emission,
        date_echeance=echeance,
        date_paiement=paiement,
    )


def test_client_sans_historique():
    n = fac(1, date(2026, 1, 1), date(2026, 1, 31))

    f = calculer_features(n, CLIENT, [n])

    assert f["nb_factures_passees"] == 0
    assert f["nb_factures_echues"] == 0
    assert f["retard_moyen_passe"] == 0.0
    assert f["taux_retard_passe"] == 0.0
    assert f["encours_actuel"] == 0.0
    assert f["ratio_montant_moyen"] == 1.0
    assert f["age_entreprise_ans"] == pytest.approx(6.0, abs=0.01)
    assert f["mois_emission"] == 1
    assert f["nb_factures_ouvertes"] == 0
    assert f["retard_max_passe"] == 0.0
    assert f["retard_derniere_echue"] == 0.0
    assert f["taux_retard_30j_passe"] == 0.0


def test_historique_paye_en_retard():
    p = fac(1, date(2026, 1, 1), date(2026, 1, 31), paiement=date(2026, 3, 2))
    n = fac(2, date(2026, 4, 1), date(2026, 5, 1))

    f = calculer_features(n, CLIENT, [p, n])

    assert f["nb_factures_passees"] == 1
    assert f["nb_factures_echues"] == 1
    assert f["retard_moyen_passe"] == 30.0
    assert f["taux_retard_passe"] == 1.0
    assert f["encours_actuel"] == 0.0
    assert f["nb_factures_ouvertes"] == 0
    assert f["retard_max_passe"] == 30.0
    assert f["retard_derniere_echue"] == 30.0
    assert f["taux_retard_30j_passe"] == 0.0


def test_pas_de_fuite_du_paiement_futur():
    # Payée le 2 mars, mais la nouvelle facture est émise le 15 février :
    # ce jour-là, on sait seulement qu'elle est impayée depuis 15 jours.
    p = fac(1, date(2026, 1, 1), date(2026, 1, 31), paiement=date(2026, 3, 2))
    n = fac(2, date(2026, 2, 15), date(2026, 3, 17))

    f = calculer_features(n, CLIENT, [p, n])

    assert f["retard_moyen_passe"] == 15.0
    assert f["encours_actuel"] == 1000.0


def test_pas_de_fuite_des_factures_futures_ni_du_meme_jour():
    p = fac(1, date(2026, 1, 1), date(2026, 1, 31))
    n = fac(2, date(2026, 2, 15), date(2026, 3, 17))
    meme_jour = fac(3, date(2026, 2, 15), date(2026, 3, 17))
    future = fac(4, date(2026, 6, 1), date(2026, 7, 1))

    f = calculer_features(n, CLIENT, [p, n, meme_jour, future])

    assert f["nb_factures_passees"] == 1


def test_facture_non_echue_compte_dans_l_encours_pas_dans_les_retards():
    p = fac(1, date(2026, 3, 1), date(2026, 3, 31))
    n = fac(2, date(2026, 3, 15), date(2026, 4, 14))

    f = calculer_features(n, CLIENT, [p, n])

    assert f["nb_factures_passees"] == 1
    assert f["nb_factures_echues"] == 0
    assert f["retard_moyen_passe"] == 0.0
    assert f["taux_retard_passe"] == 0.0
    assert f["encours_actuel"] == 1000.0


def test_paiement_le_jour_meme_n_est_pas_connu():
    p = fac(1, date(2026, 2, 1), date(2026, 3, 10), paiement=date(2026, 3, 15))
    n = fac(2, date(2026, 3, 15), date(2026, 4, 14))

    f = calculer_features(n, CLIENT, [p, n])

    assert f["retard_moyen_passe"] == 5.0
    assert f["encours_actuel"] == 1000.0


def test_ratio_montant_moyen_et_encours():
    p1 = fac(1, date(2026, 1, 1), date(2026, 1, 31), paiement=date(2026, 2, 10), montant=1000.0)
    p2 = fac(2, date(2026, 1, 10), date(2026, 2, 9), montant=3000.0)
    n = fac(3, date(2026, 3, 1), date(2026, 3, 31), montant=500.0)

    f = calculer_features(n, CLIENT, [p1, p2, n])

    assert f["ratio_montant_moyen"] == pytest.approx(0.25)
    assert f["encours_actuel"] == 3000.0


def test_age_inconnu():
    client = replace(CLIENT, date_creation=None)
    n = fac(1, date(2026, 1, 1), date(2026, 1, 31))

    assert calculer_features(n, client, [n])["age_entreprise_ans"] is None


ECHEANCE = date(2026, 3, 31)


@pytest.mark.parametrize(
    "paiement, aujourdhui, attendu",
    [
        (date(2026, 5, 1), date(2026, 6, 1), True),
        (date(2026, 4, 30), date(2026, 6, 1), False),
        (date(2026, 3, 25), date(2026, 6, 1), False),
        (None, date(2026, 5, 1), True),
        (None, date(2026, 4, 30), None),
        (None, date(2026, 3, 20), None),
        (date(2026, 5, 10), date(2026, 4, 20), None),
                (date(2026, 3, 25), date(2026, 4, 10), None),
    ],
)
def test_etiquette(paiement, aujourdhui, attendu):
    f = fac(1, date(2026, 3, 1), ECHEANCE, paiement=paiement)

    assert etiquette(f, aujourdhui) is attendu


def tronquer(factures, t):
    """L'historique tel qu'on pouvait le connaître le jour t."""
    return [
        replace(
            f,
            date_paiement=None
            if f.date_paiement is not None and f.date_paiement >= t
            else f.date_paiement,
        )
        for f in factures
        if f.date_emission < t
    ]


def test_features_identiques_avec_un_historique_tronque():
    rng = np.random.default_rng(gd.SEED)
    clients = gd.generer_clients(rng)[:20]
    factures = gd.generer_factures(rng, clients)

    par_siren: dict[str, list[FactureSimple]] = {}
    for i, f in enumerate(factures):
        par_siren.setdefault(f["siren_client"], []).append(
            FactureSimple(
                id=i,
                montant=float(f["montant_ttc"]),
                date_emission=f["date_emission"],
                date_echeance=f["date_echeance"],
                date_paiement=f["date_paiement"],
            )
        )

    verifiees = 0
    for c in clients:
        client = ClientSimple(
            secteur=c["secteur"],
            tranche_effectif=c["tranche_effectif"],
            date_creation=c["date_creation"],
            delai_paiement_jours=c["delai_paiement_jours"],
        )
        historique = par_siren.get(c["siren"], [])
        for f in historique:
            complet = calculer_features(f, client, historique)
            tronque = calculer_features(f, client, tronquer(historique, f.date_emission))
            assert complet == tronque
            verifiees += 1

    assert verifiees > 100


def test_variables_de_comportement_recent():
    p1 = fac(1, date(2026, 1, 1), date(2026, 1, 31), paiement=date(2026, 3, 15))
    p2 = fac(2, date(2026, 1, 29), date(2026, 2, 28), paiement=date(2026, 3, 5))
    p3 = fac(3, date(2026, 3, 20), date(2026, 4, 19))
    n = fac(4, date(2026, 4, 1), date(2026, 5, 1))

    f = calculer_features(n, CLIENT, [p1, p2, p3, n])

    assert f["nb_factures_passees"] == 3
    assert f["nb_factures_echues"] == 2
    assert f["nb_factures_ouvertes"] == 1
    assert f["retard_max_passe"] == 43.0
    assert f["retard_derniere_echue"] == 5.0
    assert f["taux_retard_30j_passe"] == 0.5