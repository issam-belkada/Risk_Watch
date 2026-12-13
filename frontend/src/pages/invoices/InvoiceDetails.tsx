import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../lib/axios";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { useAuth } from "../../hooks/useAuth";

export default function InvoiceDetails() {
  const { factureId } = useParams();
  const { user } = useAuth();
  const [invoice, setInvoice] = useState<any>(null);
  const [error, setError] = useState("");
  useEffect(() => { api.get(`/factures/${factureId}`).then((r) => setInvoice(r.data)).catch(() => setError("Facture introuvable.")); }, [factureId]);
  if (error) return <Card><p className="text-sm text-red-600">{error}</p></Card>;
  if (!invoice) return <p className="text-sm text-muted-foreground">Chargement...</p>;
  const canEdit = user?.role === "analyste" || user?.role === "admin";
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-2xl font-semibold">Facture {invoice.numero}</h2><p className="mt-1 text-sm text-muted-foreground">Identifiant #{invoice.id}</p></div><div className="flex gap-2"><Link to={`/invoices/${factureId}/score`}><Button variant="outline">Voir le score</Button></Link>{canEdit && !invoice.date_paiement && <Link to={`/invoices/${factureId}/payment`}><Button>Enregistrer un paiement</Button></Link>}</div></div>
      <Card><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"><div><p className="text-xs text-muted-foreground">Montant TTC</p><p className="mt-1 text-xl font-semibold">{invoice.montant_ttc} €</p></div><div><p className="text-xs text-muted-foreground">Date d'émission</p><p className="mt-1 font-medium">{new Date(invoice.date_emission).toLocaleDateString("fr-FR")}</p></div><div><p className="text-xs text-muted-foreground">Date d'échéance</p><p className="mt-1 font-medium">{new Date(invoice.date_echeance).toLocaleDateString("fr-FR")}</p></div><div><p className="text-xs text-muted-foreground">Statut</p><p className="mt-1 font-medium capitalize">{invoice.statut.replaceAll("_", " ")}</p></div></div></Card>
    </div>
  );
}
