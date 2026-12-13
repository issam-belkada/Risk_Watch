import { useEffect, useState } from "react";
import Card from "../components/ui/Card";
import api from "../lib/axios";

interface ModelMetrics {
  entraine_le: string; donnees_jusqu_au: string; n_entrainement: number; n_test: number;
  taux_retard_observe: number; roc_auc: number; roc_auc_min: number; roc_auc_max: number;
  rappel_top_20pct: number; lift_top_20pct: number; brier: number; brier_reference: number;
}
const pct = (v: number) => `${(v * 100).toFixed(1)} %`;

export default function Models() {
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api.get<ModelMetrics>("/ml/modele").then((r) => setMetrics(r.data)).catch(() => setError("Impossible de charger les données du modèle.")); }, []);
  if (error) return <Card><p className="text-sm text-red-600">{error}</p></Card>;
  if (!metrics) return <p className="text-sm text-muted-foreground">Chargement...</p>;
  const items = [
    ["ROC AUC", metrics.roc_auc.toFixed(3)], ["ROC AUC min", metrics.roc_auc_min.toFixed(3)], ["ROC AUC max", metrics.roc_auc_max.toFixed(3)],
    ["Rappel top 20 %", pct(metrics.rappel_top_20pct)], ["Lift top 20 %", metrics.lift_top_20pct.toFixed(2)], ["Brier", metrics.brier.toFixed(4)],
  ];
  return (
    <div className="space-y-6">
      <div><h2 className="text-2xl font-semibold">Fiabilité du modèle ML</h2><p className="mt-1 text-sm text-muted-foreground">Performances du modèle de prédiction des retards.</p></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{items.map(([label, value]) => <Card key={label}><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></Card>)}</div>
      <Card><h3 className="font-semibold">Informations d'entraînement</h3><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><div><p className="text-xs text-muted-foreground">Entraîné le</p><p className="mt-1 text-sm font-medium">{new Date(metrics.entraine_le).toLocaleString("fr-FR")}</p></div><div><p className="text-xs text-muted-foreground">Données jusqu'au</p><p className="mt-1 text-sm font-medium">{metrics.donnees_jusqu_au}</p></div><div><p className="text-xs text-muted-foreground">Lignes d'entraînement</p><p className="mt-1 text-sm font-medium">{metrics.n_entrainement}</p></div><div><p className="text-xs text-muted-foreground">Lignes de test</p><p className="mt-1 text-sm font-medium">{metrics.n_test}</p></div></div></Card>
    </div>
  );
}
