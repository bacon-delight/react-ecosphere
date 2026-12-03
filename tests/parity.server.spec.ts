// @vitest-environment node
/** Vue ↔ React markup parity for every server-mode case, rendered to strings in Node. */
import { describe, expect, it } from "vitest";
import { CASES } from "./parity/cases";
import { normalize } from "./parity/normalize";
import { renderReactServer, renderVueServer } from "./parity/render";

const cases = CASES.filter((c) => (c.mode ?? "server") === "server");

describe("parity (server)", () => {
	it("runs without a DOM", () => {
		expect(typeof document).toBe("undefined");
	});
	it.each(cases.map((c) => [`${c.component}: ${c.name}`, c] as const))("%s", async (_name, c) => {
		const vue = normalize(await renderVueServer(c));
		const react = normalize(renderReactServer(c));
		expect(react).toBe(vue);
	});
});
