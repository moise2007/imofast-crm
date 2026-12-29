
import { Routes, Route, Navigate } from "react-router-dom";

// Layout
import AccessGate from "../features/Auth/components/AccessGate";
import AppLayout from "../design-system/Layouts/AppLayout";

// Access
import CodeAccessPage from "../features/Auth/pages/CodeAccessPage";
import AccessPage from "../features/Auth/pages/AuthPage";

// Home
import Home from "../features/Dashboard/pages/Home";

// Gestion commerciale
import ProspectsPage from "../features/prospects/pages/ProspectsPage";
import ProspectDetailsPage from "../features/prospects/pages/DetailsProspectPage";
import PropertiesPage from "../features/properties/pages/PropertiesPage";
import CallsPage from "../features/calls/pages/CallsPage";

// Organisation
import CalendarPage from "../features/calendar/pages/CalendarPage";
import AppointmentsPage from "../features/appointments/pages/AppointmentsPage";
import ObjectivesPage from "../features/objectives/pages/ObjectivesPage";
import CommissionsPage from "../features/commissions/pages/CommissionsPage";

// Administration
import UsersPage from "../features/users/pages/UsersPage";
import SettingsPage from "../features/settings/pages/SettingsPage";
import HomePage from "../features/Home/pages/HomePage";
import WaitApprovedPage from "../features/Auth/pages/WaitApprovedPage";



export default function Router() {
  return (
    <Routes>

      {/* Routes publiques */}
      <Route path="/" element={<HomePage />} />

      <Route path="/auth" element={<AccessPage />} />
      <Route path="/code-access" element={<CodeAccessPage />}/>
      <Route path="/wait-approved" element={<WaitApprovedPage />} />

      {/* Routes internes avec AppLayout */}
      <Route element={<AccessGate><AppLayout /></AccessGate>}>

        {/* Espace principal */}
        <Route path="/dashboard" element={<Home />} />

        {/* Gestion commerciale */}
        <Route path="/prospects" element={<ProspectsPage />} />
        <Route path="/prospects/:id" element={<ProspectDetailsPage />} />
        <Route path="/properties" element={<PropertiesPage />} />
        <Route path="/calls" element={<CallsPage />} />

        {/* Organisation */}
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/appointments" element={<AppointmentsPage />} />
        <Route path="/objectives" element={<ObjectivesPage />} />
        <Route path="/commissions" element={<CommissionsPage />} />

        {/* Administration */}
        <Route path="/users" element={<UsersPage />} />
        <Route path="/settings" element={<SettingsPage />} />

      </Route>

      {/* Route inconnue */}

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>
  );
}
