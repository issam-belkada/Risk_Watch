import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../lib/axios";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

export default function ScoreDetails() {
  const { factureId } = useParams();
  const [score, setScore] = useState<any>(null);
  const [error, setError] = useState("");
  useEffect(() => { api.get(`/factures/${factureId}/score`).then((r) => setScore(r.data)).catch(() => setError("Impossible de calculer le score.")); }, [factureId]);
  if (error) return <Card><p className="text-sm text-red-600">{error}</p></Card>;
  if (!score) return <p className="text-sm text-muted-foreground">Calcul du score...</p>;
  const probability = Math.round(score.probabilite * 100);
  const color = score.niveau === "risque_eleve" ? "text-red-600" : score.niveau === "risque_moyen" ? "text-amber-600" : "text-green-600";
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between"><div><h2 className="text-2xl font-semibold">Score de la facture</h2><p className="mt-1 text-sm text-muted-foreground">Probabilité de retard de paiement.</p></div><Link to={`/invoices/${factureId}`}><Button variant="outline">Retour</Button></Link></div>
      <div className="grid gap-4 md:grid-cols-3"><Card><p className="text-sm text-muted-foreground">Probabilité</p><p className={`mt-2 text-3xl font-semibold ${color}`}>{probability} %</p></Card><Card><p className="text-sm text-muted-foreground">Niveau de risque</p><p className="mt-2 text-xl font-semibold capitalize">{score.niveau.replaceAll("_", " ")}</p></Card><Card><p className="text-sm text-muted-foreground">Montant à risque</p><p className="mt-2 text-xl font-semibold">{Number(score.montant_a_risque).toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}</p></Card></div>
      <Card><div className="h-3 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-foreground transition-all" style={{ width: `${probability}%` }} /></div><p className="mt-3 text-xs text-muted-foreground">Modèle entraîné le {score.modele_entraine_le ? new Date(score.modele_entraine_le).toLocaleString("fr-FR") : "—"}</p></Card>
    </div>
  );
}
