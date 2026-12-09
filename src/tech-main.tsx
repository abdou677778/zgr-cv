import { lazy, Suspense, useEffect, useState } from "react";
import { AdminLogin } from "./components/admin-login";
import { Button } from "./components/ui/button";
import {
  clearAdminSession,
  getAdminSession,
  getCurrentUser,
  subscribeToSessionChanges,
  verifyAdminSession,
  type SessionUser,
} from "./lib/auth-client";
import { loadTechDashboard } from "./lib/tech-dashboard-loader";

const loadWorkspace = () => import("./components/tech-orders-workspace");
const Workspace = lazy(async () => ({ default: (await loadWorkspace()).TechOrdersWorkspace }));
function prepare() {
  // Both requests start together rather than HTML → CV editor → Tech chunk → API.
  void loadWorkspace().catch(() => {});
  if (getCurrentUser()?.role === "admin" && getAdminSession())
    void loadTechDashboard().catch(() => {});
}
export default function TechApplication() {
  const [user, setUser] = useState<SessionUser | null>(getCurrentUser);
  useEffect(() => {
    let active = true;
    let verifiedAt = 0;
    const verify = () => {
      verifiedAt = Date.now();
      void verifyAdminSession().then((value) => {
        if (active) setUser(value);
      });
    };
    const validateWhenActive = () => {
      if (
        document.visibilityState === "visible" &&
        getAdminSession() &&
        Date.now() - verifiedAt > 60000
      )
        verify();
    };
    const unsubscribe = subscribeToSessionChanges((value) => {
      if (active) setUser(value);
    });
    if (getCurrentUser()?.role === "admin") prepare();
    const timer = window.setTimeout(verify, 150);
    window.addEventListener("online", validateWhenActive);
    document.addEventListener("visibilitychange", validateWhenActive);
    return () => {
      active = false;
      window.clearTimeout(timer);
      unsubscribe();
      window.removeEventListener("online", validateWhenActive);
      document.removeEventListener("visibilitychange", validateWhenActive);
    };
  }, []);
  const logout = () => {
    clearAdminSession();
    setUser(null);
  };
  if (!user)
    return (
      <AdminLogin
        techOrdersOnly
        onAuthenticated={(value) => {
          prepare();
          setUser(value);
        }}
      />
    );
  if (user.role !== "admin")
    return (
      <main className="space-y-4 p-6">
        <h1 className="font-bold">ZGR Tech Orders</h1>
        <p>Cet espace financier est réservé aux administrateurs.</p>
        <Button onClick={logout}>Déconnexion</Button>
      </main>
    );
  return (
    <Suspense
      fallback={
        <main className="space-y-3 p-6" role="status">
          <h1 className="text-xl font-bold text-indigo-800">ZGR Tech Orders</h1>
          <p>Ouverture du registre…</p>
          <div aria-hidden="true" className="h-24 animate-pulse rounded-xl bg-indigo-50" />
        </main>
      }
    >
      <Workspace open standalone onOpenChange={logout} />
    </Suspense>
  );
}
