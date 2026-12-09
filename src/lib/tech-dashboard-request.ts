import type { TechDashboard } from "./tech-dashboard-memory";
/** Share only pending GETs, scoped to the exact session. Failures remain retryable. */
export function createTechDashboardLoader(
  readSession: () => string | null,
  fetchDashboard: () => Promise<TechDashboard>,
  save: (session: string, data: TechDashboard) => void,
) {
  let pending: { session: string; promise: Promise<TechDashboard> } | undefined;
  return () => {
    const session = readSession();
    if (!session) return Promise.reject(Error("Session utilisateur absente."));
    if (pending?.session === session) return pending.promise;
    const promise = fetchDashboard().then((data) => {
      if (readSession() !== session) throw Error("La session a changé pendant le chargement.");
      save(session, data);
      return data;
    });
    pending = { session, promise };
    void promise
      .finally(() => {
        if (pending?.promise === promise) pending = undefined;
      })
      .catch(() => {});
    return promise;
  };
}
