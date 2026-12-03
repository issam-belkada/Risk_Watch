from collections import defaultdict
from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from typing import Callable

from app.ml.modele import niveau_de_risque
from app.services.features import (
    SEUIL_RETARD_JOURS,
    ClientSimple,
    FactureSimple,
    calculer_features,
)


@dataclass(frozen=True)
class ClientAvecNom:
    id: int
    nom: str
    simple: ClientSimple


def euros(x: Decimal) -> Decimal:
    return x.quantize(Decimal("0.01"))


def calculer_tableau_de_bord(
    clients: list[ClientAvecNom],
    factures_par_client: dict[int, list[FactureSimple]],
    predire: Callable[[list[dict]], list[float]],
    aujourdhui: date,
    top: int = 10,
) -> dict:
    # 1. Les factures ouvertes, c'est-à-dire non payées.
    ouvertes = []
    for c in clients:
        historique = factures_par_client.get(c.id, [])
        for f in historique:
            if f.date_paiement is None:
                retard = (aujourdhui - f.date_echeance).days
                ouvertes.append(
                    {
                        "client": c,
                        "facture": f,
                        "historique": historique,
                        "montant": Decimal(str(f.montant)),
                        "retard": retard,
                        "confirmee": retard > SEUIL_RETARD_JOURS,
                    }
                )

    # 2. Le modèle ne note que les factures dont l'issue est encore incertaine.
    incertaines = [o for o in ouvertes if not o["confirmee"]]
    if incertaines:
        lignes = [
            calculer_features(o["facture"], o["client"].simple, o["historique"])
            for o in incertaines
        ]
        for o, p in zip(incertaines, predire(lignes)):
            o["probabilite"] = round(float(p), 4)

    # 3. Le montant à risque de chaque facture.
    for o in ouvertes:
        if o["confirmee"]:
            o["risque"] = o["montant"]
        else:
            o["risque"] = o["montant"] * Decimal(str(o["probabilite"]))

    # 4. Les totaux.
    zero = Decimal(0)
    encours = sum((o["montant"] for o in ouvertes), zero)
    echu = sum((o["montant"] for o in ouvertes if o["retard"] > 0), zero)
    confirme = sum((o["montant"] for o in ouvertes if o["confirmee"]), zero)
    prevu = sum((o["risque"] for o in incertaines), zero)

    par_niveau = {n: {"nb_factures": 0, "montant": zero} for n in ("faible", "moyen", "eleve")}
    for o in incertaines:
        niveau = par_niveau[niveau_de_risque(o["probabilite"])]
        niveau["nb_factures"] += 1
        niveau["montant"] += o["montant"]

    # 5. Le classement des clients.
    par_client = defaultdict(
        lambda: {"nb": 0, "encours": zero, "confirme": zero, "prevu": zero}
    )
    for o in ouvertes:
        ligne = par_client[o["client"].id]
        ligne["nom"] = o["client"].nom
        ligne["nb"] += 1
        ligne["encours"] += o["montant"]
        if o["confirmee"]:
            ligne["confirme"] += o["montant"]
        else:
            ligne["prevu"] += o["risque"]

    classement = sorted(
        par_client.items(),
        key=lambda kv: kv[1]["confirme"] + kv[1]["prevu"],
        reverse=True,
    )[:top]

    return {
        "date_du_jour": aujourdhui,
        "nb_factures_ouvertes": len(ouvertes),
        "encours_total": euros(encours),
        "montant_echu": euros(echu),
        "montant_retard_confirme_30j": euros(confirme),
        "montant_a_risque_prevu": euros(prevu),
        "repartition_par_niveau": {
            n: {"nb_factures": v["nb_factures"], "montant": euros(v["montant"])}
            for n, v in par_niveau.items()
        },
        "clients_a_risque": [
            {
                "client_id": client_id,
                "raison_sociale": v["nom"],
                "nb_factures_ouvertes": v["nb"],
                "encours": euros(v["encours"]),
                "montant_retard_confirme": euros(v["confirme"]),
                "montant_a_risque_prevu": euros(v["prevu"]),
                "montant_a_risque_total": euros(v["confirme"] + v["prevu"]),
            }
            for client_id, v in classement
        ],
    }