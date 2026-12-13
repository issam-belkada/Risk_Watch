
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ElementType } from "react";
import { Link } from "react-router-dom";

import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  RefreshCw,
  Search,
  Wallet,
} from "lucide-react";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import api from "../../lib/axios";
import Card from "../../components/ui/Card";

// ==================================================
// TYPES
// ==================================================

interface Invoice {
  id: number;
  client_id: number;
  numero: string;
  montant_ttc: string;
  date_emission: string;
  date_echeance: string;
  date_paiement: string | null;
  statut: string;
  jours_de_retard: number;
}

type InvoiceStatus = "a_echoir" | "en_retard" | "payee" | "";

interface StatusData {
  name: string;
  status: string;
  count: number;
  amount: number;
  color: string;
}

// ==================================================
// NEON COLORS
// ==================================================

const COLORS = {
  cyan: "#00E5FF",
  violet: "#A855F7",
  pink: "#FF3CAC",
  green: "#A3FF12",
  orange: "#FF9F43",
  red: "#FF4560",
  blue: "#3B82F6",
  slate: "#94A3B8",
};

const TOOLTIP_STYLE = {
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

const parseAmount = (value: string | number | null | undefined) => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (!value) return 0;

  let normalized = String(value)
    .replace(/[^\d,.-]/g, "")
    .replace(/\s/g, "");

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

const money = (value: string | number) =>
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

const formatDate = (value: string | null) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// ==================================================
// STATUS CONFIG
// ==================================================

const statusConfig: Record<
  string,
  {
    label: string;
    color: string;
    neon: string;
    icon: ElementType;
  }
> = {
  payee: {
    label: "Payée",
    color: "text-lime-400",
    neon: COLORS.green,
    icon: CheckCircle2,
  },
  en_retard: {
    label: "En retard",
    color: "text-rose-400",
    neon: COLORS.red,
    icon: AlertCircle,
  },
  a_echoir: {
    label: "À échoir",
    color: "text-orange-400",
    neon: COLORS.orange,
    icon: Clock3,
  },
};

// ==================================================
// REUSABLE COMPONENTS
// ==================================================

function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status];
  const Icon = config?.icon ?? FileText;

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium"
      style={{
        color: config?.neon ?? COLORS.slate,
        borderColor: `${config?.neon ?? COLORS.slate}35`,
        backgroundColor: `${config?.neon ?? COLORS.slate}12`,
      }}
    >
      <Icon size={12} strokeWidth={1.8} />
      {config?.label ?? status.replaceAll("_", " ")}
    </span>
  );
}

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: ElementType;
  color: string;
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}: StatCardProps) {
  return (
    <Card className="group relative overflow-hidden border-border/70 transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-400/30 hover:shadow-[0_0_20px_rgba(0,229,255,0.06)]">
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-[0.08] blur-3xl transition-opacity group-hover:opacity-20"
        style={{ backgroundColor: color }}
      />

      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {title}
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

        <p className="mt-4 truncate text-2xl font-bold tracking-tight">
          {value}
        </p>

        <p className="mt-1.5 text-[11px] text-muted-foreground">
          {description}
        </p>

        <div className="mt-4 h-[2px] overflow-hidden rounded-full bg-muted">
          <div
            className="h-full w-2/3 rounded-full transition-all duration-700 group-hover:w-full"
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
        <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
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
        <p className="mb-2 text-xs font-semibold text-white">{label}</p>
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
              {item.name ?? "Montant"}
            </span>
          </div>

          <strong className="text-white">{money(item.value)}</strong>
        </div>
      ))}
    </div>
  );
}

// ==================================================
// INVOICES PAGE
// ==================================================

