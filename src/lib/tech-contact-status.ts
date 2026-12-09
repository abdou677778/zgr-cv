import { groupTechServicePeriods, type TechClientGroup } from "./tech-client-groups";
import { primaryTechPeriod } from "./tech-visible-period";
import { techLineStatus } from "./tech-orders";

/** Current service periods only: an old confirmation never covers a later renewal. */
export function clientContactPeriods(group: TechClientGroup, today: string) {
  if (group.state !== "inactive") return [];
  return groupTechServicePeriods(group.periods)
    .map((service) => primaryTechPeriod(service.periods, today))
    .filter(
      (period): period is TechClientGroup["periods"][number] =>
        !!period && techLineStatus(period.line, today) === "Expiré",
    );
}
