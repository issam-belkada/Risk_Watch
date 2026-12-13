import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../lib/axios";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

export default function ClientDetails() {
  const { clientId } = useParams();
  const [client, setClient] = useState<any>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [error, setError] = useState("");
  useEffect(() => { Promise.all([api.get(`/clients/${clientId}`), api.get("/factures", { params: { client_id: clientId } })]).then(([c, f]) => { setClient(c.data); setInvoices(f.data); }).catch(() => setError("Client introuvable.")); }, [clientId]);
  if (error) return <Card><p className="text-sm text-red-600">{error}</p></Card>;
  if (!client) return <p className="text-sm text-muted-foreground">Chargement...</p>;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-2xl font-semibold">{client.raison_sociale}</h2><p className="mt-1 text-sm text-muted-foreground">SIREN {client.siren || "non renseigné"}</p></div><Link to="/clients"><Button variant="outline">Retour</Button></Link></div>
      <Card><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"><div><p className="text-xs text-muted-foreground">Secteur</p><p className="mt-1 font-medium capitalize">{client.secteur.replaceAll("_", " ")}</p></div><div><p className="text-xs text-muted-foreground">Effectif</p><p className="mt-1 font-medium">{client.tranche_effectif}</p></div><div><p className="text-xs text-muted-foreground">Date de création</p><p className="mt-1 font-medium">{client.date_creation || "—"}</p></div><div><p className="text-xs text-muted-foreground">Délai prévu</p><p className="mt-1 font-medium">{client.delai_paiement_jours} jours</p></div></div></Card>
      <Card padding={false}><h3 className="p-4 font-semibold">Factures du client</h3><div className="overflow-x-auto border-t border-border"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="p-4">Numéro</th><th className="p-4">Montant</th><th className="p-4">Échéance</th><th className="p-4">Statut</th></tr></thead><tbody>{invoices.map((f) => <tr key={f.id} className="border-b border-border last:border-0"><td className="p-4"><Link className="font-medium hover:underline" to={`/invoices/${f.id}`}>{f.numero}</Link></td><td className="p-4">{f.montant_ttc} €</td><td className="p-4">{f.date_echeance}</td><td className="p-4">{f.statut}</td></tr>)}</tbody></table></div></Card>
    </div>
  );
}
