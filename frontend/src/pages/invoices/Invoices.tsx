import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/axios";
import Card from "../../components/ui/Card";

interface Invoice { id: number; client_id: number; numero: string; montant_ttc: string; date_emission: string; date_echeance: string; date_paiement: string | null; statut: string; jours_de_retard: number }
const money = (v: string) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(Number(v));
const statusStyle: Record<string, string> = { payee: "bg-green-100 text-green-700", en_retard: "bg-red-100 text-red-700", a_echoir: "bg-amber-100 text-amber-700" };

export default function Invoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { api.get<Invoice[]>("/factures", { params: status ? { statut: status } : {} }).then((r) => setInvoices(r.data)).catch(() => setError("Impossible de charger les factures.")); }, [status]);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-2xl font-semibold">Factures</h2><p className="mt-1 text-sm text-muted-foreground">Suivez les échéances et les paiements.</p></div><select className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Tous les statuts</option><option value="a_echoir">À échoir</option><option value="en_retard">En retard</option><option value="payee">Payée</option></select></div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Card padding={false}><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="p-4">Numéro</th><th className="p-4">Montant</th><th className="p-4">Échéance</th><th className="p-4">Statut</th><th className="p-4">Retard</th></tr></thead><tbody>{invoices.map((invoice) => <tr key={invoice.id} className="border-b border-border last:border-0 hover:bg-muted/50"><td className="p-4 font-medium"><Link className="hover:underline" to={`/invoices/${invoice.id}`}>{invoice.numero}</Link></td><td className="p-4">{money(invoice.montant_ttc)}</td><td className="p-4">{new Date(invoice.date_echeance).toLocaleDateString("fr-FR")}</td><td className="p-4"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle[invoice.statut] || "bg-muted text-foreground"}`}>{invoice.statut.replaceAll("_", " ")}</span></td><td className="p-4">{invoice.jours_de_retard > 0 ? `${invoice.jours_de_retard} j` : "—"}</td></tr>)}{!invoices.length && <tr><td className="p-6 text-center text-muted-foreground" colSpan={5}>Aucune facture trouvée.</td></tr>}</tbody></table></div></Card>
    </div>
  );
}
