import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TechClientContactAction } from "../components/tech-client-contact-action";
import { TechClientHistory } from "../components/tech-client-history";
import { groupTechClients } from "./tech-client-groups";
import { clientContactPeriods } from "./tech-contact-status";
import type { TechOrder } from "./tech-orders";
const today = "2026-12-09";
const expired: TechOrder = {
  id: "old",
  revision: 1,
  client: "Client fictif",
  notes: "",
  facebookUrl: "",
  renewalOf: "",
  lines: [
    {
      id: "line",
      serviceId: "demo",
      name: "Service test",
      start: "2026-10-01",
      end: "2026-11-01",
      priceUsd: 10,
      rate: 260,
      saleDzd: 3200,
      invoiceRef: "",
      invoiceUrl: "",
    },
  ],
};
const render = (orders: TechOrder[]) =>
  renderToStaticMarkup(
    createElement(TechClientContactAction, {
      group: groupTechClients(orders, today)[0],
      today,
      onContact: () => {},
    }),
  );
const confirmed = {
  ...expired,
  lines: [
    {
      ...expired.lines[0],
      renewalContact: { start: "2026-10-01", end: "2026-11-01", at: "2026-11-02T10:00:00Z" },
    },
  ],
};
test("Inactive contact button is visible on both surfaces and opening it does not mutate contact or money", () => {
  const before = structuredClone(expired);
  for (const mobile of [true, false]) {
    const html = renderToStaticMarkup(
      createElement(TechClientHistory, {
        group: groupTechClients([expired], today)[0],
        today,
        mobile,
        logo: () => null,
        menu: null,
        onContact: () => {},
      }),
    );
    assert.match(html, /Message de renouvellement pour Client fictif — À contacter/);
    assert.match(html, /<svg/);
    assert.equal((html.match(/Message de renouvellement pour Client fictif/g) || []).length, 1);
  }
  assert.deepEqual(expired, before);
});
test("Only inactive clients with an expired service get the new button", () => {
  const active = {
    ...expired,
    lines: [{ ...expired.lines[0], start: "2026-12-01", end: "2027-01-01" }],
  };
  const future = {
    ...expired,
    lines: [{ ...expired.lines[0], start: "2027-01-01", end: "2027-02-01" }],
  };
  assert.equal(render([active]), "");
  assert.equal(render([future]), "");
  assert.match(render([expired]), /À contacter/);
  assert.match(render([confirmed]), /— Contacté/);
});
test("Renewals and partially contacted clients never inherit a complete contact status", () => {
  const next = {
    ...expired,
    id: "renewal",
    lines: [{ ...expired.lines[0], id: "next", start: "2026-11-01", end: "2026-12-01" }],
  };
  const group = groupTechClients([confirmed, next], today)[0];
  assert.equal(clientContactPeriods(group, today).length, 1);
  assert.equal(clientContactPeriods(group, today)[0].order.id, "renewal");
  assert.match(render([confirmed, next]), /— À contacter/);
  const second = {
    ...expired,
    id: "other",
    lines: [{ ...expired.lines[0], serviceId: "other", id: "other" }],
  };
  assert.match(render([confirmed, second]), /— À contacter/);
  const stale = { ...confirmed, lines: [{ ...confirmed.lines[0], end: "2026-12-01" }] };
  assert.match(render([stale]), /— À contacter/);
});
