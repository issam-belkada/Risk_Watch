import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, CalendarDays, CircleDollarSign, CreditCard } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../lib/axios";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import PageHeader from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";

export default function Payment() {
  const { factureId } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<any>(null);
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get(`/factures/${factureId}`).then((response) => setInvoice(response.data)).catch(() => setError("Facture introuvable."));
  }, [factureId]);

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setSubmitting(true); setError("");
    try { await api.post(`/factures/${factureId}/paiement`, { date_paiement: date }); navigate(`/invoices/${factureId}`, { replace: true }); }
    catch (err: any) { setError(err?.response?.data?.detail || "Impossible d'enregistrer le paiement."); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Payment management" title="Enregistrer un paiement" description="Marquez une facture comme payée avec sa date effective." actions={<button onClick={() => navigate(-1)} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-muted-foreground"><ArrowLeft size={13} />Retour</button>} />

      {invoice && <div className="grid gap-3 sm:grid-cols-2"><StatCard title="Facture" value={invoice.numero} description={`Identifiant #${invoice.id}`} icon={CreditCard} color="#00E5FF" /><StatCard title="Montant TTC" value={`${Number(invoice.montant_ttc).toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 })}`} description="Montant à solder" icon={CircleDollarSign} color="#A855F7" /></div>}

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card className="border-border/70">
          <div className="mb-5 flex items-center gap-2.5"><CalendarDays size={15} className="text-cyan-400" /><div><h3 className="text-sm font-semibold">Date du paiement</h3><p className="mt-0.5 text-[11px] text-muted-foreground">Renseignez la date effective du règlement</p></div></div>
          <form onSubmit={submit} className="space-y-5">
            <Input label="Date du paiement" type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
            <p className="rounded-lg border border-cyan-400/15 bg-cyan-400/5 p-3 text-xs text-muted-foreground">La date ne peut pas être antérieure à la date d'émission ni future.</p>
            {error && <p className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-xs text-rose-400">{error}</p>}
            <div className="flex flex-wrap gap-2"><Button type="submit" disabled={submitting} className="bg-cyan-400 text-slate-950 hover:opacity-90">{submitting ? "Enregistrement..." : "Confirmer le paiement"}</Button><Button type="button" variant="outline" onClick={() => navigate(-1)}>Annuler</Button></div>
          </form>
        </Card>

        <Card className="border-border/70">
          <div className="mb-5 flex items-center gap-2.5"><CreditCard size={15} className="text-lime-400" /><div><h3 className="text-sm font-semibold">Résumé du règlement</h3><p className="mt-0.5 text-[11px] text-muted-foreground">Contrôle avant confirmation</p></div></div>
          <div className="space-y-3"><div className="rounded-lg border border-border/70 bg-muted/20 p-4"><p className="text-[10px] text-muted-foreground">Facture</p><p className="mt-1 text-sm font-semibold">{invoice?.numero || "Chargement..."}</p></div><div className="rounded-lg border border-border/70 bg-muted/20 p-4"><p className="text-[10px] text-muted-foreground">Montant TTC</p><p className="mt-1 text-sm font-semibold">{invoice ? `${Number(invoice.montant_ttc).toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 })}` : "—"}</p></div></div>
        </Card>
      </div>
    </div>
  );
}
