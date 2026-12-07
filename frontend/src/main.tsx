import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AdminLayout } from "./components/AdminLayout";
import { LoginPage } from "./pages/LoginPage";
import { AcceptInvitePage } from "./pages/AcceptInvitePage";
import { AcceptTenantInvitePage } from "./pages/AcceptTenantInvitePage";
import { AcceptSuperadminInvitePage } from "./pages/AcceptSuperadminInvitePage";
import { TenantsPage } from "./pages/admin/TenantsPage";
import { TenantDetailPage } from "./pages/admin/TenantDetailPage";
import { HomeGuidesPage } from "./pages/admin/HomeGuidesPage";
import { ScheduleTemplatesPage } from "./pages/shared/ScheduleTemplatesPage";
import { AacTemplatesPage } from "./pages/shared/AacTemplatesPage";
import { TaxonomyPage } from "./pages/admin/TaxonomyPage";
import { PocReviewPage } from "./pages/admin/PocReviewPage";
import { SuperadminsPage } from "./pages/admin/SuperadminsPage";
import { AccountPage } from "./pages/admin/AccountPage";
import { BetaInterestsPage } from "./pages/admin/BetaInterestsPage";
import { ContactSubmissionsPage } from "./pages/admin/ContactSubmissionsPage";
import { DisciplinesPage } from "./pages/tenant/DisciplinesPage";
import { TherapistsPage } from "./pages/tenant/TherapistsPage";
import { TherapistDetailPage } from "./pages/tenant/TherapistDetailPage";
import { KidsPage } from "./pages/tenant/KidsPage";
import { KidDetailPage } from "./pages/tenant/KidDetailPage";
import { ParentsPage } from "./pages/tenant/ParentsPage";
import { ParentDetailPage } from "./pages/tenant/ParentDetailPage";
import { LogSessionPage } from "./pages/tenant/LogSessionPage";
import { TenantProfilePage } from "./pages/tenant/TenantProfilePage";
import { AccountPage as TenantAccountPage } from "./pages/tenant/AccountPage";
import { ManualPage } from "./pages/ManualPage";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/invite/:token" element={<AcceptInvitePage />} />
          <Route path="/tenant-signup/:token" element={<AcceptTenantInvitePage />} />
          <Route path="/superadmin-signup/:token" element={<AcceptSuperadminInvitePage />} />

          <Route element={<ProtectedRoute allow={["SUPERADMIN"]} />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin/tenants" element={<TenantsPage />} />
              <Route path="/admin/tenants/:tenantId" element={<TenantDetailPage />} />
              <Route path="/admin/taxonomy" element={<TaxonomyPage />} />
              <Route path="/admin/home-guides" element={<HomeGuidesPage />} />
              <Route path="/admin/schedule-templates" element={<ScheduleTemplatesPage />} />
              <Route path="/admin/aac-templates" element={<AacTemplatesPage />} />
              <Route path="/admin/poc-review" element={<PocReviewPage />} />
              <Route path="/admin/superadmins" element={<SuperadminsPage />} />
              <Route path="/admin/account" element={<AccountPage />} />
              <Route path="/admin/beta-interests" element={<BetaInterestsPage />} />
              <Route path="/admin/contact-submissions" element={<ContactSubmissionsPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allow={["TENANT_ADMIN"]} />}>
            <Route element={<AdminLayout />}>
              <Route path="/tenant/profile" element={<TenantProfilePage />} />
              <Route path="/tenant/therapists/:therapistId" element={<TherapistDetailPage />} />
            </Route>
          </Route>

          {/* Staff/roster management -- Therapist is deliberately excluded (can't add another
              therapist or manage households), Viewer keeps read-only access. */}
          <Route element={<ProtectedRoute allow={["TENANT_ADMIN", "VIEWER"]} />}>
            <Route element={<AdminLayout />}>
              <Route path="/tenant/therapists" element={<TherapistsPage />} />
              <Route path="/tenant/parents" element={<ParentsPage />} />
              <Route path="/tenant/parents/:parentId" element={<ParentDetailPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allow={["TENANT_ADMIN", "THERAPIST", "VIEWER"]} />}>
            <Route element={<AdminLayout />}>
              <Route path="/tenant/disciplines" element={<DisciplinesPage />} />
              <Route path="/tenant/log" element={<LogSessionPage />} />
              <Route path="/tenant/kids" element={<KidsPage />} />
              <Route path="/tenant/kids/:kidId" element={<KidDetailPage />} />
              <Route path="/tenant/schedule-templates" element={<ScheduleTemplatesPage />} />
              <Route path="/tenant/aac-templates" element={<AacTemplatesPage />} />
              <Route path="/tenant/account" element={<TenantAccountPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allow={["SUPERADMIN"]} />}>
            <Route element={<AdminLayout />}>
              <Route path="/manual" element={<ManualPage />} />
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
