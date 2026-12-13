import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, CircleDollarSign, Clock3, FileText, Gauge } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import api from "../../lib/axios";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import PageHeader from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";
import { useAuth } from "../../hooks/useAuth";

export default function InvoiceDetails() {
  const { factureId } = useParams();
  const { user } = useAuth();
  const [invoice, setInvoice] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get(`/factures/${factureId}`)
      .then((response) => setInvoice(response.data))
      .catch(() => setError("Facture introuvable."));
  }, [factureId]);

  if (error) return <Card><p className="text-sm text-rose-400">{error}</p></Card>;
  if (!invoice) return <div className="flex min-h-72 items-center justify-center text-sm text-muted-foreground">Chargement de la facture...</div>;

  const canEdit = user?.role === "analyste" || user?.role === "admin";
  const statusLabel = invoice.statut.replaceAll("_", " ");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Invoice intelligence"
        title={`Facture ${invoice.numero}`}
        description={`Identifiant #${invoice.id}`}
        actions={
          <>
            <Link to={`/invoices/${factureId}/score`}><Button variant="outline" className="border-violet-400/30 text-violet-400"><Gauge size={14} />Voir le score</Button></Link>
            {canEdit && !invoice.date_paiement && <Link to={`/invoices/${factureId}/payment`}><Button className="bg-cyan-400 text-slate-950 hover:opacity-90">Enregistrer un paiement</Button></Link>}
            <Link to="/invoices"><Button variant="outline" className="border-border text-muted-foreground"><ArrowLeft size={14} />Retour</Button></Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Montant TTC" value={`${Number(invoice.montant_ttc).toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 })}`} icon={CircleDollarSign} color="#A855F7" />
        <StatCard title="Émission" value={new Date(invoice.date_emission).toLocaleDateString("fr-FR")} icon={CalendarDays} color="#00E5FF" />
        <StatCard title="Échéance" value={new Date(invoice.date_echeance).toLocaleDateString("fr-FR")} icon={Clock3} color="#FF9F43" />
        <StatCard title="Statut" value={statusLabel} icon={FileText} color={invoice.statut === "payee" ? "#A3FF12" : invoice.statut === "en_retard" ? "#FF4560" : "#FF9F43"} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Card className="border-border/70">
          <div className="mb-5 flex items-center gap-2.5"><FileText size={15} className="text-cyan-400" /><div><h3 className="text-sm font-semibold">Informations de facture</h3><p className="mt-0.5 text-[11px] text-muted-foreground">Dates, montant et situation actuelle</p></div></div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["Numéro", invoice.numero],
              ["Client", invoice.client_id ? `Client #${invoice.client_id}` : "—"],
              ["Date d'émission", new Date(invoice.date_emission).toLocaleDateString("fr-FR")],
              ["Date d'échéance", new Date(invoice.date_echeance).toLocaleDateString("fr-FR")],
              ["Date de paiement", invoice.date_paiement ? new Date(invoice.date_paiement).toLocaleDateString("fr-FR") : "Non payée"],
              ["Retard", `${invoice.jours_de_retard || 0} jour(s)`],
            ].map(([label, value]) => <div key={label} className="rounded-lg border border-border/70 bg-muted/20 p-3"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 text-sm font-semibold">{value}</p></div>)}
          </div>
        </Card>

        <Card className="border-border/70">
          <div className="mb-5 flex items-center gap-2.5"><Gauge size={15} className="text-violet-400" /><div><h3 className="text-sm font-semibold">Analyse prédictive</h3><p className="mt-0.5 text-[11px] text-muted-foreground">Accédez au niveau de risque calculé</p></div></div>
          <Link to={`/invoices/${factureId}/score`} className="group flex min-h-40 flex-col items-center justify-center rounded-xl border border-violet-500/20 bg-violet-500/5 text-center transition hover:border-violet-400/50 hover:bg-violet-500/10">
            <Gauge size={28} className="text-violet-400 transition-transform group-hover:scale-110" />
            <p className="mt-3 text-sm font-semibold">Consulter le score</p>
            <p className="mt-1 text-[11px] text-muted-foreground">Probabilité et montant à risque</p>
          </Link>
        </Card>
      </div>
    </div>
  );
}
