import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../lib/axios";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";

export default function Payment() {
  const { factureId } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<any>(null);
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => { api.get(`/factures/${factureId}`).then((r) => setInvoice(r.data)).catch(() => setError("Facture introuvable.")); }, [factureId]);

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setSubmitting(true); setError("");
    try { await api.post(`/factures/${factureId}/paiement`, { date_paiement: date }); navigate(`/invoices/${factureId}`, { replace: true }); }
    catch (err: any) { setError(err?.response?.data?.detail || "Impossible d'enregistrer le paiement."); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="space-y-6"><div><h2 className="text-2xl font-semibold">Enregistrer un paiement</h2><p className="mt-1 text-sm text-muted-foreground">Marquez cette facture comme payée.</p></div><Card className="max-w-xl">{invoice && <p className="mb-5 text-sm">Facture <strong>{invoice.numero}</strong> — {invoice.montant_ttc} €</p>}<form onSubmit={submit} className="space-y-5"><Input label="Date du paiement" type="date" value={date} onChange={(e) => setDate(e.target.value)} required /><p className="text-xs text-muted-foreground">La date ne peut pas être antérieure à la date d'émission ni future.</p>{error && <p className="text-sm text-red-600">{error}</p>}<div className="flex gap-2"><Button type="submit" disabled={submitting}>{submitting ? "Enregistrement..." : "Confirmer le paiement"}</Button><Button type="button" variant="outline" onClick={() => navigate(-1)}>Annuler</Button></div></form></Card></div>
  );
}
