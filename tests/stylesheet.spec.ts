// @vitest-environment node
/**
 * The stylesheet react-ecosphere ships is vue-ecosphere's, copied from the pinned devDependency at
 * build. These cases check that the pinned sheet has the rules this package's markup relies on.
 * Ported from vue-ecosphere's tests/layout-css.spec.ts and tests/a11y-markup.spec.ts (1.6.0).
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const css = readFileSync(join(dirname(require.resolve("vue-ecosphere/package.json")), "dist/ecosphere.css"), "utf8");
const rule = (selector: string) =>
	css.match(new RegExp("(?:^|\\})\\s*" + selector.replace(/[.:-]/g, "\\$&") + "\\{([^}]*)\\}", "m"))?.[1]?.replace(/\s+/g, " ") ?? "";

describe("select menu width", () => {
	it("grows to fit its options, never narrower than the field, never past 360px or the screen", () => {
		// A field-wide menu cut long labels short (a currency code squeezed by its name).
		const select = rule(".menu--select");
		expect(select).toContain("width:max-content");
		expect(select).toContain("min-width:max(100%,180px)");
		expect(select).toContain("max-width:min(360px,calc(100vw - 20px))");
	});
});

describe("task row title", () => {
	it("shrinks and wraps in a narrow column, so the actions stay clear of it (vue-ecosphere 1.8.0)", () => {
		const title = rule(".taskrow__t");
		expect(title).toContain("flex:0 1 auto");
		expect(title).toContain("min-width:0");
		expect(title).toContain("overflow-wrap:anywhere");
		expect(rule(".taskrow__b")).toContain("min-width:0");
		expect(rule(".taskrow__act")).toContain("flex:0 0 auto");
	});
});

describe("card hierarchy (vue-ecosphere 1.9.0)", () => {
	it("spaces an eyebrow from the title under it, and styles the subtitle as a muted caption line", () => {
		expect(css).toContain(".card__head .eyebrow + .card-title{margin-top:6px}");
		expect(rule(".card__sub")).toBe("margin:4px 0 0;font:var(--text-caption);color:var(--text-muted)");
	});

	it("keeps a head inside a card body flush however deep it sits, except a nested card's own head", () => {
		// EcoStat wraps its head in a div, so the direct-child rule left it padded twice.
		expect(css).toContain(".chart > .card__head,.card__body > .card__head,.card__body :not(.card) > .card__head{padding:0}");
	});

	it("makes an empty state in a card body or a data table compact", () => {
		expect(rule(".card__body .empty,.dtable .empty")).toBe("padding:40px 20px 32px");
		expect(rule(".card__body .empty__ico,.dtable .empty__ico")).toContain("width:72px;height:72px");
		expect(rule(".card__body .empty__t,.dtable .empty__t")).toContain("font-size:18px");
	});

	it("wraps a table cell's name and secondary line", () => {
		expect(rule(".table__s")).toContain("white-space:normal");
		expect(rule(".table__t")).toContain("white-space:normal");
	});

	it("gives a list of rows in a narrow container the narrow layouts", () => {
		expect(rule(".listrows")).toContain("container:listrows / inline-size");
		expect(rule(".split .listrows")).toContain("container-type:normal");
		const at = styleRules(css);
		const inContainer = (q: string) => at.filter((r) => r.at === `@container listrows ${q}`);
		expect(inContainer("(max-width:720px)").some((r) => r.selectors.includes(".listrow__p") && /display:none/.test(r.decls))).toBe(true);
		expect(inContainer("(max-width:520px)").some((r) => r.selectors.includes(".listrow") && /display:grid/.test(r.decls))).toBe(true);
	});
});

describe("card head and table measure (vue-ecosphere 1.12.1, 1.12.3)", () => {
	it("keeps every head action together at the right, centred on the title", () => {
		// space-between put a second action in the middle of the head; the title block now takes the free space.
		expect(css).toMatch(/\.card__head\{display:flex;align-items:center;justify-content:flex-start;gap:12px;/);
		expect(rule(".card__head > :first-child")).toBe("margin-right:auto;min-width:0");
	});

	it("keeps the body's gap between text and a table under it in a card", () => {
		expect(css).toContain(".card__body > * + :is(.tablewrap,.dtable){margin-top:16px}");
	});

	it("never stretches a segmented control", () => {
		expect(rule(".seg")).toContain("width:fit-content");
		expect(rule(".seg")).toContain("max-width:100%");
	});

	it("gives a cell's name and secondary line a measure, so a squeezed table never breaks a short name word by word", () => {
		for (const [sel, cap] of [
			[".table__t", "12em"],
			[".table__s", "14em"],
		]) {
			expect(rule(sel)).toContain("width:max-content");
			expect(rule(sel)).toContain(`max-width:${cap}`);
			expect(rule(sel)).toContain("overflow-wrap:anywhere");
		}
		expect(rule(".table__t")).toContain("display:inline-block");
		expect(rule(".link.table__t")).toBe("display:inline-flex");
	});
});

describe("rows: the title button covers the row", () => {
	it("stretches the button over the row, keeps the other controls above it, and rings the row", () => {
		expect(rule("button.rowitem__n::after")).toContain("position:absolute;inset:0");
		expect(css).toContain("button.listrow__t::after,\nbutton.rowitem__n::after{");
		expect(css).toContain(".listrow :is(a,button,input,select,label):not(.listrow__t)");
		expect(css).toContain(".listrow:has(.listrow__t:focus-visible)");
		expect(css).toContain(".rowitem:has(.rowitem__n:focus-visible)");
	});
});

describe("fill", () => {
	it("lets a filling DataTable's rows scroll inside its frame", () => {
		// `useFillHeight` sets the frame's height; the scroll area takes what the head and footer leave.
		// (EcoTable's `tablewrap--fill` is a hook with no rule: the table grows through its min-height.)
		expect(rule(".dtable--fill>.dtable__scroll")).toContain("flex:1 1 auto;min-height:0;max-height:none");
		expect(css).toContain(".card--fill>.card__body");
	});
});

/** Every style rule of the sheet, with the at-rule it sits in ("" at the top level). */
function styleRules(sheet: string) {
	const out: { at: string; selectors: string[]; decls: string }[] = [];
	const src = sheet.replace(/\/\*[\s\S]*?\*\//g, "");
	const at: string[] = [];
	let head = "";
	for (let i = 0; i < src.length; i++) {
		const ch = src[i];
		if (ch === "{") {
			const h = head.trim();
			head = "";
			if (h.startsWith("@")) at.push(h);
			else {
				const end = src.indexOf("}", i);
				out.push({ at: at.join(" "), selectors: h.split(",").map((x) => x.trim()), decls: src.slice(i + 1, end).replace(/\s+/g, " ") });
				i = end;
			}
		} else if (ch === "}") {
			at.pop();
			head = "";
		} else if (ch === ";") head = "";
		else head += ch;
	}
	return out;
}

describe("touch hit areas (below 1024px)", () => {
	it("places each control's 44px hit area against the control itself", () => {
		// The area is an absolutely positioned ::before as wide as its containing block. On a control
		// that is not a positioning container it lands on an ancestor instead and covers the control's
		// neighbours: every page button of a pager then activates the last one.
		const all = styleRules(css);
		const areas = all.filter((r) => r.selectors.every((x) => x.endsWith("::before")) && /position:absolute/.test(r.decls) && /height:44px/.test(r.decls));
		expect(areas.length).toBeGreaterThan(0);
		const loose: string[] = [];
		for (const area of areas) {
			for (const selector of area.selectors) {
				const control = selector.replace(/::before$/, "");
				const anchored = all.some(
					(r) => (r.at === "" || r.at === area.at) && r.selectors.includes(control) && /(?:^|;)\s*position:(?:relative|absolute|fixed|sticky)/.test(r.decls),
				);
				if (!anchored) loose.push(control);
			}
		}
		expect(loose).toEqual([]);
	});
});

describe("target sizes (WCAG 2.5.8)", () => {
	const px = (decls: string, prop: string) => Number(decls.match(new RegExp(`(?:^|;)\\s*${prop}:(\\d+)px`))?.[1] ?? 0);

	it("gives the number field steppers and the chip clear button 24px or more each way", () => {
		for (const selector of [".stepper__b", ".chip__x"]) {
			const decls = rule(selector);
			expect(px(decls, "width"), `${selector} width`).toBeGreaterThanOrEqual(24);
			expect(px(decls, "height"), `${selector} height`).toBeGreaterThanOrEqual(24);
		}
	});

	it("gives a bare checkbox a hit area of 24px each way", () => {
		// A checkbox in a table's select column has no label to widen its target. The 16px box keeps
		// its size and carries an invisible ::before that reaches 24px; the tick is its ::after.
		const box = rule(".cbox");
		const area = rule(".cbox::before");
		const border = Number(box.match(/(?:^|;)\s*border:(\d+)px/)?.[1] ?? 0);
		const reach = Number(area.match(/(?:^|;)\s*inset:-(\d+)px/)?.[1] ?? 0);
		expect(area).toMatch(/position:absolute/);
		expect(px(box, "width") - 2 * border + 2 * reach, "width").toBeGreaterThanOrEqual(24);
		expect(px(box, "height") - 2 * border + 2 * reach, "height").toBeGreaterThanOrEqual(24);
	});
});

describe("flush card (vue-ecosphere 1.13.0, 1.13.1)", () => {
	it("gives content straight inside a flush body the card's frame and a gap under the head", () => {
		// EcoCard flush renders card__body--flush; a table inside drops its own border and radius.
		expect(css).toContain(".card__body--flush{padding:0}");
		expect(css).toContain(".card__head:has(+ .card__body--flush){padding-bottom:16px}");
		expect(css).toContain(".card__body--flush > :is(.tablewrap,.dtable,.taskrows){border:0;");
	});

	it("insets a timetable legend inside a flush card", () => {
		expect(css).toContain(".card__body--flush .ttwrap + .legend{margin-top:0;padding:0 16px 16px}");
	});
});
