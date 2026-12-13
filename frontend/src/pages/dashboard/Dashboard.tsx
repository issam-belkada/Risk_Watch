
import { useEffect, useMemo, useState } from "react";
import type { ElementType } from "react";

import {
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  FileText,
  RefreshCw,
  ShieldCheck,
  Target,
  Wallet,
  Zap,
} from "lucide-react";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Link } from "react-router-dom";
import api from "../../lib/axios";
import Card from "../../components/ui/Card";

// ==================================================
// TYPES
// ==================================================

interface Niveau {
  nb_factures: number;
  montant: string;
}

interface ClientARisque {
  client_id: number;
  raison_sociale: string;
  nb_factures_ouvertes: number;
  encours: string;
  montant_retard_confirme?: string;
  montant_a_risque_prevu?: string;
  montant_a_risque_total: string;
}

interface DashboardData {
  date_du_jour: string;
  nb_factures_ouvertes: number;
  encours_total: string;
  montant_echu: string;
  montant_retard_confirme_30j: string;
  montant_a_risque_prevu: string;
  repartition_par_niveau: Record<string, Niveau>;
  clients_a_risque: ClientARisque[];
  modele_entraine_le?: string;
}

// ==================================================
// NEON COLORS
// ==================================================

const COLORS = {
  cyan: "#00E5FF",
  blue: "#3B82F6",
  violet: "#A855F7",
  pink: "#FF3CAC",
  green: "#A3FF12",
  orange: "#FF9F43",
  red: "#FF4560",
  amber: "#FFD166",
  slate: "#94A3B8",
};

const CHART_TOOLTIP_STYLE = {
  backgroundColor: "#111827",
  border: "1px solid rgba(0,229,255,0.2)",
  borderRadius: "10px",
  color: "#F8FAFC",
  fontSize: "12px",
  padding: "10px 12px",
};

// ==================================================
// HELPERS
// ==================================================

const parseAmount = (value: unknown): number => {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return 0;

  let normalized = value.replace(/[^\d,.-]/g, "").replace(/\s/g, "");

  if (normalized.includes(",") && normalized.includes(".")) {
    normalized =
      normalized.lastIndexOf(",") > normalized.lastIndexOf(".")
        ? normalized.replace(/\./g, "").replace(",", ".")
        : normalized.replace(/,/g, "");
  } else {
    normalized = normalized.replace(",", ".");
  }

  const result = Number(normalized);
  return Number.isFinite(result) ? result : 0;
};

const money = (value: unknown) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(parseAmount(value));

const compactMoney = (value: number) =>
  new Intl.NumberFormat("fr-FR", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);

const formatDate = (value?: string) => {
  if (!value) return "Non renseignée";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Non renseignée";

  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const normalize = (value: string) =>
  value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const getRiskColor = (name: string) => {
  const level = normalize(name);

  if (level.includes("faible") || level.includes("bas")) {
    return COLORS.green;
  }

  if (level.includes("moyen") || level.includes("modere")) {
    return COLORS.orange;
  }

  if (
    level.includes("eleve") ||
    level.includes("haut") ||
    level.includes("critique")
  ) {
    return COLORS.red;
  }

  return COLORS.cyan;
};

// ==================================================
// REUSABLE COMPONENTS
// ==================================================

interface MetricCardProps {
  label: string;
  value: string;
  description: string;
  icon: ElementType;
  color: string;
  glow: string;
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  color,
  glow,
}: MetricCardProps) {
  return (
    <Card
      className="group relative overflow-hidden border-border/70 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/30"
    >
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-10 blur-3xl transition-opacity group-hover:opacity-25"
        style={{ backgroundColor: glow }}
      />

      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-medium text-muted-foreground">
            {label}
          </p>

          <div
            className="rounded-lg border p-2"
            style={{
              color,
              borderColor: `${color}35`,
              backgroundColor: `${color}12`,
            }}
          >
            <Icon size={15} strokeWidth={1.8} />
          </div>
        </div>

        <p className="mt-4 truncate text-xl font-bold tracking-tight sm:text-2xl">
          {value}
        </p>

        <p className="mt-2 text-[11px] text-muted-foreground">
          {description}
        </p>

        <div className="mt-4 h-[2px] overflow-hidden rounded-full bg-muted">
          <div
            className="h-full w-1/2 rounded-full transition-all duration-700 group-hover:w-full"
            style={{
              backgroundColor: color,
              boxShadow: `0 0 10px ${color}`,
            }}
          />
        </div>
      </div>
    </Card>
  );
}

