// @vitest-environment node
/**
 * API surface: react-ecosphere exports every component and hook vue-ecosphere does (under the
 * same names), except those still listed in tests/pending/<group>.ts; and every component has at
 * least one parity case. Pending entries must be real gaps: a ported name left in a list fails.
 * With RELEASE=1 (the release workflow) every pending list must be empty.
 */
import { describe, expect, it } from "vitest";
import * as vueLib from "vue-ecosphere";
import * as reactLib from "../src/lib";
import { CASES } from "./parity/cases";

const pendingModules = import.meta.glob<{ default: string[] }>("./pending/*.ts", { eager: true });
const PENDING = new Set(Object.values(pendingModules).flatMap((m) => m.default));

/* Vue-only: the plugin object (app.use) and the default export. */
const VUE_ONLY = new Set(["Ecosphere", "default"]);
const vueNames = Object.keys(vueLib).filter((n) => !VUE_ONLY.has(n));
const reactNames = new Set(Object.keys(reactLib));
const isComponent = (n: string) => /^Eco[A-Z]/.test(n);

describe("exports", () => {
	it("matches vue-ecosphere, apart from pending ports", () => {
		const missing = vueNames.filter((n) => !reactNames.has(n) && !PENDING.has(n));
		expect(missing).toEqual([]);
	});

	it("lists only real gaps as pending", () => {
		expect([...PENDING].filter((n) => reactNames.has(n))).toEqual([]);
		expect([...PENDING].filter((n) => !vueNames.includes(n))).toEqual([]);
	});

	it("has a parity case for every component", () => {
		const covered = new Set(CASES.map((c) => c.component));
		expect([...reactNames].filter((n) => isComponent(n) && !covered.has(n))).toEqual([]);
	});

	it.runIf(process.env.RELEASE === "1")("has nothing pending at release", () => {
		expect([...PENDING]).toEqual([]);
	});
});
