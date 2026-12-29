import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { PublicLayout } from '@/app/layouts/PublicLayout'
import { StaffLayout } from '@/app/layouts/StaffLayout'
import { DemoStoreProvider } from '@/data/mock/DemoStoreContext'
import { CustomerApprovalPage } from '@/features/approval/CustomerApprovalPage'
import { WorkBoardPage } from '@/features/board/WorkBoardPage'
import { BayCalendarPage } from '@/features/calendar/BayCalendarPage'
import { CustomerDetailPage } from '@/features/customers/CustomerDetailPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { IntakeWizardPage } from '@/features/intake/IntakeWizardPage'
import { SettingsPage } from '@/features/organization/SettingsPage'
import { RemindersPage } from '@/features/reminders/RemindersPage'
import { AppointmentRequestPage } from '@/features/storefront/AppointmentRequestPage'
import { StorefrontPage } from '@/features/storefront/StorefrontPage'
import { LiveTrackingPage } from '@/features/tracking/LiveTrackingPage'
import { VehicleDetailPage } from '@/features/vehicles/VehicleDetailPage'
import { WarrantyCardPage } from '@/features/warranty/WarrantyCardPage'
import { WorkOrderDetailPage } from '@/features/work-orders/WorkOrderDetailPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
})

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <DemoStoreProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/app" replace />} />

            {/* Staff Operations Area (Dark Graphite Workshop Theme) */}
            <Route path="/app" element={<StaffLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="board" element={<WorkBoardPage />} />
              <Route path="intake" element={<IntakeWizardPage />} />
              <Route path="calendar" element={<BayCalendarPage />} />
              <Route path="vehicles/:id" element={<VehicleDetailPage />} />
              <Route path="customers/:id" element={<CustomerDetailPage />} />
              <Route path="work-orders/:id" element={<WorkOrderDetailPage />} />
              <Route path="reminders" element={<RemindersPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            {/* Public Storefront (Indexable Studio Page) */}
            <Route element={<PublicLayout noIndex={false} />}>
              <Route path="/s/:slug" element={<StorefrontPage />} />
              <Route path="/s/:slug/request" element={<AppointmentRequestPage />} />
            </Route>

            {/* Protected Tokenized Customer Experiences (Strictly noindex) */}
            <Route element={<PublicLayout noIndex />}>
              <Route path="/a/:token" element={<CustomerApprovalPage />} />
              <Route path="/t/:token" element={<LiveTrackingPage />} />
              <Route path="/w/:token" element={<WarrantyCardPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
        </BrowserRouter>
      </DemoStoreProvider>
    </QueryClientProvider>
  )
}

export default App
