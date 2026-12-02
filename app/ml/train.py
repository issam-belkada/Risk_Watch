from datetime import date

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, brier_score_loss, roc_auc_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.ensemble import HistGradientBoostingClassifier

from app.ml.dataset import CIBLE
from app.services.features import (
    COLONNES_CATEGORIELLES,
    COLONNES_NUMERIQUES,
    SEUIL_RETARD_JOURS,
)

COLONNES = COLONNES_NUMERIQUES + COLONNES_CATEGORIELLES
COMPTEURS_BRUTS = [
    "nb_factures_passees",
    "nb_factures_echues",
    "nb_factures_ouvertes",
    "encours_actuel",
]
COLONNES_RETENUES = [c for c in COLONNES_NUMERIQUES if c not in COMPTEURS_BRUTS]
OPTIONS_MODELE_RETENU = {"colonnes_numeriques": COLONNES_RETENUES, "C": 0.05}


def construire_pipeline(
    modele: str = "logistique",
    colonnes_numeriques: list[str] | None = None,
    C: float = 1.0,
) -> Pipeline:
    numeriques = colonnes_numeriques or COLONNES_NUMERIQUES

    if modele == "logistique":
        traitement_num = Pipeline(
            [
                ("imputation", SimpleImputer(strategy="median", keep_empty_features=True)),
                ("echelle", StandardScaler()),
            ]
        )
        traitement_cat = OneHotEncoder(handle_unknown="ignore")
        estimateur = LogisticRegression(C=C, max_iter=1000)
    elif modele == "gradient_boosting":
        traitement_num = "passthrough"
        traitement_cat = OneHotEncoder(handle_unknown="ignore", sparse_output=False)
        estimateur = HistGradientBoostingClassifier(
            max_depth=3,
            learning_rate=0.05,
            max_iter=200,
            min_samples_leaf=40,
            l2_regularization=1.0,
            random_state=0,
        )
    else:
        raise ValueError(f"Modèle inconnu : {modele}")

    pretraitement = ColumnTransformer(
        [
            ("num", traitement_num, numeriques),
            ("cat", traitement_cat, COLONNES_CATEGORIELLES),
        ]
    )
    return Pipeline([("prepro", pretraitement), ("modele", estimateur)])


def issue_connue_a(df: pd.DataFrame, date_reference: date) -> pd.Series:
    """Vrai pour les factures dont l'issue était certaine à cette date."""
    echeance = pd.to_datetime(df["date_echeance"])
    return echeance + pd.Timedelta(days=SEUIL_RETARD_JOURS) < pd.Timestamp(date_reference)


def decouper(df: pd.DataFrame, date_coupure: date) -> tuple[pd.DataFrame, pd.DataFrame]:
    emission = pd.to_datetime(df["date_emission"])
    coupure = pd.Timestamp(date_coupure)

    entrainement = df[(emission < coupure) & issue_connue_a(df, date_coupure)]
    test = df[emission >= coupure]
    return entrainement, test


def plis_temporels(df: pd.DataFrame, bornes: list[date]):
    """Validation glissante : pour chaque fenêtre [debut, fin), on entraîne sur tout
    ce qui précède `debut` (en ne gardant que les issues alors connues)."""
    emission = pd.to_datetime(df["date_emission"])
    for debut, fin in zip(bornes[:-1], bornes[1:]):
        entrainement = df[(emission < pd.Timestamp(debut)) & issue_connue_a(df, debut)]
        validation = df[(emission >= pd.Timestamp(debut)) & (emission < pd.Timestamp(fin))]
        yield entrainement, validation


def evaluer(y_vrai, score) -> dict:
    y = np.asarray(y_vrai)
    score = np.asarray(score, dtype=float)
    taux = float(y.mean())

    n_top = max(1, int(round(0.2 * len(y))))
    top = np.argsort(-score, kind="stable")[:n_top]

    return {
        "roc_auc": float(roc_auc_score(y, score)),
        "pr_auc": float(average_precision_score(y, score)),
        "pr_auc_reference": taux,
        "brier": float(brier_score_loss(y, score)),
        "brier_reference": taux * (1 - taux),
        "rappel_top_20pct": float(y[top].sum() / y.sum()),
        "lift_top_20pct": float(y[top].mean() / taux),
        "n_test": int(len(y)),
        "taux_positifs_test": taux,
    }


def entrainer(df: pd.DataFrame, date_coupure: date, **options) -> tuple[Pipeline, dict]:
    entrainement, test = decouper(df, date_coupure)

    pipeline = construire_pipeline(**options)
    pipeline.fit(entrainement[COLONNES], entrainement[CIBLE])

    probabilites = pipeline.predict_proba(test[COLONNES])[:, 1]
    metriques = evaluer(test[CIBLE], probabilites)
    metriques.update(
        {
            "n_train": int(len(entrainement)),
            "taux_positifs_train": float(entrainement[CIBLE].mean()),
            "date_coupure": date_coupure.isoformat(),
        }
    )
    return pipeline, metriques


def coefficients(pipeline: Pipeline) -> pd.Series:
    noms = pipeline.named_steps["prepro"].get_feature_names_out()
    valeurs = pipeline.named_steps["modele"].coef_[0]
    serie = pd.Series(valeurs, index=noms)
    return serie.reindex(serie.abs().sort_values(ascending=False).index)


def difference_auc_bootstrap(
    y_vrai, score_a, score_b, n_tirages: int = 1000, graine: int = 0
) -> tuple[float, float]:
    """Intervalle à 95 % de AUC(a) - AUC(b), par rééchantillonnage des factures."""
    rng = np.random.default_rng(graine)
    y = np.asarray(y_vrai)
    a = np.asarray(score_a, dtype=float)
    b = np.asarray(score_b, dtype=float)

    ecarts = []
    for _ in range(n_tirages):
        idx = rng.integers(0, len(y), len(y))
        if y[idx].min() == y[idx].max():
            continue
        ecarts.append(roc_auc_score(y[idx], a[idx]) - roc_auc_score(y[idx], b[idx]))

    bas, haut = np.percentile(ecarts, [2.5, 97.5])
    return float(bas), float(haut)


def table_calibration(y_vrai, probabilites, n_classes: int = 5) -> pd.DataFrame:
    df = pd.DataFrame(
        {"y": np.asarray(y_vrai), "p": np.asarray(probabilites, dtype=float)}
    )
    df["classe"] = pd.qcut(df["p"], n_classes, duplicates="drop")
    return df.groupby("classe", observed=True).agg(
        proba_moyenne=("p", "mean"), taux_observe=("y", "mean"), n=("y", "count")
    )


def intervalle_auc_bootstrap(
    y_vrai, score, n_tirages: int = 1000, graine: int = 0
) -> tuple[float, float]:
    """Intervalle à 95 % de l'AUC, par rééchantillonnage des factures du test."""
    rng = np.random.default_rng(graine)
    y = np.asarray(y_vrai)
    s = np.asarray(score, dtype=float)

    aucs = []
    for _ in range(n_tirages):
        idx = rng.integers(0, len(y), len(y))
        if y[idx].min() == y[idx].max():
            continue
        aucs.append(roc_auc_score(y[idx], s[idx]))

    bas, haut = np.percentile(aucs, [2.5, 97.5])
    return float(bas), float(haut)