import { MessageCircle, MessageCircleCheck } from "lucide-react";
import type { TechClientGroup } from "@/lib/tech-client-groups";
import { techContactAt, type TechOrder } from "@/lib/tech-orders";
import { clientContactPeriods } from "@/lib/tech-contact-status";
export function TechClientContactAction({
  group,
  today,
  onContact,
  disabled = false,
}: {
  group: TechClientGroup;
  today: string;
  onContact: (order: TechOrder, lineIds?: string[]) => void;
  disabled?: boolean;
}) {
  const periods = clientContactPeriods(group, today);
  if (!periods.length) return null;
  const pending = periods.filter((period) => !techContactAt(period.line));
  const target = pending[0] || periods[0];
  const contacted = !pending.length;
  const Icon = contacted ? MessageCircleCheck : MessageCircle;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() =>
        onContact(
          target.order,
          periods.filter((p) => p.order.id === target.order.id).map((p) => p.line.id),
        )
      }
      aria-label={`Message de renouvellement pour ${group.latest.client} — ${contacted ? "Contacté" : "À contacter"}`}
      title={
        contacted
          ? "Contact confirmé pour toutes les dernières périodes expirées. Ouvrir le message et le suivi."
          : `${pending.length} service(s) expiré(s) sans contact confirmé. Préparer le message ; copier ne valide pas le contact.`
      }
      className={`mt-2 inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 disabled:opacity-50 ${contacted ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100" : "border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100"}`}
    >
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span className="text-left">
        Renouvellement{" "}
        <span className="block text-[10px] font-medium">
          {contacted
            ? "Contacté"
            : `À contacter${pending.length > 1 ? ` · ${pending.length} services` : ""}`}
        </span>
      </span>
    </button>
  );
}