function SectionTitle({
  title,
  description,
  icon: Icon,
}: {
  title: string;
  description: string;
  icon: ElementType;
}) {
  return (
    <div className="mb-5 flex items-center gap-2.5">
      <Icon
        size={15}
        strokeWidth={1.8}
        className="shrink-0 text-cyan-400"
      />

      <div className="min-w-0">
        <h3 className="text-sm font-semibold tracking-tight">
          {title}
        </h3>

        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}

function MoneyTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{
    value: number;
    name?: string;
    color?: string;
  }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="min-w-36 rounded-lg border border-cyan-400/20 bg-[#111827] p-3 shadow-xl">
      {label && (
        <p className="mb-2 text-xs font-semibold text-white">
          {label}
        </p>
      )}

      {payload.map((item, index) => (
        <div
          key={index}
          className="flex items-center justify-between gap-4 text-xs"
        >
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: item.color }}
            />

            <span className="text-slate-400">
              {item.name || "Montant"}
            </span>
          </div>

          <strong className="text-white">
            {money(item.value)}
          </strong>
        </div>
      ))}
    </div>
  );
}

// ==================================================
// DASHBOARD
// ==================================================

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // ==================================================
  // FETCH API
  // ==================================================

  useEffect(() => {
    let active = true;

    const fetchDashboard = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await api.get<DashboardData>("/dashboard");

        if (active) {
          setData(response.data);
        }
      } catch {
        if (active) {
          setError("Impossible de récupérer les données du dashboard.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  // ==================================================
  // DERIVED DATA
  // ==================================================

  const riskData = useMemo(() => {
    return Object.entries(data?.repartition_par_niveau ?? {}).map(
      ([name, value]) => ({
        name,
        factures: value.nb_factures,
        montant: parseAmount(value.montant),
        color: getRiskColor(name),
      })
    );
  }, [data]);

  const financialData = useMemo(() => {
    if (!data) return [];

    return [
      {
        name: "Encours total",
        montant: parseAmount(data.encours_total),
        color: COLORS.cyan,
      },
      {
        name: "Montant échu",
        montant: parseAmount(data.montant_echu),
        color: COLORS.orange,
      },
      {
        name: "Retard confirmé",
        montant: parseAmount(data.montant_retard_confirme_30j),
        color: COLORS.red,
      },
      {
        name: "Risque prévu",
        montant: parseAmount(data.montant_a_risque_prevu),
        color: COLORS.violet,
      },
    ];
  }, [data]);

  const clients = useMemo(() => {
    return [...(data?.clients_a_risque ?? [])]
      .sort(
        (a, b) =>
          parseAmount(b.montant_a_risque_total) -
          parseAmount(a.montant_a_risque_total)
      )
      .slice(0, 7);
  }, [data]);

  const clientChartData = useMemo(
    () =>
      clients.map((client) => ({
        name:
          client.raison_sociale.length > 19
            ? `${client.raison_sociale.slice(0, 19)}…`
            : client.raison_sociale,
        risque: parseAmount(client.montant_a_risque_total),
      })),
    [clients]
  );

  // ==================================================
  // LOADING
  // ==================================================

  if (loading) {
    return (
      <div className="flex min-h-72 items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <RefreshCw size={16} className="animate-spin text-cyan-400" />
          Chargement des données analytiques...
        </div>
      </div>
    );
  }

  // ==================================================
  // ERROR
  // ==================================================

  if (error || !data) {
    return (
      <Card>
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <AlertTriangle size={22} className="text-rose-400" />

          <p className="text-sm font-semibold">
            {error || "Aucune donnée disponible."}
          </p>

          <p className="text-xs text-muted-foreground">
            Vérifie ta connexion et réessaie.
          </p>

          <button
            onClick={() => setRefreshKey((value) => value + 1)}
            className="rounded-lg border border-cyan-400/30 px-4 py-2 text-xs font-semibold text-cyan-400 transition hover:bg-cyan-400/10"
          >
            Réessayer
          </button>
        </div>
      </Card>
    );
  }

  // ==================================================
  // ANALYTICS
  // ==================================================

  const outstanding = parseAmount(data.encours_total);
  const predictedRisk = parseAmount(data.montant_a_risque_prevu);
  const overdue = parseAmount(data.montant_echu);
  const confirmedDelay = parseAmount(data.montant_retard_confirme_30j);

  const riskRatio =
    outstanding > 0
      ? Math.min((predictedRisk / outstanding) * 100, 100)
      : 0;

  const overdueRatio =
    outstanding > 0
      ? Math.min((overdue / outstanding) * 100, 100)
      : 0;

  const totalInvoices = riskData.reduce(
    (sum, item) => sum + item.factures,
    0
  );

  const totalRiskAmount = riskData.reduce(
    (sum, item) => sum + item.montant,
    0
  );

  const topClientsRisk = clients.reduce(
    (sum, client) =>
      sum + parseAmount(client.montant_a_risque_total),
    0
  );

  const concentration =
    predictedRisk > 0
      ? Math.min((topClientsRisk / predictedRisk) * 100, 100)
      : 0;

  // ==================================================
  // KPI
  // ==================================================

  const metrics: MetricCardProps[] = [
    {
      label: "Factures ouvertes",
      value: data.nb_factures_ouvertes.toLocaleString("fr-FR"),
      description: "Volume de factures actives",
      icon: FileText,
      color: COLORS.cyan,
      glow: COLORS.cyan,
    },
    {
      label: "Encours total",
      value: money(outstanding),
      description: "Exposition financière globale",
      icon: Wallet,
      color: COLORS.violet,
      glow: COLORS.violet,
    },
    {
      label: "Montant échu",
      value: money(overdue),
      description: `${overdueRatio.toFixed(1)} % de l'encours`,
      icon: Clock3,
      color: COLORS.orange,
      glow: COLORS.orange,
    },
    {
      label: "Retard confirmé",
      value: money(confirmedDelay),
      description: "Retards confirmés sur 30 jours",
      icon: AlertTriangle,
      color: COLORS.red,
      glow: COLORS.red,
    },
    {
      label: "Risque prévisionnel",
      value: money(predictedRisk),
      description: `${riskRatio.toFixed(1)} % de l'encours`,
      icon: Target,
      color: COLORS.pink,
      glow: COLORS.pink,
    },
  ];

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-lime-400 shadow-[0_0_10px_#A3FF12]" />

            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-400">
              Financial intelligence
            </span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">
            Dashboard RiskWatch
          </h1>

          <p className="mt-1 text-xs text-muted-foreground">
            Pilotage financier et analyse prédictive du risque client.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
            <CalendarDays size={13} className="text-cyan-400" />
            {formatDate(data.date_du_jour)}
          </div>

          <button
            onClick={() => setRefreshKey((value) => value + 1)}
            className="flex items-center gap-2 rounded-lg border border-cyan-400/30 bg-cyan-400/5 px-3 py-2 text-xs font-semibold text-cyan-400 transition hover:bg-cyan-400/10"
          >
            <RefreshCw size={13} />
            Actualiser
          </button>
        </div>
      </div>

      {/* KPI */}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {metrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </div>

      {/* RISK OVERVIEW */}

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">

        {/* RISK DONUT */}

        <Card className="border-border/70">
          <SectionTitle
            title="Cartographie des risques"
            description="Répartition financière des factures par niveau"
            icon={ShieldCheck}
          />

          <div className="grid items-center gap-4 md:grid-cols-[1fr_1fr]">
            <div className="relative h-64 min-w-0">
              {riskData.length > 0 && totalRiskAmount > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <defs>
                        {riskData.map((item, index) => (
                          <linearGradient
                            key={item.name}
                            id={`risk-gradient-${index}`}
                            x1="0"
                            y1="0"
                            x2="1"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor={item.color}
                              stopOpacity={1}
                            />
                            <stop
                              offset="100%"
                              stopColor={item.color}
                              stopOpacity={0.55}
                            />
                          </linearGradient>
                        ))}
                      </defs>

                      <Pie
                        data={riskData}
                        dataKey="montant"
                        nameKey="name"
                        innerRadius={72}
                        outerRadius={103}
                        paddingAngle={5}
                        stroke="none"
                        cornerRadius={5}
                        animationDuration={900}
                      >
                        {riskData.map((item, index) => (
                          <Cell
                            key={item.name}
                            fill={`url(#risk-gradient-${index})`}
                          />
                        ))}
                      </Pie>

                      <Tooltip
                        formatter={(value) => money(value)}
                        contentStyle={CHART_TOOLTIP_STYLE}
                      />
                    </PieChart>
                  </ResponsiveContainer>

                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold tracking-tight">
                      {totalInvoices}
                    </span>

                    <span className="mt-1 text-[11px] text-muted-foreground">
                      Factures
                    </span>

                    <span className="mt-1 text-[9px] text-cyan-400">
                      Par niveau de risque
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                  Pas de données de répartition
                </div>
              )}
            </div>

            <div className="space-y-5">
              {riskData.map((item) => {
                const percentage =
                  totalRiskAmount > 0
                    ? (item.montant / totalRiskAmount) * 100
                    : 0;

                return (
                  <div key={item.name}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor: item.color,
                            boxShadow: `0 0 8px ${item.color}`,
                          }}
                        />

                        <span className="text-xs font-semibold">
                          {item.name}
                        </span>
                      </div>

                      <span className="text-xs font-bold tabular-nums">
                        {percentage.toFixed(1)} %
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: item.color,
                          boxShadow: `0 0 10px ${item.color}80`,
                        }}
                      />
                    </div>

                    <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground">
                      <span>{item.factures} factures</span>
                      <span>{money(item.montant)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        {/* RISK GAUGE */}

        <Card className="border-border/70">
          <SectionTitle
            title="Indice d'exposition au risque"
            description="Risque prévisionnel rapporté à l'encours"
            icon={Target}
          />

          <div className="relative h-52">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                innerRadius="72%"
                outerRadius="100%"
                startAngle={180}
                endAngle={0}
                data={[
                  {
                    name: "Exposition",
                    value: riskRatio,
                    fill: COLORS.violet,
                  },
                ]}
                barSize={18}
              >
                <RadialBar
                  dataKey="value"
                  cornerRadius={12}
                  background={{
                    fill: "#64748B",
                    opacity: 0.15,
                  }}
                />
              </RadialBarChart>
            </ResponsiveContainer>

            <div className="absolute inset-0 flex flex-col items-center justify-center pt-12">
              <span
                className="text-4xl font-bold tracking-tight"
                style={{
                  color: COLORS.violet,
                  textShadow: `0 0 18px ${COLORS.violet}55`,
                }}
              >
                {riskRatio.toFixed(1)}%
              </span>

              <span className="mt-1 text-[11px] text-muted-foreground">
                Risque / encours
              </span>
            </div>
          </div>

          <div className="mt-1 grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-violet-500/20 bg-violet-500/5 p-3">
              <p className="text-[10px] text-muted-foreground">
                Risque prévu
              </p>

              <p className="mt-1 text-base font-bold text-violet-400">
                {money(predictedRisk)}
              </p>
            </div>

            <div className="rounded-lg border border-cyan-400/20 bg-cyan-400/5 p-3">
              <p className="text-[10px] text-muted-foreground">
                Encours total
              </p>

              <p className="mt-1 text-base font-bold text-cyan-400">
                {money(outstanding)}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* FINANCIAL CHARTS */}

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">

        {/* FINANCIAL BAR CHART */}

        <Card className="border-border/70">
          <SectionTitle
            title="Exposition financière"
            description="Comparaison des principaux indicateurs financiers"
            icon={Wallet}
          />

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={financialData}
                layout="vertical"
                margin={{
                  left: 10,
                  right: 20,
                  top: 5,
                  bottom: 5,
                }}
              >
                <defs>
                  <linearGradient id="financialCyan" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#00E5FF" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#00E5FF" />
                  </linearGradient>

                  <linearGradient id="financialOrange" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#FF9F43" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#FF9F43" />
                  </linearGradient>

                  <linearGradient id="financialRed" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#FF4560" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#FF4560" />
                  </linearGradient>

                  <linearGradient id="financialViolet" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#A855F7" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#A855F7" />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  horizontal={false}
                  stroke="#64748B"
                  opacity={0.15}
                  strokeDasharray="3 5"
                />

                <XAxis
                  type="number"
                  tickFormatter={(value) => `${compactMoney(value)} €`}
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  type="category"
                  dataKey="name"
                  width={112}
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip content={<MoneyTooltip />} />

                <Bar
                  dataKey="montant"
                  name="Montant"
                  radius={[0, 6, 6, 0]}
                  barSize={23}
                  animationDuration={900}
                >
                  {financialData.map((item) => (
                    <Cell
                      key={item.name}
                      fill={
                        item.color === COLORS.cyan
                          ? "url(#financialCyan)"
                          : item.color === COLORS.orange
                            ? "url(#financialOrange)"
                            : item.color === COLORS.red
                              ? "url(#financialRed)"
                              : "url(#financialViolet)"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <p className="mt-2 text-[10px] text-muted-foreground">
            Ces indicateurs peuvent se chevaucher : leurs montants ne doivent pas être additionnés.
          </p>
        </Card>

        {/* INVOICE DISTRIBUTION */}

        <Card className="border-border/70">
          <SectionTitle
            title="Volume par niveau de risque"
            description="Nombre de factures dans chaque catégorie"
            icon={FileText}
          />

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={riskData}
                margin={{
                  top: 15,
                  right: 10,
                  left: -20,
                  bottom: 5,
                }}
              >
                <defs>
                  <linearGradient id="volumeGreen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#A3FF12" />
                    <stop offset="100%" stopColor="#4D7C0F" />
                  </linearGradient>

                  <linearGradient id="volumeOrange" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFB86B" />
                    <stop offset="100%" stopColor="#F97316" />
                  </linearGradient>

                  <linearGradient id="volumeRed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FF718B" />
                    <stop offset="100%" stopColor="#E11D48" />
                  </linearGradient>

                  <linearGradient id="volumeCyan" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00E5FF" />
                    <stop offset="100%" stopColor="#2563EB" />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  vertical={false}
                  stroke="#64748B"
                  opacity={0.15}
                  strokeDasharray="3 5"
                />

                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  formatter={(value) => [value, "Factures"]}
                />

                <Bar
                  dataKey="factures"
                  name="Factures"
                  radius={[6, 6, 0, 0]}
                  barSize={38}
                  animationDuration={900}
                >
                  {riskData.map((item) => (
                    <Cell
                      key={item.name}
                      fill={
                        item.color === COLORS.green
                          ? "url(#volumeGreen)"
                          : item.color === COLORS.orange
                            ? "url(#volumeOrange)"
                            : item.color === COLORS.red
                              ? "url(#volumeRed)"
                              : "url(#volumeCyan)"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* CLIENT RISK + ANALYTICS */}

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">

        {/* CLIENT RISK CHART */}

        <Card className="border-border/70">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <SectionTitle
              title="Top clients à risque"
              description="Classement selon le montant total à risque"
              icon={AlertTriangle}
            />

            <Link
              to="/clients"
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-cyan-400 transition hover:bg-cyan-400/10"
            >
              Tous les clients
              <ArrowUpRight size={13} />
            </Link>
          </div>

          {clientChartData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={clientChartData}
                  layout="vertical"
                  margin={{
                    left: 5,
                    right: 15,
                    top: 5,
                    bottom: 5,
                  }}
                >
                  <defs>
                    <linearGradient id="clientRiskGradient" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#FF3CAC" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#FF4560" />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    horizontal={false}
                    stroke="#64748B"
                    opacity={0.15}
                    strokeDasharray="3 5"
                  />

                  <XAxis
                    type="number"
                    tickFormatter={(value) => `${compactMoney(value)} €`}
                    tick={{ fontSize: 10, fill: "#94A3B8" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    type="category"
                    dataKey="name"
                    width={125}
                    tick={{ fontSize: 10, fill: "#94A3B8" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip content={<MoneyTooltip />} />

                  <Bar
                    dataKey="risque"
                    name="Risque total"
                    fill="url(#clientRiskGradient)"
                    radius={[0, 6, 6, 0]}
                    barSize={19}
                    animationDuration={900}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-xs text-muted-foreground">
              Aucun client à risque identifié.
            </div>
          )}

          {/* CLIENT TABLE */}

          <div className="mt-5 overflow-x-auto">
            {clients.length > 0 && (
              <table className="w-full min-w-[480px] text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-[10px] text-muted-foreground">
                    <th className="pb-3 font-medium">Client</th>
                    <th className="pb-3 font-medium">Factures</th>
                    <th className="pb-3 font-medium">Encours</th>
                    <th className="pb-3 text-right font-medium">
                      Risque total
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {clients.map((client, index) => (
                    <tr
                      key={client.client_id}
                      className="border-b border-border/60 last:border-0 transition hover:bg-muted/30"
                    >
                      <td className="py-3">
                        <Link
                          to={`/clients/${client.client_id}`}
                          className="flex items-center gap-2 hover:text-cyan-400"
                        >
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold"
                            style={{
                              color:
                                index === 0
                                  ? COLORS.pink
                                  : index === 1
                                    ? COLORS.orange
                                    : COLORS.cyan,
                              backgroundColor:
                                index === 0
                                  ? `${COLORS.pink}15`
                                  : index === 1
                                    ? `${COLORS.orange}15`
                                    : `${COLORS.cyan}15`,
                            }}
                          >
                            {index + 1}
                          </span>

                          <span className="max-w-48 truncate font-medium">
                            {client.raison_sociale}
                          </span>
                        </Link>
                      </td>

                      <td className="py-3 text-muted-foreground">
                        {client.nb_factures_ouvertes}
                      </td>

                      <td className="py-3 text-muted-foreground">
                        {money(client.encours)}
                      </td>

                      <td className="py-3 text-right font-semibold text-rose-400">
                        {money(client.montant_a_risque_total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>

        {/* ANALYTICS SUMMARY */}

        <Card className="border-border/70">
          <SectionTitle
            title="Synthèse analytique"
            description="Indicateurs complémentaires de surveillance"
            icon={Zap}
          />

          <div className="space-y-5">

            {/* OVERDUE RATIO */}

            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium">
                  Part des montants échus
                </span>

                <span className="text-sm font-bold text-orange-400">
                  {overdueRatio.toFixed(1)} %
                </span>
              </div>

              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${overdueRatio}%`,
                    backgroundColor: COLORS.orange,
                    boxShadow: `0 0 10px ${COLORS.orange}80`,
                  }}
                />
              </div>

              <p className="mt-2 text-[10px] text-muted-foreground">
                {money(overdue)} de montants échus sur {money(outstanding)} d'encours.
              </p>
            </div>

            <div className="border-t border-border/70" />

            {/* CONFIRMED DELAYS */}

            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">
                  Retards confirmés
                </span>

                <span className="h-2 w-2 rounded-full bg-rose-400 shadow-[0_0_8px_#FF4560]" />
              </div>

              <p className="mt-2 text-xl font-bold text-rose-400">
                {money(confirmedDelay)}
              </p>

              <p className="mt-1 text-[10px] text-muted-foreground">
                Montant confirmé sur les 30 derniers jours.
              </p>
            </div>

            <div className="border-t border-border/70" />

            {/* RISK CONCENTRATION */}

            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">
                  Concentration du risque
                </span>

                <span className="text-sm font-bold text-cyan-400">
                  {concentration.toFixed(1)} %
                </span>
              </div>

              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${concentration}%`,
                    backgroundColor: COLORS.cyan,
                    boxShadow: `0 0 10px ${COLORS.cyan}80`,
                  }}
                />
              </div>

              <p className="mt-2 text-[10px] text-muted-foreground">
                Part du risque prévu représentée par les clients affichés dans le classement.
              </p>
            </div>

            <div className="border-t border-border/70" />

            {/* MODEL */}

            <div>
              <p className="text-[10px] font-medium text-muted-foreground">
                Dernier entraînement du modèle ML
              </p>

              <div className="mt-2 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-lime-400 shadow-[0_0_8px_#A3FF12]" />

                <span className="text-xs font-semibold">
                  {formatDate(data.modele_entraine_le)}
                </span>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-[10px] text-muted-foreground">
        <span className="font-semibold tracking-wider">
          RISKWATCH · FINANCIAL INTELLIGENCE
        </span>

        <span>
          Données du {formatDate(data.date_du_jour)}
        </span>
      </div>
    </div>
  );
}
