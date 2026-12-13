import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import AppLayout from "../components/layout/AppLayout";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import RoleRoute from "../components/auth/RoleRoute";

import Dashboard from "../pages/dashboard/Dashboard";
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import Clients from "../pages/clients/Clients";
import ClientDetails from "../pages/clients/ClientDetails";
import Invoices from "../pages/invoices/Invoices";
import InvoiceDetails from "../pages/invoices/InvoiceDetails";
import ScoreDetails from "../pages/scores/ScoreDetails";
import Payment from "../pages/payments/Payment";
import Users from "../pages/users/Users";
import Profile from "../pages/Profile";
import ImportInvoices from "../pages/ImportInvoices";
import Models from "../pages/Models";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Routes publiques */}
        <Route path="/login" element={<Login />} />

        <Route
          path="/register"
          element={<Register />}
        />

        {/* Routes protégées */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>

            {/* Tous les rôles */}
            <Route path="/" element={<Dashboard />} />

            <Route
              path="/clients"
              element={<Clients />}
            />

            <Route
              path="/clients/:clientId"
              element={<ClientDetails />}
            />

            <Route
              path="/invoices"
              element={<Invoices />}
            />

            <Route
              path="/invoices/:factureId"
              element={<InvoiceDetails />}
            />

            <Route
              path="/invoices/:factureId/score"
              element={<ScoreDetails />}
            />

            <Route
              path="/profile"
              element={<Profile />}
            />

            {/* Analystes et administrateurs */}
            <Route element={<RoleRoute allowedRoles={["analyste", "admin"]} />}>
              <Route
                path="/import"
                element={<ImportInvoices />}
              />

              <Route
                path="/invoices/:factureId/payment"
                element={<Payment />}
              />
            </Route>

            {/* Administrateurs uniquement */}
            <Route element={<RoleRoute allowedRoles={["admin"]} />}>
              <Route
                path="/users"
                element={<Users />}
              />

              <Route
                path="/models"
                element={<Models />}
              />
            </Route>

          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}