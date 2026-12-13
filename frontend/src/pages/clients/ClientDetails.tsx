import { useEffect, useState } from "react";
import { ArrowLeft, Building2, Clock3, FileText, UsersRound } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import api from "../../lib/axios";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import PageHeader from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";

export default function ClientDetails() {
  const { clientId } = useParams();
  const [client, setClient] = useState<any>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api.get(`/clients/${clientId}`),
      api.get("/factures", { params: { client_id: clientId } }),
    ]).then(([clientResponse, invoiceResponse]) => {
      setClient(clientResponse.data);
      setInvoices(invoiceResponse.data);
    }).catch(() => setError("Client introuvable."));
  }, [clientId]);

  if (error) return <Card><p className="text-sm text-rose-400">{error}</p></Card>;
  if (!client) return <div className="flex min-h-72 items-center justify-center text-sm text-muted-foreground">Chargement du client...</div>;

  const invoiceAmount = invoices.reduce((sum, invoice) => sum + (Number(String(invoice.montant_ttc).replace(/,/g, ".")) || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer intelligence"
        title={client.raison_sociale}
        description={`SIREN ${client.siren || "non renseigné"}`}
        actions={<Link to="/clients"><Button variant="outline" className="border-cyan-400/30 text-cyan-400"><ArrowLeft size={14} />Retour</Button></Link>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Secteur" value={client.secteur.replaceAll("_", " ")} icon={Building2} color="#00E5FF" />
        <StatCard title="Effectif" value={client.tranche_effectif} icon={UsersRound} color="#A855F7" />
        <StatCard title="Délai prévu" value={`${client.delai_paiement_jours} jours`} icon={Clock3} color="#FF9F43" />
        <StatCard title="Factures" value={invoices.length.toLocaleString("fr-FR")} description={`${new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(invoiceAmount)} TTC`} icon={FileText} color="#A3FF12" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_2fr]">
        <Card className="border-border/70">
          <div className="mb-5 flex items-center gap-2.5"><Building2 size={15} className="text-cyan-400" /><div><h3 className="text-sm font-semibold">Profil de l'entreprise</h3><p className="mt-0.5 text-[11px] text-muted-foreground">Informations enregistrées</p></div></div>
          <div className="space-y-4">
            <div className="rounded-lg border border-border/70 bg-muted/20 p-3"><p className="text-[10px] text-muted-foreground">Date de création</p><p className="mt-1 text-sm font-semibold">{client.date_creation || "—"}</p></div>
            <div className="rounded-lg border border-border/70 bg-muted/20 p-3"><p className="text-[10px] text-muted-foreground">SIREN</p><p className="mt-1 text-sm font-semibold">{client.siren || "Non renseigné"}</p></div>
          </div>
        </Card>

        <Card padding={false} className="overflow-hidden border-border/70">
          <div className="border-b border-border px-5 py-4"><h3 className="text-sm font-semibold">Factures du client</h3><p className="mt-1 text-[11px] text-muted-foreground">Historique des pièces associées</p></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead><tr className="border-b border-border bg-muted/20 text-[10px] uppercase tracking-wider text-muted-foreground"><th className="px-5 py-3.5 font-medium">Numéro</th><th className="px-5 py-3.5 font-medium">Montant</th><th className="px-5 py-3.5 font-medium">Échéance</th><th className="px-5 py-3.5 font-medium">Statut</th></tr></thead><tbody>{invoices.map((invoice) => <tr key={invoice.id} className="border-b border-border/60 last:border-0 transition hover:bg-cyan-400/[0.025]"><td className="px-5 py-4"><Link className="font-semibold hover:text-cyan-400" to={`/invoices/${invoice.id}`}>{invoice.numero}</Link></td><td className="px-5 py-4 text-xs">{new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Number(invoice.montant_ttc))}</td><td className="px-5 py-4 text-xs text-muted-foreground">{invoice.date_echeance}</td><td className="px-5 py-4"><span className="rounded-full border border-cyan-400/20 bg-cyan-400/5 px-2.5 py-1 text-[11px] text-cyan-400">{invoice.statut.replaceAll("_", " ")}</span></td></tr>)}</tbody></table></div>
        </Card>
      </div>
    </div>
  );
}
