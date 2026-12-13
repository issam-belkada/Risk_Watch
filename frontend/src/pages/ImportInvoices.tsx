import { useRef, useState, type FormEvent } from "react";
import { Upload } from "lucide-react";
import api from "../lib/axios";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

export default function ImportInvoices() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [report, setReport] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault(); if (!file) return;
    setLoading(true); setError(""); setReport(null);
    const form = new FormData(); form.append("fichier", file);
    try { const r = await api.post("/factures/import", form); setReport(r.data); }
    catch (err: any) { setError(err?.response?.data?.detail?.erreurs ? "Certaines lignes sont invalides." : err?.response?.data?.detail || "Échec de l'import."); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-6">
      <div><h2 className="text-2xl font-semibold">Import CSV</h2><p className="mt-1 text-sm text-muted-foreground">Importez vos factures depuis un fichier CSV.</p></div>
      <Card className="max-w-2xl">
        <form onSubmit={submit} className="space-y-5">
          <input ref={inputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <button type="button" onClick={() => inputRef.current?.click()} className="flex w-full flex-col items-center rounded-lg border border-dashed border-border p-8 text-center hover:bg-muted">
            <Upload size={24} className="text-muted-foreground" /><span className="mt-3 text-sm font-medium">{file?.name || "Sélectionner un fichier CSV"}</span><span className="mt-1 text-xs text-muted-foreground">Maximum 2 Mo</span>
          </button>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" disabled={!file || loading}>{loading ? "Import en cours..." : "Importer les factures"}</Button>
        </form>
      </Card>
      {report && <Card><h3 className="font-semibold">Rapport d'import</h3><div className="mt-3 text-sm"><p>{report.lignes_lues} ligne(s) lue(s)</p><p className="mt-1 text-green-600">{report.factures_importees} facture(s) importée(s)</p></div></Card>}
    </div>
  );
}
