import { useEffect, useState } from "react";
import { AlertTriangle, ReceiptText, TrendingUp, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api from "../../lib/axios";
import Card from "../../components/ui/Card";

interface Niveau { nb_factures: number; montant: string }
interface DashboardData {
  date_du_jour: string;
  nb_factures_ouvertes: number;
  encours_total: string;
  montant_echu: string;
  montant_retard_confirme_30j: string;
  montant_a_risque_prevu: string;
  repartition_par_niveau: Record<string, Niveau>;
  clients_a_risque: Array<{ client_id: number; raison_sociale: string; nb_factures_ouvertes: number; encours: string; montant_a_risque_total: string }>;
  modele_entraine_le?: string;
}

const money = (value: string | number) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Number(value));

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => { api.get<DashboardData>("/dashboard").then((r) => setData(r.data)).catch(() => setError("Impossible de charger le tableau de bord.")); }, []);

  if (error) return <Card><p className="text-sm text-red-600">{error}</p></Card>;
  if (!data) return <p className="text-sm text-muted-foreground">Chargement du tableau de bord...</p>;

  const stats = [
    { label: "Factures ouvertes", value: String(data.nb_factures_ouvertes), icon: ReceiptText },
    { label: "Encours total", value: money(data.encours_total), icon: Wallet },
    { label: "Montant échu", value: money(data.montant_echu), icon: AlertTriangle },
    { label: "Montant à risque prévu", value: money(data.montant_a_risque_prevu), icon: TrendingUp },
  ];
  const chartData = Object.entries(data.repartition_par_niveau).map(([name, value]) => ({ name, ...value }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">
          Overview
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Aperçu de l'activité financière au {new Date(data.date_du_jour).toLocaleDateString("fr-FR")} .
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <div className="flex items-start justify-between">
              <p className="text-sm text-muted-foreground">
                {label}
              </p>
              <Icon size={18} className="text-muted-foreground" />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight">
              {value}
            </p>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <h3 className="font-semibold">
            Répartition des risques
          </h3>
          <div className="mt-5 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value) => [money(Number(value)), "Montant"]} />
                <Bar dataKey="montant" fill="#737373" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h3 className="font-semibold">
            Clients à risque
          </h3>
          <div className="mt-4 space-y-3">
            {data.clients_a_risque.length ? data.clients_a_risque.slice(0, 6).map((client) => (
              <div key={client.client_id} className="flex items-center justify-between rounded-md border border-border p-3">
                <div>
                  <p className="text-sm font-medium">
                    {client.raison_sociale}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {client.nb_factures_ouvertes} facture(s)
                  </p>
                </div>
                <p className="text-sm font-semibold">
                  {money(client.montant_a_risque_total)}
                </p>
              </div>
            )) : (
              <p className="text-sm text-muted-foreground">
                Aucun client à risque identifié.
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
