/** Vue ↔ React markup parity for client-mode cases: both mounted in jsdom, document.body compared. */
import { describe, expect, it } from "vitest";
import { CASES } from "./parity/cases";
import { normalize } from "./parity/normalize";
import { renderReactClient, renderVueClient } from "./parity/render";

const cases = CASES.filter((c) => c.mode === "client");

describe("parity (client)", () => {
	it("has client cases or none", () => expect(Array.isArray(cases)).toBe(true));
	it.each(cases.map((c) => [`${c.component}: ${c.name}`, c] as const))("%s", async (_name, c) => {
		const vue = normalize(await renderVueClient(c));
		const react = normalize(await renderReactClient(c));
		expect(react).toBe(vue);
	});
});
