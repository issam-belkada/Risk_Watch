
import { NavLink } from "react-router-dom";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const navigation = [
  {
    label: "MENU",
    items: [
      { name: "Dashboard", path: "/" },
      { name: "Factures", path: "/invoices" },
      { name: "Clients", path: "/clients" },
      { name: "Import CSV", path: "/import" },
    ],
  },
  {
    label: "ADMINISTRATION",
    items: [
      { name: "Utilisateurs", path: "/users" },
    ],
  },
  {
    label: "COMPTE",
    items: [
      { name: "Mon profil", path: "/profile" },
    ],
  },
];

export default function Sidebar({ open, onClose }: SidebarProps) {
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
          {navigation.map((group) => (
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
