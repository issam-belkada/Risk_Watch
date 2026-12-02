from dataclasses import dataclass
from pathlib import Path

import joblib
from sklearn.pipeline import Pipeline

DOSSIER = Path("models")
SEUIL_MOYEN = 0.10
SEUIL_ELEVE = 0.20


@dataclass
class ModeleCharge:
    pipeline: Pipeline
    metriques: dict


def niveau_de_risque(probabilite: float) -> str:
    if probabilite >= SEUIL_ELEVE:
        return "eleve"
    if probabilite >= SEUIL_MOYEN:
        return "moyen"
    return "faible"


def sauvegarder(pipeline: Pipeline, metriques: dict, dossier: Path = DOSSIER) -> None:
    dossier.mkdir(exist_ok=True)
    joblib.dump({"pipeline": pipeline, "metriques": metriques}, dossier / "modele.joblib")


def charger(dossier: Path = DOSSIER) -> ModeleCharge | None:
    chemin = dossier / "modele.joblib"
    if not chemin.exists():
        return None
    contenu = joblib.load(chemin)
    return ModeleCharge(pipeline=contenu["pipeline"], metriques=contenu["metriques"])