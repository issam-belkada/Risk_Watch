from datetime import date

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, brier_score_loss, roc_auc_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from app.ml.dataset import CIBLE
from app.services.features import (
    COLONNES_CATEGORIELLES,
    COLONNES_NUMERIQUES,
    SEUIL_RETARD_JOURS,
)

COLONNES = COLONNES_NUMERIQUES + COLONNES_CATEGORIELLES


def construire_pipeline() -> Pipeline:
    numerique = Pipeline(
        [
            ("imputation", SimpleImputer(strategy="median", keep_empty_features=True)),
            ("echelle", StandardScaler()),
        ]
    )
    pretraitement = ColumnTransformer(
        [
            ("num", numerique, COLONNES_NUMERIQUES),
            ("cat", OneHotEncoder(handle_unknown="ignore"), COLONNES_CATEGORIELLES),
        ]
    )
    return Pipeline(
        [
            ("prepro", pretraitement),
            ("modele", LogisticRegression(max_iter=1000)),
        ]
    )


def decouper(df: pd.DataFrame, date_coupure: date) -> tuple[pd.DataFrame, pd.DataFrame]:
    emission = pd.to_datetime(df["date_emission"])
    echeance = pd.to_datetime(df["date_echeance"])
    coupure = pd.Timestamp(date_coupure)

    # Une issue est connue à la coupure si l'échéance + 30 jours est déjà passée.
    issue_connue = echeance + pd.Timedelta(days=SEUIL_RETARD_JOURS) < coupure

    entrainement = df[(emission < coupure) & issue_connue]
    test = df[emission >= coupure]
    return entrainement, test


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


def entrainer(df: pd.DataFrame, date_coupure: date) -> tuple[Pipeline, dict]:
    entrainement, test = decouper(df, date_coupure)

    pipeline = construire_pipeline()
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