import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useSession } from './features/auth/hooks/useSession';
import { LoginPage } from './features/auth/pages/LoginPage';
import { ForbiddenPage } from './features/auth/pages/ForbiddenPage';
import { ProtectedRoute } from './features/auth/components/ProtectedRoute';
import MainLayout from './layouts/MainLayout';
import { EmployeeListPage } from './features/employees/pages/EmployeeListPage';
import { EmployeeDetailsPage } from './features/employees/pages/EmployeeDetailsPage';
import { PositionListPage } from './features/positions/pages/PositionListPage';
import { CompanyListPage } from './features/companies/pages/CompanyListPage';
import { LocationListPage } from './features/locations/pages/LocationListPage';
import { LanguageListPage } from './features/languages/pages/LanguageListPage';
import { UserListPage } from './features/users/pages/UserListPage';
import { ShiftTemplateListPage } from './features/shift-templates/pages/ShiftTemplateListPage';
import { BlackoutDayListPage } from './features/blackout-days/pages/BlackoutDayListPage';
import { SpecialOpeningHoursListPage } from './features/special-opening-hours/pages/SpecialOpeningHoursListPage';
import { ShiftListPage } from './features/shifts/pages/ShiftListPage';
import { DashboardPage } from './features/dashboard/pages/DashboardPage';
import { SettingsPage } from './features/settings/pages/SettingsPage';
import { AvailabilityListPage } from './features/availability/pages/AvailabilityListPage';
import { NotificationsListPage } from './features/notifications/pages/NotificationsListPage';
import { PlanningPage } from './features/planning/pages/PlanningPage';

function App(): React.ReactElement {
  const { restoreSession } = useSession();

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Login without layout */}
        <Route path="/auth/login" element={<LoginPage />} />

        {/* Protected routes with layout */}
        <Route
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<DashboardPage />} />
          <Route path="/companies" element={<CompanyListPage />} />
          <Route path="/locations" element={<LocationListPage />} />
          <Route path="/employees" element={<EmployeeListPage />} />
          <Route path="/employees/:id" element={<EmployeeDetailsPage />} />
          <Route path="/positions" element={<PositionListPage />} />
          <Route path="/users" element={<UserListPage />} />
          <Route path="/languages" element={<LanguageListPage />} />
          <Route path="/shift-templates" element={<ShiftTemplateListPage />} />
          <Route path="/blackout-days" element={<BlackoutDayListPage />} />
          <Route path="/special-opening-hours" element={<SpecialOpeningHoursListPage />} />
          <Route path="/shifts" element={<ShiftListPage />} />
          <Route path="/planning" element={<PlanningPage />} />
          <Route path="/availability" element={<AvailabilityListPage />} />
          <Route path="/notifications" element={<NotificationsListPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        <Route path="/forbidden" element={<ForbiddenPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;