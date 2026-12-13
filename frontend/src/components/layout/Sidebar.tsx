import { NavLink } from "react-router-dom";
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
    label: "MENU",
    items: [
      { name: "Dashboard", path: "/", roles: allRoles },
      { name: "Factures", path: "/invoices", roles: allRoles },
      { name: "Clients", path: "/clients", roles: allRoles },
      { name: "Paiements", path: "/payments", roles: allRoles },
      { name: "Scores", path: "/scores", roles: allRoles },
    ],
  },
  {
    label: "ANALYSE",
    items: [
      { name: "Import CSV", path: "/import", roles: analystRoles },
    ],
  },
  {
    label: "ADMINISTRATION",
    items: [
      { name: "Utilisateurs", path: "/users", roles: adminRoles },
      { name: "Modèles ML", path: "/models", roles: adminRoles },
    ],
  },
  {
    label: "COMPTE",
    items: [
      { name: "Mon profil", path: "/profile", roles: allRoles },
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
      {open && (
        <button
          aria-label="Fermer le menu"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-card transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center border-b border-border px-6">
          <span className="text-lg font-semibold tracking-tight">
            RiskWatch<span className="text-muted-foreground">.</span>
          </span>
        </div>

        <nav className="flex-1 space-y-8 overflow-y-auto p-4">
          {filteredNavigation.map((group) => (
            <div key={group.label}>
              <p className="mb-3 px-3 text-[10px] font-semibold tracking-widest text-muted-foreground">
                {group.label}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === "/"}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex h-10 items-center rounded-md px-3 text-sm transition-colors ${
                        isActive
                          ? "bg-muted font-medium text-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`
                    }
                  >
                    {item.name}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-border p-4">
          <p className="text-xs text-muted-foreground">
            RiskWatch v1.0.0
          </p>
        </div>
      </aside>
    </>
  );
}