export default function Invoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [status, setStatus] = useState<InvoiceStatus>("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  // ==================================================
  // FETCH
  // ==================================================

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get<Invoice[]>("/factures", {
        params: status ? { statut: status } : {},
      });

      setInvoices(response.data);
    } catch {
      setError("Impossible de charger les factures.");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices, refreshKey]);

  // ==================================================
  // FILTER
  // ==================================================

  const filteredInvoices = useMemo(() => {
    const query = search.trim().toLowerCase();

    return invoices.filter((invoice) =>
      invoice.numero.toLowerCase().includes(query)
    );
  }, [invoices, search]);

  // ==================================================
  // STATISTICS
  // ==================================================

  const stats = useMemo(() => {
    const paid = invoices.filter((invoice) => invoice.statut === "payee");
    const overdue = invoices.filter(
      (invoice) => invoice.statut === "en_retard"
    );
    const upcoming = invoices.filter(
      (invoice) => invoice.statut === "a_echoir"
    );

    const sum = (items: Invoice[]) =>
      items.reduce(
        (total, invoice) => total + parseAmount(invoice.montant_ttc),
        0
      );

    return {
      total: invoices.length,
      paid: paid.length,
      overdue: overdue.length,
      upcoming: upcoming.length,
      totalAmount: sum(invoices),
      paidAmount: sum(paid),
      overdueAmount: sum(overdue),
      upcomingAmount: sum(upcoming),
    };
  }, [invoices]);

  // ==================================================
  // CHART DATA
  // ==================================================

  const statusData: StatusData[] = useMemo(
    () => [
      {
        name: "Payées",
        status: "payee",
        count: stats.paid,
        amount: stats.paidAmount,
        color: COLORS.green,
      },
      {
        name: "En retard",
        status: "en_retard",
        count: stats.overdue,
        amount: stats.overdueAmount,
        color: COLORS.red,
      },
      {
        name: "À échoir",
        status: "a_echoir",
        count: stats.upcoming,
        amount: stats.upcomingAmount,
        color: COLORS.orange,
      },
    ],
    [stats]
  );

  const countChartData = useMemo(
    () => statusData.filter((item) => item.count > 0),
    [statusData]
  );

  const amountChartData = useMemo(
    () => statusData.filter((item) => item.amount > 0),
    [statusData]
  );

  const paidPercentage =
    stats.total > 0 ? (stats.paid / stats.total) * 100 : 0;

  const overduePercentage =
    stats.total > 0 ? (stats.overdue / stats.total) * 100 : 0;

  const upcomingPercentage =
    stats.total > 0 ? (stats.upcoming / stats.total) * 100 : 0;

  // ==================================================
  // KPI
  // ==================================================

  const metrics: StatCardProps[] = [
    {
      title: "Total des factures",
      value: stats.total.toLocaleString("fr-FR"),
      description: "Factures récupérées",
      icon: FileText,
      color: COLORS.cyan,
    },
    {
      title: "Factures payées",
      value: stats.paid.toLocaleString("fr-FR"),
      description: `${money(stats.paidAmount)} encaissés`,
      icon: CheckCircle2,
      color: COLORS.green,
    },
    {
      title: "Factures en retard",
      value: stats.overdue.toLocaleString("fr-FR"),
      description: `${money(stats.overdueAmount)} concernés`,
      icon: AlertCircle,
      color: COLORS.red,
    },
    {
      title: "À échoir",
      value: stats.upcoming.toLocaleString("fr-FR"),
      description: `${money(stats.upcomingAmount)} concernés`,
      icon: Clock3,
      color: COLORS.orange,
    },
  ];

  // ==================================================
  // LOADING
  // ==================================================

  if (loading && invoices.length === 0) {
    return (
      <div className="flex min-h-72 items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <RefreshCw size={15} className="animate-spin text-cyan-400" />
          Chargement des factures...
        </div>
      </div>
    );
  }

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400 shadow-[0_0_10px_#00E5FF]" />

            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-400">
              Financial intelligence
            </span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">
            Factures
          </h1>

          <p className="mt-1 text-xs text-muted-foreground">
            Suivi des échéances, paiements et performances financières.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground sm:flex">
            <CalendarDays size={13} className="text-cyan-400" />
            {new Date().toLocaleDateString("fr-FR")}
          </div>

          <button
            onClick={() => setRefreshKey((value) => value + 1)}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-cyan-400/30 bg-cyan-400/5 px-3 py-2 text-xs font-semibold text-cyan-400 transition hover:bg-cyan-400/10 disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={loading ? "animate-spin" : ""}
            />
            Actualiser
          </button>
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-500/20 bg-rose-500/5 p-3">
          <div className="flex items-center gap-2 text-xs text-rose-400">
            <AlertCircle size={14} />
            {error}
          </div>

          <button
            onClick={() => setRefreshKey((value) => value + 1)}
            className="text-xs font-semibold text-rose-400 hover:underline"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* KPI */}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <StatCard key={metric.title} {...metric} />
        ))}
      </div>

      {/* FINANCIAL OVERVIEW */}

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        {/* TOTAL AMOUNT */}

        <Card className="border-border/70">
          <SectionTitle
            title="Vue financière globale"
            description="Synthèse des montants des factures récupérées"
            icon={Wallet}
          />

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] text-muted-foreground">
                Montant total des factures
              </p>

              <p className="mt-2 text-3xl font-bold tracking-tight">
                {money(stats.totalAmount)}
              </p>

              <p className="mt-1 text-[10px] text-muted-foreground">
                Somme des montants TTC récupérés par l'API.
              </p>
            </div>

            <div className="rounded-lg border border-cyan-400/20 bg-cyan-400/5 p-2.5 text-cyan-400">
              <Wallet size={17} strokeWidth={1.8} />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3">
            {[
              {
                label: "Payées",
                percentage: paidPercentage,
                color: COLORS.green,
              },
              {
                label: "En retard",
                percentage: overduePercentage,
                color: COLORS.red,
              },
              {
                label: "À échoir",
                percentage: upcomingPercentage,
                color: COLORS.orange,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-border/70 bg-muted/20 p-3"
              >
                <p className="text-[10px] text-muted-foreground">
                  {item.label}
                </p>

                <p
                  className="mt-1 text-lg font-bold tabular-nums"
                  style={{ color: item.color }}
                >
                  {item.percentage.toFixed(1)}%
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-muted">
            {stats.total > 0 && (
              <>
                <div
                  className="transition-all duration-700"
                  style={{
                    width: `${paidPercentage}%`,
                    backgroundColor: COLORS.green,
                    boxShadow: `0 0 8px ${COLORS.green}70`,
                  }}
                />

                <div
                  className="transition-all duration-700"
                  style={{
                    width: `${overduePercentage}%`,
                    backgroundColor: COLORS.red,
                    boxShadow: `0 0 8px ${COLORS.red}70`,
                  }}
                />

                <div
                  className="transition-all duration-700"
                  style={{
                    width: `${upcomingPercentage}%`,
                    backgroundColor: COLORS.orange,
                    boxShadow: `0 0 8px ${COLORS.orange}70`,
                  }}
                />
              </>
            )}
          </div>
        </Card>

        {/* AMOUNT DISTRIBUTION */}

        <Card className="border-border/70">
          <SectionTitle
            title="Répartition financière"
            description="Montants par statut de facture"
            icon={Wallet}
          />

          <div className="h-52">
            {amountChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={amountChartData}
                  layout="vertical"
                  margin={{
                    top: 5,
                    right: 12,
                    left: 5,
                    bottom: 5,
                  }}
                >
                  <CartesianGrid
                    horizontal={false}
                    stroke="#64748B"
                    strokeOpacity={0.15}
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
                    width={75}
                    tick={{ fontSize: 10, fill: "#94A3B8" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip content={<MoneyTooltip />} />

                  <Bar
                    dataKey="amount"
                    name="Montant"
                    radius={[0, 5, 5, 0]}
                    barSize={20}
                    animationDuration={900}
                  >
                    {amountChartData.map((item) => (
                      <Cell key={item.status} fill={item.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                Aucun montant disponible.
              </div>
            )}
          </div>

          <div className="mt-3 space-y-2">
            {statusData.map((item) => (
              <div
                key={item.status}
                className="flex items-center justify-between text-[11px]"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: item.color,
                      boxShadow: `0 0 7px ${item.color}80`,
                    }}
                  />
                  <span className="text-muted-foreground">{item.name}</span>
                </div>

                <span className="font-semibold">{money(item.amount)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* CHARTS */}

      <div className="grid gap-4 xl:grid-cols-2">
        {/* STATUS DONUT */}

        <Card className="border-border/70">
          <SectionTitle
            title="Répartition des factures"
            description="Nombre de factures par statut"
            icon={FileText}
          />

          <div className="grid items-center gap-3 sm:grid-cols-[1fr_1fr]">
            <div className="relative h-56 min-w-0">
              {countChartData.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={countChartData}
                        dataKey="count"
                        nameKey="name"
                        innerRadius={62}
                        outerRadius={88}
                        paddingAngle={5}
                        stroke="none"
                        cornerRadius={5}
                        animationDuration={900}
                      >
                        {countChartData.map((item) => (
                          <Cell
                            key={item.status}
                            fill={item.color}
                          />
                        ))}
                      </Pie>

                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        formatter={(value) => [
                          `${value} facture(s)`,
                          "Volume",
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>

                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold">
                      {stats.total}
                    </span>
                    <span className="mt-1 text-[10px] text-muted-foreground">
                      Factures
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                  Aucune facture disponible.
                </div>
              )}
            </div>

            <div className="space-y-5">
              {statusData.map((item) => {
                const percentage =
                  stats.total > 0
                    ? (item.count / stats.total) * 100
                    : 0;

                return (
                  <div key={item.status}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor: item.color,
                            boxShadow: `0 0 8px ${item.color}`,
                          }}
                        />
                        <span className="text-xs font-medium">
                          {item.name}
                        </span>
                      </div>

                      <span className="text-xs font-bold tabular-nums">
                        {item.count}
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: item.color,
                          boxShadow: `0 0 8px ${item.color}80`,
                        }}
                      />
                    </div>

                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {percentage.toFixed(1)} % du volume
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        {/* STATUS AMOUNT SUMMARY */}

        <Card className="border-border/70">
          <SectionTitle
            title="Analyse des montants"
            description="Comparaison des montants TTC selon le statut"
            icon={Wallet}
          />

          <div className="h-56">
            {amountChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={amountChartData}
                  margin={{
                    top: 12,
                    right: 10,
                    left: -18,
                    bottom: 5,
                  }}
                >
                  <CartesianGrid
                    vertical={false}
                    stroke="#64748B"
                    strokeOpacity={0.15}
                    strokeDasharray="3 5"
                  />

                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: "#94A3B8" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    tickFormatter={(value) => compactMoney(value)}
                    tick={{ fontSize: 10, fill: "#94A3B8" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip content={<MoneyTooltip />} />

                  <Bar
                    dataKey="amount"
                    name="Montant"
                    radius={[5, 5, 0, 0]}
                    barSize={38}
                    animationDuration={900}
                  >
                    {amountChartData.map((item) => (
                      <Cell
                        key={item.status}
                        fill={item.color}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                Aucun montant disponible.
              </div>
            )}
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {statusData.map((item) => (
              <div
                key={item.status}
                className="rounded-lg border border-border/70 bg-muted/20 p-2.5"
              >
                <p className="text-[10px] text-muted-foreground">
                  {item.name}
                </p>
                <p
                  className="mt-1 text-sm font-bold"
                  style={{ color: item.color }}
                >
                  {item.count}
                </p>
                <p className="text-[9px] text-muted-foreground">
                  facture(s)
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* FILTERS */}

      <Card className="border-border/70">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-sm font-semibold">Liste des factures</h3>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Recherchez et filtrez vos factures.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />

              <input
                type="text"
                placeholder="Rechercher un numéro..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-xs outline-none transition focus:border-cyan-400 sm:w-64"
              />
            </div>

            <select
              className="h-10 rounded-lg border border-input bg-background px-3 text-xs outline-none transition focus:border-cyan-400"
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as InvoiceStatus)
              }
            >
              <option value="">Tous les statuts</option>
              <option value="a_echoir">À échoir</option>
              <option value="en_retard">En retard</option>
              <option value="payee">Payée</option>
            </select>
          </div>
        </div>
      </Card>

      {/* TABLE */}

      <Card padding={false} className="overflow-hidden border-border/70">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 sm:p-5">
          <div>
            <h3 className="text-sm font-semibold">Toutes les factures</h3>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {filteredInvoices.length} résultat(s)
              {loading ? " · Actualisation..." : ""}
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-cyan-400/20 bg-cyan-400/5 px-3 py-2 text-[10px] font-semibold text-cyan-400">
            <FileText size={13} />
            Invoice management
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/20 text-[10px] uppercase tracking-wider text-muted-foreground">
                <th className="px-5 py-3.5 font-medium">Numéro</th>
                <th className="px-5 py-3.5 font-medium">Émission</th>
                <th className="px-5 py-3.5 font-medium">Échéance</th>
                <th className="px-5 py-3.5 font-medium">Montant TTC</th>
                <th className="px-5 py-3.5 font-medium">Statut</th>
                <th className="px-5 py-3.5 font-medium">Retard</th>
                <th className="px-5 py-3.5 text-right font-medium">Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredInvoices.map((invoice) => (
                <tr
                  key={invoice.id}
                  className="border-b border-border/60 last:border-0 transition hover:bg-cyan-400/[0.025]"
                >
                  <td className="px-5 py-4">
                    <Link
                      className="font-semibold transition hover:text-cyan-400"
                      to={`/invoices/${invoice.id}`}
                    >
                      {invoice.numero}
                    </Link>

                    <p className="mt-1 text-[10px] text-muted-foreground">
                      Facture #{invoice.id}
                    </p>
                  </td>

                  <td className="px-5 py-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <CalendarDays size={12} />
                      {formatDate(invoice.date_emission)}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-xs text-muted-foreground">
                    {formatDate(invoice.date_echeance)}
                  </td>

                  <td className="px-5 py-4 text-xs font-semibold">
                    {money(invoice.montant_ttc)}
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge status={invoice.statut} />
                  </td>

                  <td className="px-5 py-4">
                    {invoice.jours_de_retard > 0 ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400">
                        <ArrowDownRight size={13} />
                        {invoice.jours_de_retard} j
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>

                  <td className="px-5 py-4 text-right">
                    <Link
                      to={`/invoices/${invoice.id}`}
                      className="inline-flex items-center gap-1 rounded-md border border-cyan-400/20 bg-cyan-400/5 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-400 transition hover:border-cyan-400/50 hover:bg-cyan-400/10"
                    >
                      Détails
                      <ArrowUpRight size={12} />
                    </Link>
                  </td>
                </tr>
              ))}

              {!filteredInvoices.length && (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Search
                        size={20}
                        className="text-muted-foreground"
                      />

                      <p className="text-sm font-semibold">
                        Aucune facture trouvée
                      </p>

                      <p className="text-xs text-muted-foreground">
                        Modifiez votre recherche ou votre filtre.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-[10px] text-muted-foreground">
        <span className="font-semibold tracking-wider">
          RISKWATCH · INVOICE MANAGEMENT
        </span>

        <span>{filteredInvoices.length} facture(s) affichée(s)</span>
      </div>
    </div>
  );
}
