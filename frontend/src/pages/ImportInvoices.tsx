import { useRef, useState, type FormEvent } from "react";
import { CheckCircle2, FileUp, Upload } from "lucide-react";
import api from "../lib/axios";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";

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
    try { const response = await api.post("/factures/import", form); setReport(response.data); }
    catch (err: any) { setError(err?.response?.data?.detail?.erreurs ? "Certaines lignes sont invalides." : err?.response?.data?.detail || "Échec de l'import."); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Data import" title="Import CSV" description="Importez vos factures depuis un fichier CSV sécurisé." />

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card className="border-border/70">
          <div className="mb-5 flex items-center gap-2.5"><FileUp size={15} className="text-cyan-400" /><div><h3 className="text-sm font-semibold">Sélectionner le fichier</h3><p className="mt-0.5 text-[11px] text-muted-foreground">Format CSV, taille maximale 2 Mo</p></div></div>
          <form onSubmit={submit} className="space-y-5">
            <input ref={inputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(event) => setFile(event.target.files?.[0] || null)} />
            <button type="button" onClick={() => inputRef.current?.click()} className="flex w-full min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-cyan-400/30 bg-cyan-400/[0.025] text-center transition hover:border-cyan-400/60 hover:bg-cyan-400/[0.06]">
              <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-3 text-cyan-400"><Upload size={22} /></div>
              <span className="mt-4 text-sm font-semibold">{file?.name || "Sélectionner un fichier CSV"}</span>
              <span className="mt-1 text-xs text-muted-foreground">Cliquez pour parcourir vos fichiers</span>
            </button>
            {error && <p className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-xs text-rose-400">{error}</p>}
            <Button type="submit" disabled={!file || loading} className="w-full bg-cyan-400 text-slate-950 hover:opacity-90">{loading ? "Import en cours..." : "Importer les factures"}</Button>
          </form>
        </Card>

        <Card className="border-border/70">
          <div className="mb-5 flex items-center gap-2.5"><CheckCircle2 size={15} className="text-lime-400" /><div><h3 className="text-sm font-semibold">Rapport d'import</h3><p className="mt-0.5 text-[11px] text-muted-foreground">Résultat de la dernière opération</p></div></div>
          {report ? <div className="grid gap-3"><div className="rounded-lg border border-border/70 bg-muted/20 p-4"><p className="text-[10px] text-muted-foreground">Lignes lues</p><p className="mt-2 text-2xl font-bold">{report.lignes_lues}</p></div><div className="rounded-lg border border-lime-400/20 bg-lime-400/5 p-4"><p className="text-[10px] text-muted-foreground">Factures importées</p><p className="mt-2 text-2xl font-bold text-lime-400">{report.factures_importees}</p></div></div> : <div className="flex min-h-52 items-center justify-center rounded-xl border border-border/70 text-center"><p className="max-w-48 text-xs text-muted-foreground">Sélectionnez un fichier puis lancez l'import pour afficher le rapport.</p></div>}
        </Card>
      </div>
    </div>
  );
}
