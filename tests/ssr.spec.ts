// @vitest-environment node
/**
 * Every component renders on the server (Next.js, Remix, Astro…): no `document` or `window` during
 * render. Each export is rendered with the React side of each of its parity cases, client-mode
 * cases included (a closed or portalled overlay must still render on the server without throwing).
 */
import { describe, expect, it } from "vitest";
import { CASES } from "./parity/cases";
import { renderReactServer } from "./parity/render";

describe("server rendering", () => {
	it.each(CASES.map((c) => [`${c.component}: ${c.name}`, c] as const))("%s", (_name, c) => {
		expect(typeof renderReactServer(c)).toBe("string");
	});
});
