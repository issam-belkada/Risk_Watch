
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  Users,
  Upload,
  UserCog,
  BrainCircuit,
  UserRound,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import type { UserRole } from "../../types/auth.types";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

interface NavigationItem {
  name: string;
  path: string;
  roles: UserRole[];
  icon: React.ElementType;
}

interface NavigationGroup {
  label: string;
  items: NavigationItem[];
}

const allRoles: UserRole[] = ["lecteur", "analyste", "admin"];
const analystRoles: UserRole[] = ["analyste", "admin"];
const adminRoles: UserRole[] = ["admin"];

const navigation: NavigationGroup[] = [
  {
    label: "WORKSPACE",
    items: [
      {
        name: "Dashboard",
        path: "/",
        roles: allRoles,
        icon: LayoutDashboard,
      },
      {
        name: "Factures",
        path: "/invoices",
        roles: allRoles,
        icon: FileText,
      },
      {
        name: "Clients",
        path: "/clients",
        roles: allRoles,
        icon: Users,
      },
    ],
  },
  {
    label: "ANALYSE",
    items: [
      {
        name: "Import CSV",
        path: "/import",
        roles: analystRoles,
        icon: Upload,
      },
    ],
  },
  {
    label: "ADMINISTRATION",
    items: [
      {
        name: "Utilisateurs",
        path: "/users",
        roles: adminRoles,
        icon: UserCog,
      },
      {
        name: "Fiabilité du modèle",
        path: "/models",
        roles: adminRoles,
        icon: BrainCircuit,
      },
    ],
  },
  {
    label: "COMPTE",
    items: [
      {
        name: "Mon profil",
        path: "/profile",
        roles: allRoles,
        icon: UserRound,
      },
    ],
  },
];

export default function Sidebar({ open, onClose }: SidebarProps) {
  const { user } = useAuth();

  const filteredNavigation = navigation
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        user ? item.roles.includes(user.role) : false
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <button
          aria-label="Fermer le menu"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Fixed Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 flex-col border-r border-border bg-card transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        {/* Brand */}
        <div className="relative flex h-16 shrink-0 items-center border-b border-border px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/25 bg-gradient-to-br from-cyan-500/15 to-violet-500/15 shadow-[0_0_16px_rgba(0,229,255,0.08)]">
              <ShieldCheck
                size={19}
                strokeWidth={1.8}
                className="text-cyan-500"
              />
            </div>

            <div>
              <p className="text-base font-bold tracking-tight text-foreground">
                RiskWatch<span className="text-cyan-500">.</span>
              </p>
              <p className="text-[9px] font-medium tracking-[0.2em] text-muted-foreground">
                FINANCIAL INTELLIGENCE
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-7 overflow-y-auto px-3 py-6">
          {filteredNavigation.map((group) => (
            <div key={group.label}>
              <div className="mb-3 flex items-center gap-2 px-3">
                <span className="h-px w-3 bg-cyan-500/50" />
                <p className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground">
                  {group.label}
                </p>
              </div>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/"}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `group relative flex h-10 items-center gap-3 overflow-hidden rounded-lg px-3 text-[13px] transition-all duration-200 ${
                          isActive
                            ? "border border-cyan-500/20 bg-cyan-500/[0.08] font-semibold text-cyan-600 dark:text-cyan-300"
                            : "border border-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span className="absolute bottom-2 left-0 top-2 w-0.5 rounded-r-full bg-cyan-400 shadow-[0_0_8px_rgba(0,229,255,0.8)]" />
                          )}

                          <Icon
                            size={16}
                            strokeWidth={1.8}
                            className={`shrink-0 transition-colors ${
                              isActive
                                ? "text-cyan-500"
                                : "text-muted-foreground group-hover:text-violet-500"
                            }`}
                          />

                          <span className="flex-1 truncate">
                            {item.name}
                          </span>

                          {isActive && (
                            <ChevronRight
                              size={14}
                              className="text-cyan-500"
                            />
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t border-border p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] tracking-wide text-muted-foreground">
              RISKWATCH
            </p>

            <span className="rounded-md border border-border px-2 py-1 text-[9px] font-medium text-muted-foreground">
              v1.0.0
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
