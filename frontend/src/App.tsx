import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import AppLayout from "./components/layout/AppLayout";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import RoleRoute from "./components/auth/RoleRoute";

import Dashboard from "./pages/Dashboard";
import Login from "./pages/auth/Login";
import Placeholder from "./pages/Placeholder";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Routes publiques */}
        <Route path="/login" element={<Login />} />

        <Route
          path="/register"
          element={<Placeholder title="Inscription" />}
        />

        {/* Routes protégées */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>

            {/* Accessibles à tous les utilisateurs connectés */}
            <Route path="/" element={<Dashboard />} />

            <Route
              path="/invoices"
              element={<Placeholder title="Factures" />}
            />

            <Route
              path="/clients"
              element={<Placeholder title="Clients" />}
            />

            <Route
              path="/profile"
              element={<Placeholder title="Mon profil" />}
            />

            {/* Analystes et administrateurs */}
            <Route element={<RoleRoute allowedRoles={["analyste", "admin"]} />}>
              <Route
                path="/import"
                element={<Placeholder title="Import CSV" />}
              />
            </Route>

            {/* Administrateurs uniquement */}
            <Route element={<RoleRoute allowedRoles={["admin"]} />}>
              <Route
                path="/users"
                element={<Placeholder title="Utilisateurs" />}
              />
            </Route>

          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;