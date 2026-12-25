import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

import { AuthenticatedLayout } from '../layouts/AuthenticatedLayout';
import { PublicContainer, PublicLayout } from '../layouts/PublicLayout';
import { ProtectedRoute } from '../../features/auth/components/ProtectedRoute';
import { PublicOnlyRoute } from '../../features/auth/components/PublicOnlyRoute';
import { LoginPage } from '../../features/auth/pages/LoginPage';
import { ProfilePage } from '../../features/auth/pages/ProfilePage';
import { RegisterPage } from '../../features/auth/pages/RegisterPage';
import { UsersPage } from '../../features/users/pages/UsersPage';
import { BrowseEventsPage } from '../../features/events/pages/BrowseEventsPage';
import { EventDetailsPage } from '../../features/events/pages/EventDetailsPage';
import { EventDiscoveryPage } from '../../features/events/pages/EventDiscoveryPage';
import { CreateEventPage } from '../../features/organizer/pages/CreateEventPage';
import { EditEventPage } from '../../features/organizer/pages/EditEventPage';
import { OrganizerDashboardPage } from '../../features/organizer/pages/OrganizerDashboardPage';
import { OrganizerEventsPage } from '../../features/organizer/pages/OrganizerEventsPage';
import { OrganizerTicketsPage } from '../../features/organizer/pages/OrganizerTicketsPage';
import { SystemAdminOperationsPage } from '../../features/admin/pages/SystemAdminOperationsPage';
import { CheckoutPage } from '../../features/purchases/pages/CheckoutPage';
import { MyTicketsPage } from '../../features/tickets/pages/MyTicketsPage';
import { TicketDetailPage } from '../../features/tickets/pages/TicketDetailPage';

// Only door staff need the camera scanner library, so load it on demand.
const DoorStaffCheckInPage = lazy(async () => {
  const page = await import(
    '../../features/checkins/pages/DoorStaffCheckInPage'
  );
  return { default: page.DoorStaffCheckInPage };
});

export function AppRouter() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<EventDiscoveryPage />} />
        <Route element={<PublicContainer />}>
          <Route path="/events" element={<BrowseEventsPage />} />
          <Route path="/events/:slug" element={<EventDetailsPage />} />
        </Route>
      </Route>

      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['attendee']} />}>
        <Route element={<AuthenticatedLayout />}>
          <Route path="/attendee/events" element={<BrowseEventsPage />} />
          <Route path="/attendee/checkout" element={<CheckoutPage />} />
          <Route path="/attendee/tickets" element={<MyTicketsPage />} />
          <Route
            path="/attendee/tickets/:code"
            element={<TicketDetailPage />}
          />
          <Route
            path="/attendee/profile"
            element={<ProfilePage />}
          />
          <Route
            path="/attendee/*"
            element={<Navigate to="/attendee/events" replace />}
          />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['organizer']} />}>
        <Route element={<AuthenticatedLayout />}>
          <Route
            path="/organizer/dashboard"
            element={<OrganizerDashboardPage />}
          />
          <Route
            path="/organizer/events"
            element={<OrganizerEventsPage />}
          />
          <Route
            path="/organizer/events/new"
            element={<CreateEventPage />}
          />
          <Route
            path="/organizer/events/:slug/edit"
            element={<EditEventPage />}
          />
          <Route
            path="/organizer/events/:slug/tickets"
            element={<OrganizerTicketsPage />}
          />
          <Route
            path="/organizer/tickets"
            element={<OrganizerTicketsPage />}
          />
          <Route
            path="/organizer/users"
            element={<UsersPage />}
          />
          <Route
            path="/organizer/operations"
            element={<SystemAdminOperationsPage />}
          />
          <Route
            path="/organizer/profile"
            element={<ProfilePage />}
          />
          <Route
            path="/organizer/*"
            element={<Navigate to="/organizer/dashboard" replace />}
          />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['door_staff']} />}>
        <Route element={<AuthenticatedLayout />}>
          <Route
            path="/door-staff/check-in"
            element={
              <Suspense fallback={<LoadingSpinner />}>
                <DoorStaffCheckInPage />
              </Suspense>
            }
          />
          <Route
            path="/door-staff/profile"
            element={<ProfilePage />}
          />
          <Route
            path="/door-staff/*"
            element={<Navigate to="/door-staff/check-in" replace />}
          />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
