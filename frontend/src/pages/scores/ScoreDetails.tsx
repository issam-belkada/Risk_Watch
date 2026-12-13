import { useEffect, useState } from "react";
import { ArrowLeft, AlertTriangle, CircleDollarSign, Gauge, ShieldCheck } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import api from "../../lib/axios";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import PageHeader from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";

export default function ScoreDetails() {
  const { factureId } = useParams();
  const [score, setScore] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get(`/factures/${factureId}/score`)
      .then((response) => setScore(response.data))
      .catch(() => setError("Impossible de calculer le score."));
  }, [factureId]);

  if (error) return <Card><p className="text-sm text-rose-400">{error}</p></Card>;
  if (!score) return <div className="flex min-h-72 items-center justify-center text-sm text-muted-foreground">Calcul du score...</div>;

  const probability = Math.round(score.probabilite * 100);
  const elevated = score.niveau === "risque_eleve";
  const moderate = score.niveau === "risque_moyen";
  const color = elevated ? "#FF4560" : moderate ? "#FF9F43" : "#A3FF12";
  const levelLabel = score.niveau.replaceAll("_", " ");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analyse prédictive"
        title="Score de la facture"
        description="Probabilité de retard de paiement estimée par le modèle ML."
        actions={<Link to={`/invoices/${factureId}`}><Button variant="outline" className="border-cyan-400/30 text-cyan-400"><ArrowLeft size={14} />Retour à la facture</Button></Link>}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard title="Probabilité" value={`${probability} %`} description="Risque de retard" icon={Gauge} color={color} />
        <StatCard title="Niveau de risque" value={levelLabel} description="Classification prédictive" icon={elevated ? AlertTriangle : ShieldCheck} color={color} />
        <StatCard title="Montant à risque" value={Number(score.montant_a_risque).toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 })} description="Exposition estimée" icon={CircleDollarSign} color="#A855F7" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card className="border-border/70">
          <div className="mb-5 flex items-center gap-2.5"><Gauge size={15} className="text-cyan-400" /><div><h3 className="text-sm font-semibold">Indice de risque</h3><p className="mt-0.5 text-[11px] text-muted-foreground">Niveau calculé à partir du modèle</p></div></div>
          <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-border/70 bg-muted/10">
            <div className="relative flex h-44 w-44 items-center justify-center rounded-full" style={{ background: `conic-gradient(${color} ${probability * 3.6}deg, rgba(100,116,139,0.15) 0deg)` }}>
              <div className="absolute inset-[10px] flex flex-col items-center justify-center rounded-full bg-card">
                <span className="text-5xl font-bold tracking-tight" style={{ color, textShadow: `0 0 18px ${color}55` }}>{probability}%</span>
                <span className="mt-1 text-[10px] text-muted-foreground">probabilité</span>
              </div>
            </div>
          </div>
        </Card>

        <Card className="border-border/70">
          <div className="mb-5 flex items-center gap-2.5"><ShieldCheck size={15} className="text-lime-400" /><div><h3 className="text-sm font-semibold">Interprétation</h3><p className="mt-0.5 text-[11px] text-muted-foreground">Synthèse de l'évaluation</p></div></div>
          <div className="space-y-4">
            <div className="rounded-lg border p-4" style={{ borderColor: `${color}35`, backgroundColor: `${color}0D` }}>
              <p className="text-[10px] text-muted-foreground">Niveau actuel</p>
              <p className="mt-2 text-xl font-bold capitalize" style={{ color }}>{levelLabel}</p>
            </div>
            <div className="rounded-lg border border-border/70 bg-muted/20 p-4">
              <p className="text-[10px] text-muted-foreground">Modèle entraîné le</p>
              <p className="mt-2 text-sm font-semibold">{score.modele_entraine_le ? new Date(score.modele_entraine_le).toLocaleString("fr-FR") : "—"}</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
