
import { BrowserRouter, Routes, Route } from "react-router-dom";

import AppLayout from "./components/layout/AppLayout";
import Dashboard from "./pages/Dashboard";
import Placeholder from "./pages/Placeholder";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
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
            path="/users"
            element={<Placeholder title="Utilisateurs" />}
          />

          <Route
            path="/import"
            element={<Placeholder title="Import CSV" />}
          />

          <Route
            path="/profile"
            element={<Placeholder title="Mon profil" />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
