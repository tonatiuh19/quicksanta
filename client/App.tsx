import { lazy, Suspense, useEffect } from "react";
import { lazyImport } from "@/lib/chunkReload";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchEventTypes } from "@/store/slices/catalogSlice";
import Landing from "@/pages/public/Landing";
import Login from "@/pages/auth/Login";
import NotFound from "@/pages/public/NotFound";
import SeoHead from "@/seo/SeoHead";

// Route-level code splitting: public pages stay in the main chunk, portals load on demand.
// lazyImport: a chunk missing after a deploy (stale tab) reloads the page once instead of a blank screen.
const Wizard = lazy(lazyImport(() => import("@/pages/public/Wizard")));
const Legal = lazy(lazyImport(() => import("@/pages/public/Legal")));
const GuidesIndex = lazy(lazyImport(() => import("@/pages/public/Guides").then((m) => ({ default: m.GuidesIndex }))));
const GuidePage = lazy(lazyImport(() => import("@/pages/public/Guides")));
const Join = lazy(lazyImport(() => import("@/pages/public/Join")));
const JoinCode = lazy(lazyImport(() => import("@/pages/public/JoinCode")));
const AppLayout = lazy(lazyImport(() => import("@/pages/app/AppLayout")));
const Dashboard = lazy(lazyImport(() => import("@/pages/app/Dashboard")));
const Events = lazy(lazyImport(() => import("@/pages/app/Events")));
const EventDetail = lazy(lazyImport(() => import("@/pages/app/EventDetail")));
const MyEvents = lazy(lazyImport(() => import("@/pages/app/MyEvents")));
const MyAssignment = lazy(lazyImport(() => import("@/pages/app/MyAssignment")));
const Members = lazy(lazyImport(() => import("@/pages/app/Members")));
const WorkspaceSettings = lazy(lazyImport(() => import("@/pages/app/WorkspaceSettings")));
const Billing = lazy(lazyImport(() => import("@/pages/app/Billing")));
const Profile = lazy(lazyImport(() => import("@/pages/app/Profile")));
const AdminLayout = lazy(lazyImport(() => import("@/pages/admin/AdminLayout")));
const Overview = lazy(lazyImport(() => import("@/pages/admin/Overview")));
const Tenants = lazy(lazyImport(() => import("@/pages/admin/Tenants")));
const Users = lazy(lazyImport(() => import("@/pages/admin/Users")));
const AdminEvents = lazy(lazyImport(() => import("@/pages/admin/Events")));
const Payments = lazy(lazyImport(() => import("@/pages/admin/Payments")));
const Emails = lazy(lazyImport(() => import("@/pages/admin/Emails")));
const Leads = lazy(lazyImport(() => import("@/pages/admin/Leads")));
const EmailGallery = lazy(lazyImport(() => import("@/pages/admin/EmailGallery")));
const Audit = lazy(lazyImport(() => import("@/pages/admin/Audit")));
const Catalog = lazy(lazyImport(() => import("@/pages/admin/Catalog")));
const AdminSettings = lazy(lazyImport(() => import("@/pages/admin/Settings")));

export function AppRoutes() {
  const dispatch = useAppDispatch();
  const loaded = useAppSelector((s) => s.catalog.loaded);
  useEffect(() => {
    if (!loaded) void dispatch(fetchEventTypes());
  }, [loaded, dispatch]);

  return (
    <Suspense fallback={<div className="portal-shell-loading"><span className="qs-spinner" aria-hidden /></div>}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/start" element={<Wizard />} />
        <Route path="/join/:token" element={<Join />} />
        <Route path="/join" element={<JoinCode />} />
        <Route path="/j/:code" element={<JoinCode />} />
        <Route path="/privacy" element={<Legal doc="privacy" />} />
        <Route path="/terms" element={<Legal doc="terms" />} />
        <Route path="/guides" element={<GuidesIndex />} />
        <Route path="/guides/:slug" element={<GuidePage />} />
        <Route path="/app" element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="events" element={<Events />} />
          <Route path="events/:id" element={<EventDetail />} />
          <Route path="my" element={<MyEvents />} />
          <Route path="my/:publicId" element={<MyAssignment />} />
          <Route path="members" element={<Members />} />
          <Route path="billing" element={<Billing />} />
          <Route path="settings" element={<WorkspaceSettings />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Overview />} />
          <Route path="tenants" element={<Tenants />} />
          <Route path="users" element={<Users />} />
          <Route path="events" element={<AdminEvents />} />
          <Route path="payments" element={<Payments />} />
          <Route path="leads" element={<Leads />} />
          <Route path="emails" element={<Emails />} />
          <Route path="email-gallery" element={<EmailGallery />} />
          <Route path="audit" element={<Audit />} />
          <Route path="catalog" element={<Catalog />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SeoHead />
      <AppRoutes />
    </BrowserRouter>
  );
}
