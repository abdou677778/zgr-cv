export type TechService = {
  id: string;
  revision: number;
  name: string;
  icon: string;
  logo: string;
  priceUsd: number;
  rate: number;
  saleDzd: number;
  months: number;
  catalogVisible?: boolean;
  officialInvoiceAvailable?: boolean;
  websiteUrl?: string;
  features?: string;
};
export type TechLine = {
  renewalContact?: { start: string; end: string; at: string };
  id: string;
  serviceId: string;
  name: string;
  start: string;
  end: string;
  priceUsd: number;
  rate: number;
  saleDzd: number;
  invoiceUrl: string;
  invoiceRef: string;
};
export type TechOrder = {
  paymentStatus?: "paid" | "unpaid";
  id: string;
  revision: number;
  client: string;
  facebookUrl: string;
  notes: string;
  renewalOf: string;
  lines: TechLine[];
  createdAt?: string;
  deletedAt?: string;
};
export const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
export function lineTotals(line: Pick<TechLine, "priceUsd" | "rate" | "saleDzd">) {
  const cost = roundMoney(line.priceUsd * line.rate);
  return { cost, sale: line.saleDzd, margin: roundMoney(line.saleDzd - cost) };
}
export function orderTotals(order: TechOrder) {
  return order.lines.reduce(
    (total, line) => {
      const item = lineTotals(line);
      return {
        cost: roundMoney(total.cost + item.cost),
        sale: roundMoney(total.sale + item.sale),
        margin: roundMoney(total.margin + item.margin),
      };
    },
    { cost: 0, sale: 0, margin: 0 },
  );
}
export function techOrdersTotals(orders: TechOrder[]) {
  return orders.reduce(
    (sum, order) => {
      const item = orderTotals(order);
      return {
        cost: roundMoney(sum.cost + item.cost),
        sale: roundMoney(sum.sale + item.sale),
        margin: roundMoney(sum.margin + item.margin),
      };
    },
    { cost: 0, sale: 0, margin: 0 },
  );
}
const techAlgiersDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Algiers",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const techClientCollator = new Intl.Collator("fr");
export function todayAlgiers() {
  return techAlgiersDateFormatter.format(new Date());
}
export function addTechMonths(value: string, months: number) {
  const date = new Date(`${value}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value ||
    !Number.isInteger(months) ||
    months < 1 ||
    months > 36
  )
    return "";
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, end));
  return date.toISOString().slice(0, 10);
}
export function newTechLine(
  service: TechService,
  start = todayAlgiers(),
  months = service.months,
): TechLine {
  return {
    id: crypto.randomUUID(),
    serviceId: service.id,
    name: service.name,
    start,
    end: addTechMonths(start, months),
    priceUsd: service.priceUsd,
    rate: service.rate,
    saleDzd: service.saleDzd,
    invoiceUrl: "",
    invoiceRef: "",
  };
}
export function techDatePresets(today = todayAlgiers()) {
  const date = new Date(`${today}T00:00:00Z`);
  if (!Number.isFinite(date.getTime())) return [];
  const week = new Date(date);
  week.setUTCDate(week.getUTCDate() + 6);
  const monthEnd = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));
  return [
    { label: "Aujourd’hui", from: today, to: today },
    { label: "7 jours", from: today, to: week.toISOString().slice(0, 10) },
    { label: "Ce mois", from: today.slice(0, 7) + "-01", to: monthEnd.toISOString().slice(0, 10) },
  ];
}
export function renewTechOrder(
  order: TechOrder,
  services: TechService[],
  months: number,
  today = todayAlgiers(),
  startOverride?: string,
): TechOrder {
  return {
    id: crypto.randomUUID(),
    revision: 0,
    client: order.client,
    facebookUrl: order.facebookUrl,
    notes: "",
    renewalOf: order.id,
    lines: order.lines.map((old) => {
      const service = services.find((s) => s.id === old.serviceId);
      const start = startOverride ?? (old.end > today ? old.end : today);
      const factor = service ? months / service.months : 1;
      return {
        ...old,
        renewalContact: undefined,
        id: crypto.randomUUID(),
        start,
        end: addTechMonths(start, months),
        priceUsd: roundMoney((service?.priceUsd ?? old.priceUsd) * factor),
        rate: service?.rate ?? old.rate,
        saleDzd: roundMoney((service?.saleDzd ?? old.saleDzd) * factor),
        invoiceUrl: "",
        invoiceRef: "",
      };
    }),
  };
}
export function techLineStatus(line: TechLine, today = todayAlgiers()) {
  if (today >= line.end) return "Expiré";
  if (today < line.start) return "À venir";
  return (Date.parse(`${line.end}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000 <= 3
    ? "Expire sous 3 jours"
    : "Actif";
}
/** A contact applies only to this subscription period, never to a renewal. */
export function techContactAt(line: TechLine) {
  const contact = line.renewalContact;
  return contact?.start === line.start && contact.end === line.end ? contact.at : undefined;
}
export type TechState = "active" | "ending" | "inactive";
export function techRenewedLineIds(order: TechOrder, orders: TechOrder[], today = todayAlgiers()) {
  return new Set(
    order.lines
      .filter((line) =>
        orders.some(
          (child) =>
            !child.deletedAt &&
            child.renewalOf === order.id &&
            techClientKey(child) === techClientKey(order) &&
            child.lines.some(
              (next) =>
                next.serviceId === line.serviceId &&
                next.start >= line.start &&
                next.start <= today,
            ),
        ),
      )
      .map((line) => line.id),
  );
}
export function techOrderIsRenewalHistory(
  order: TechOrder,
  orders: TechOrder[],
  today = todayAlgiers(),
) {
  return (
    order.lines.length > 0 && techRenewedLineIds(order, orders, today).size === order.lines.length
  );
}
export function techOrderState(
  order: TechOrder,
  today = todayAlgiers(),
  orders: TechOrder[] = [],
): TechState {
  const renewed = techRenewedLineIds(order, orders, today);
  const states = order.lines
    .filter((line) => !renewed.has(line.id))
    .map((line) => techLineStatus(line, today));
  return states.includes("Expire sous 3 jours")
    ? "ending"
    : states.includes("Actif")
      ? "active"
      : "inactive";
}
export const techOrderLabel = (order: Pick<TechOrder, "id">) =>
  `TECH-${order.id.slice(0, 8).toUpperCase()}`;
const normalized = (value: string) =>
  value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("fr");
export const techSearchText = (value: string) =>
  normalized(value)
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي");
export const techMatchesSearch = (value: string, query: string) => {
  const haystack = techSearchText(value);
  return techSearchText(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => haystack.includes(token));
};
/** Do not silently combine matching names with different Facebook contact links. */
export const techClientKey = (order: Pick<TechOrder, "client" | "facebookUrl">) =>
  JSON.stringify([normalized(order.client), order.facebookUrl.trim()]);
export function techClients(orders: TechOrder[]) {
  const entries = new Map<string, TechOrder>();
  for (const order of [...orders].sort((a, b) =>
    (b.createdAt || "").localeCompare(a.createdAt || ""),
  )) {
    const key = techClientKey(order);
    if (!entries.has(key)) entries.set(key, order);
  }
  return [...entries]
    .map(([key, order]) => ({ key, client: order.client, facebookUrl: order.facebookUrl }))
    .sort((a, b) => techClientCollator.compare(a.client, b.client));
}
export type TechFilters = {
  query: string;
  deepSearch: boolean;
  client: string;
  orderId: string;
  state: "" | TechState;
  serviceId: string;
  from: string;
  to: string;
  dateBasis: "start" | "end" | "created";
  sort:
    | "recent"
    | "oldest"
    | "ending"
    | "ending-desc"
    | "client"
    | "client-desc"
    | "sale-desc"
    | "sale-asc";
};
export const emptyTechFilters: TechFilters = {
  query: "",
  deepSearch: false,
  client: "",
  orderId: "",
  state: "",
  serviceId: "",
  from: "",
  to: "",
  dateBasis: "end",
  sort: "recent",
};
export const techSortLabels: Record<TechFilters["sort"], string> = {
  recent: "Plus récentes",
  oldest: "Plus anciennes",
  ending: "Échéance croissante",
  "ending-desc": "Échéance décroissante",
  client: "Client A–Z",
  "client-desc": "Client Z–A",
  "sale-desc": "Montant décroissant",
  "sale-asc": "Montant croissant",
};
export function filterTechOrders(
  orders: TechOrder[],
  filters: TechFilters,
  today = todayAlgiers(),
) {
  if (filters.from && filters.to && filters.from > filters.to) return [];
  const inRange = (date: string) =>
    !!date && (!filters.from || date >= filters.from) && (!filters.to || date <= filters.to);
  return orders
    .filter((order) => {
      if (order.deletedAt) return false;
      if (filters.client && techClientKey(order) !== filters.client) return false;
      if (
        filters.orderId &&
        !normalized(`${order.id} ${techOrderLabel(order)}`).includes(normalized(filters.orderId))
      )
        return false;
      if (
        filters.state &&
        (techOrderIsRenewalHistory(order, orders, today) ||
          techOrderState(order, today, orders) !== filters.state)
      )
        return false;
      const quickSearch = `${order.id} ${techOrderLabel(order)} ${order.client} ${order.facebookUrl} ${order.notes} ${order.lines.map((l) => `${l.name} ${l.invoiceRef}`).join(" ")}`;
      const deepSearch = `${quickSearch} ${order.notes} ${order.paymentStatus || "à renseigner"} ${order.createdAt || ""} ${order.lines.map((l) => `${l.start} ${l.end} ${l.serviceId} ${l.invoiceRef} ${techLineStatus(l, today)}`).join(" ")}`;
      if (
        filters.query &&
        !techMatchesSearch(filters.deepSearch ? deepSearch : quickSearch, filters.query)
      )
        return false;
      const dates = !!(filters.from || filters.to);
      if (dates && filters.dateBasis === "created") {
        const created = new Date(order.createdAt || "");
        if (
          !Number.isFinite(created.getTime()) ||
          !inRange(techAlgiersDateFormatter.format(created))
        )
          return false;
      }
      // Service and period constraints must describe the same subscription line.
      return order.lines.some(
        (line) =>
          (!filters.serviceId || line.serviceId === filters.serviceId) &&
          (!dates ||
            filters.dateBasis === "created" ||
            inRange(filters.dateBasis === "start" ? line.start : line.end)),
      );
    })
    .sort((a, b) => {
      if (filters.sort === "client") return techClientCollator.compare(a.client, b.client);
      if (filters.sort === "client-desc") return techClientCollator.compare(b.client, a.client);
      if (filters.sort === "sale-desc") return orderTotals(b).sale - orderTotals(a).sale;
      if (filters.sort === "sale-asc") return orderTotals(a).sale - orderTotals(b).sale;
      if (filters.sort === "ending" || filters.sort === "ending-desc") {
        const next = (order: TechOrder) =>
          order.lines
            .map((l) => l.end)
            .filter((end) => end > today)
            .sort()[0] || "9999-12-31";
        const first = next(a),
          second = next(b);
        if (first === "9999-12-31") return second === first ? 0 : 1;
        if (second === "9999-12-31") return -1;
        return filters.sort === "ending"
          ? first.localeCompare(second)
          : second.localeCompare(first);
      }
      if (filters.sort === "oldest") return (a.createdAt || "").localeCompare(b.createdAt || "");
      return (b.createdAt || "").localeCompare(a.createdAt || "");
    });
}
export function newTechOrderForClient(
  client: Pick<TechOrder, "client" | "facebookUrl">,
): TechOrder {
  return {
    id: crypto.randomUUID(),
    revision: 0,
    client: client.client,
    facebookUrl: client.facebookUrl,
    notes: "",
    renewalOf: "",
    lines: [],
  };
}
