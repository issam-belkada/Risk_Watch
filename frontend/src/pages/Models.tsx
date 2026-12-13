import { useEffect, useState } from "react";
import { Activity, Database, Gauge, RefreshCw, Target } from "lucide-react";
import Card from "../components/ui/Card";
import PageHeader from "../components/ui/PageHeader";
import StatCard from "../components/ui/StatCard";
import api from "../lib/axios";

interface ModelMetrics {
  entraine_le: string; donnees_jusqu_au: string; n_entrainement: number; n_test: number;
  taux_retard_observe: number; roc_auc: number; roc_auc_min: number; roc_auc_max: number;
  rappel_top_20pct: number; lift_top_20pct: number; brier: number; brier_reference: number;
}
const pct = (value: number) => `${(value * 100).toFixed(1)} %`;

export default function Models() {
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    api.get<ModelMetrics>("/ml/modele").then((response) => setMetrics(response.data)).catch(() => setError("Impossible de charger les données du modèle."));
  }, [refreshKey]);

  if (error) return <Card><p className="text-sm text-rose-400">{error}</p><button onClick={() => setRefreshKey((value) => value + 1)} className="mt-3 text-xs font-semibold text-cyan-400">Réessayer</button></Card>;
  if (!metrics) return <div className="flex min-h-72 items-center justify-center text-sm text-muted-foreground"><RefreshCw size={15} className="mr-2 animate-spin text-cyan-400" />Chargement...</div>;

  const items = [
    ["ROC AUC", metrics.roc_auc.toFixed(3), "Pouvoir discriminant", Gauge, "#A3FF12"],
    ["ROC AUC min", metrics.roc_auc_min.toFixed(3), "Borne minimale", Activity, "#00E5FF"],
    ["ROC AUC max", metrics.roc_auc_max.toFixed(3), "Borne maximale", Target, "#A855F7"],
    ["Rappel top 20 %", pct(metrics.rappel_top_20pct), "Détection des meilleurs risques", Activity, "#FF9F43"],
    ["Lift top 20 %", metrics.lift_top_20pct.toFixed(2), "Gain relatif", Gauge, "#FF3CAC"],
    ["Brier", metrics.brier.toFixed(4), "Qualité probabiliste", Target, "#FF4560"],
  ] as const;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Model intelligence" title="Fiabilité du modèle ML" description="Performances et caractéristiques du modèle de prédiction des retards." actions={<button onClick={() => setRefreshKey((value) => value + 1)} className="flex items-center gap-2 rounded-lg border border-cyan-400/30 px-3 py-2 text-xs font-semibold text-cyan-400"><RefreshCw size={13} />Actualiser</button>} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{items.map(([label, value, description, Icon, color]) => <StatCard key={label} title={label} value={value} description={description} icon={Icon} color={color} />)}</div>

      <Card className="border-border/70">
        <div className="mb-5 flex items-center gap-2.5"><Database size={15} className="text-cyan-400" /><div><h3 className="text-sm font-semibold">Informations d'entraînement</h3><p className="mt-0.5 text-[11px] text-muted-foreground">Périmètre et historique des données</p></div></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Entraîné le", new Date(metrics.entraine_le).toLocaleString("fr-FR")],
            ["Données jusqu'au", metrics.donnees_jusqu_au],
            ["Lignes d'entraînement", metrics.n_entrainement.toLocaleString("fr-FR")],
            ["Lignes de test", metrics.n_test.toLocaleString("fr-FR")],
          ].map(([label, value]) => <div key={label} className="rounded-lg border border-border/70 bg-muted/20 p-4"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-2 text-sm font-semibold">{value}</p></div>)}
        </div>
      </Card>
    </div>
  );
}
