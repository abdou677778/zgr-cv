import { authenticatedFetch, getAdminSession } from "./auth-client";
import { techDashboardMemory, type TechDashboard } from "./tech-dashboard-memory";

import { createTechDashboardLoader } from "./tech-dashboard-request";

export const loadTechDashboard = createTechDashboardLoader(
  getAdminSession,
  async () => {
    const response = await authenticatedFetch("/api/tech-orders", { cache: "no-store" });
    if (response.status === 401 || response.status === 403) techDashboardMemory.clear();
    const data = await response.json();
    if (!response.ok)
      throw Error(data.error || "Le registre cloud n’a pas pu être chargé. Réessayez.");
    return data as TechDashboard;
  },
  (session, data) => techDashboardMemory.put(session, data),
);
