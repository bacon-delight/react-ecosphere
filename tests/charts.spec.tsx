import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@testing-library/react";
import { useState } from "react";
import {
	EcoAreaChart,
	EcoBarChart,
	EcoBarList,
	EcoChartTooltip,
	EcoDivergingBarChart,
	EcoDonutChart,
	EcoHeatmap,
	EcoLineChart,
	EcoPieChart,
	EcoRadarChart,
	EcoStepLineChart,
} from "../src/lib";
import { fakeLink } from "./fake-link";
import {
	barWidth,
	bands,
	columnPath,
	donutPath,
	heatCuts,
	heatStep,
	labelledIndices,
	niceSpan,
	niceStep,
	niceTicks,
	placeTooltip,
	prepareSlices,
	sliceAngles,
	smoothPath,
	stepPath,
	thinByDistance,
	thinEvery,
} from "../src/lib/components/charts/utils";

const months = ["Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct"];
const received = [210, 248, 232, 301, 288, 344, 362, 410];
const closed = [38, 44, 41, 52, 58, 66, 61, 71];

const all = (root: ParentNode, sel: string) => Array.from(root.querySelectorAll(sel));
const get = (root: ParentNode, sel: string) => {
	const el = root.querySelector(sel);
	if (!el) throw new Error(`no ${sel}`);
	return el;
};
const texts = (root: ParentNode, sel: string) => all(root, sel).map((e) => e.textContent);
const attr = (root: ParentNode, sel: string, name: string) => get(root, sel).getAttribute(name);

/** Each cubic of a path made of M and C commands, sampled at 41 points (ends included). */
function curves(d: string): { from: { x: number; y: number }; to: { x: number; y: number }; ys: number[]; xs: number[] }[] {
	const out: { from: { x: number; y: number }; to: { x: number; y: number }; ys: number[]; xs: number[] }[] = [];
	let cur = { x: 0, y: 0 };
	for (const [, cmd, args] of d.matchAll(/([MC])([^MC]*)/g)) {
		const n = args.trim().split(/[\s,]+/).map(Number);
		if (cmd === "M") {
			cur = { x: n[0], y: n[1] };
			continue;
		}
		const [x1, y1, x2, y2, x, y] = n;
		const at = (a: number, b: number, c: number, e: number, t: number) =>
			(1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * e;
		const ts = Array.from({ length: 41 }, (_, k) => k / 40);
		out.push({ from: cur, to: { x, y }, xs: ts.map((t) => at(cur.x, x1, x2, x, t)), ys: ts.map((t) => at(cur.y, y1, y2, y, t)) });
		cur = { x, y };
	}
	return out;
}

describe("chart utils", () => {
	it("picks nice steps of 1, 2, 2.5 or 5 × 10ⁿ", () => {
		expect(niceStep(17.75)).toBe(20);
		expect(niceStep(2.2)).toBe(2.5);
		expect(niceStep(4)).toBe(5);
		expect(niceStep(0.7)).toBe(1);
		expect(niceStep(18725)).toBe(20000);
	});

	it("niceTicks gives about four steps from zero to a nice ceiling", () => {
		expect(niceTicks(71)).toEqual({ step: 20, max: 80, ticks: [0, 20, 40, 60, 80] });
		expect(niceTicks(74900).ticks).toEqual([0, 20000, 40000, 60000, 80000]);
		expect(niceTicks(0).ticks).toEqual([0, 1]);
	});

	it("niceSpan shares one step above and below zero", () => {
		expect(niceSpan(19400, 12200)).toEqual({ step: 10000, top: 20000, bottom: 20000 });
		expect(niceSpan(10, 0).bottom).toBe(0);
	});

	it("a bar is 60% of its band and at most 64 units", () => {
		expect(barWidth(110.5)).toBe(64);
		expect(barWidth(106.5)).toBeCloseTo(63.9, 5);
		expect(barWidth(26.33)).toBeCloseTo(15.8, 1);
		expect(barWidth(46.4, 26)).toBe(26);
	});

	it("bands split the plot evenly, one per bar", () => {
		const b = bands(8, 8, 892);
		expect(b.starts).toHaveLength(8);
		expect(b.band).toBeCloseTo(110.5, 5);
		expect(b.centres[0]).toBeCloseTo(63.25, 5);
	});

	it("rounds the data end only", () => {
		expect(columnPath(31.25, 64, 202, 107.8)).toBe(
			"M31.3 202.0V110.8A3.0 3.0 0 0 1 34.3 107.8H92.3A3.0 3.0 0 0 1 95.3 110.8V202.0Z",
		);
	});

	it("thins labels counted back from the latest", () => {
		expect(thinEvery(26.3)).toBe(2);
		expect(thinEvery(110)).toBe(1);
		expect([...labelledIndices(12, 2)].sort((a, b) => a - b)).toEqual([1, 3, 5, 7, 9, 11]);
		expect([...thinByDistance([0, 30, 60, 200], 52)].sort((a, b) => a - b)).toEqual([0, 2, 3]);
	});

	it("smooths without overshooting: each curve stays between its two points (vue-ecosphere 1.9.0)", () => {
		// The Catmull–Rom curve dipped below a run of zeros before a rise, and overshot peaks.
		const series = [
			[0, 0, 0, 0, 5],
			[5, 0, 0, 0, 0],
			[100, 0, 1, 100],
			[210, 248, 232, 301, 288, 344, 362, 410],
			[3, 3, 3],
			[1, 9],
		];
		for (const data of series) {
			const pts = data.map((v, i) => ({ x: 26 + i * 100, y: 200 - v * (data.length > 5 ? 0.4 : 10) }));
			const segs = curves(smoothPath(pts));
			expect(segs).toHaveLength(pts.length - 1);
			segs.forEach((c, i) => {
				expect(c.from).toEqual({ x: Number(pts[i].x.toFixed(1)), y: Number(pts[i].y.toFixed(1)) });
				const lo = Math.min(c.from.y, c.to.y);
				const hi = Math.max(c.from.y, c.to.y);
				for (const y of c.ys) {
					expect(y).toBeGreaterThanOrEqual(lo - 1e-9);
					expect(y).toBeLessThanOrEqual(hi + 1e-9);
				}
				c.xs.slice(1).forEach((x, k) => expect(x).toBeGreaterThanOrEqual(c.xs[k] - 1e-9));
			});
		}
		expect(smoothPath([])).toBe("");
		expect(smoothPath([{ x: 4, y: 8 }])).toBe("M4.0 8.0");
	});

	it("draws the artifact's smoothed curve and step-after path", () => {
		const d = smoothPath([
			{ x: 26, y: 118.9 },
			{ x: 147.1, y: 103.5 },
			{ x: 268.3, y: 110 },
		]);
		// Monotone: the curve is flat where the line turns (the second point).
		expect(d).toBe("M26.0 118.9C66.4 111.2,106.7 103.5,147.1 103.5C187.5 103.5,227.9 106.8,268.3 110.0");
		expect(
			stepPath([
				{ x: 92, y: 144.2 },
				{ x: 224.3, y: 126.1 },
			]),
		).toBe("M92.0,144.2 H224.3 V126.1");
	});

	it("slice angles sum to 360°", () => {
		const a = sliceAngles([38, 24, 19, 12, 7]);
		expect(a[0].start).toBe(0);
		expect(a[a.length - 1].end).toBeCloseTo(360, 9);
		expect(a.reduce((t, s) => t + (s.end - s.start), 0)).toBeCloseTo(360, 9);
	});

	it("groups more than six slices into Other, largest first", () => {
		const s = prepareSlices([1, 9, 2, 8, 3, 7, 4].map((v, i) => ({ label: `c${i}`, value: v })));
		expect(s).toHaveLength(6);
		expect(s[0].value).toBe(9);
		expect(s[5]).toMatchObject({ label: "Other", value: 3, cls: "s6" });
		expect(s.reduce((t, x) => t + (x.end - x.start), 0)).toBeCloseTo(360, 9);
	});

	it("places the tooltip beside the mark and inside the frame", () => {
		const frame = { width: 900, height: 234 };
		const card = { width: 220, height: 120 };
		expect(placeTooltip({ x: 100, y: 100, half: 32 }, frame, card)).toEqual({ left: 140, top: 40 });
		// Crosses the right edge → flips to the left of the mark.
		expect(placeTooltip({ x: 836.8, y: 26, half: 32 }, frame, card).left).toBe(577);
		// Clamped to the top.
		expect(placeTooltip({ x: 100, y: 10 }, frame, card).top).toBe(0);
	});
});

describe("EcoAreaChart", () => {
	it("renders the preview's SVG structure from data", () => {
		const { container: w } = render(<EcoAreaChart labels={months} data={received} unit="requests" width={900} />);
		const svg = get(w, "svg");
		expect([...svg.classList]).toEqual(expect.arrayContaining(["plot", "plot--slot", "s1"]));
		expect(svg.getAttribute("viewBox")).toBe("0 0 900 250");
		expect(all(w, "path.area")).toHaveLength(1);
		expect(all(w, "path.line")).toHaveLength(1);
		expect(all(w, "circle.dot")).toHaveLength(8);
		const xl = all(w, "text.xl");
		expect(xl).toHaveLength(8);
		expect(xl[7].classList.contains("on")).toBe(true);
		expect(xl.slice(0, 7).every((t) => !t.classList.contains("on"))).toBe(true);
		// Monotone smoothing: flat at the turn in Apr, where the preview's curve overshot.
		expect(attr(w, "path.line", "d")).toMatch(/^M26\.0 118\.9C66\.4 111\.2,106\.[78] 103\.5,147\.1 103\.5C/);
		const dot = all(w, "circle.dot")[7];
		expect([dot.getAttribute("cx"), dot.getAttribute("cy")]).toEqual(["874.0", "37.9"]);
		expect(all(w, "text.tiptxt")[0].textContent).toBe("210 requests");
		// The gradient is referenced by a generated id, never hard-coded.
		const id = attr(w, "linearGradient", "id")!;
		expect(attr(w, "path.area", "style")).toMatch(new RegExp(`url\\("?#${id}"?\\)`));
		const hit = all(w, "rect.hit");
		expect(hit).toHaveLength(8);
		expect(hit[0].getAttribute("tabindex")).toBe("0");
		expect(hit[0].getAttribute("role")).toBe("img");
		expect(hit[0].getAttribute("aria-label")).toBe("Mar: 210 requests.");
	});

	it("never draws below the baseline or above the highest point (vue-ecosphere 1.9.0)", () => {
		// [0, 0, 0, 0, 5] dipped under the zero line between the last two zeros.
		const { container: w } = render(<EcoAreaChart labels={["Mon", "Tue", "Wed", "Thu", "Fri"]} data={[0, 0, 0, 0, 5]} width={900} />);
		const base = Number(attr(w, "line.ax", "y1"));
		const peak = Number(all(w, "circle.dot")[4].getAttribute("cy"));
		expect(peak).toBeLessThan(base);
		const ys = curves(attr(w, "path.line", "d")!).flatMap((c) => c.ys);
		expect(Math.max(...ys)).toBeLessThanOrEqual(base + 1e-9);
		expect(Math.min(...ys)).toBeGreaterThanOrEqual(peak - 1e-9);
		expect(attr(w, "path.area", "d")).toContain(attr(w, "path.line", "d")!);
	});

	it("drops the labels in small multiples", () => {
		const { container: w } = render(
			<EcoAreaChart labels={months} data={[22, 19, 17, 18, 15, 13, 12, 11]} small title="Blocked" width={300} />,
		);
		expect(all(w, "text.xl")).toHaveLength(0);
		expect(get(w, "h3.chart__t").textContent).toBe("Blocked");
		expect(w.querySelector(".chart__head")).toBeNull();
	});

	it("shows a point's tipbox on hover and focus, and reports it", () => {
		const onActiveChange = vi.fn();
		const { container: w } = render(<EcoAreaChart labels={months} data={received} width={900} onActiveChange={onActiveChange} />);
		const hits = all(w, "rect.hit");
		fireEvent.pointerEnter(hits[2]);
		expect(all(w, "g.pt")[2].classList.contains("on")).toBe(true);
		expect(all(w, "rect.tipbox")[2].getAttribute("style")).toMatch(/opacity: ?1/);
		fireEvent.pointerLeave(hits[2]);
		expect(all(w, "g.pt.on")).toHaveLength(0);
		fireEvent.focus(hits[5]);
		expect(all(w, "g.pt")[5].classList.contains("on")).toBe(true);
		fireEvent.keyDown(get(w, ".chart__fig"), { key: "Escape" });
		expect(all(w, "g.pt.on")).toHaveLength(0);
		expect(onActiveChange.mock.calls).toEqual([[2], [null], [5], [null]]);
	});
});

describe("EcoBarChart", () => {
	it("draws one bar per label, 64 wide, values on the caps, the latest label on", () => {
		const { container: w } = render(<EcoBarChart labels={months} data={closed} width={900} unit="requests closed" />);
		const bars = all(w, "path.bar");
		expect(bars).toHaveLength(8);
		expect(bars[0].getAttribute("d")).toBe(
			"M31.3 202.0V110.8A3.0 3.0 0 0 1 34.3 107.8H92.3A3.0 3.0 0 0 1 95.3 110.8V202.0Z",
		);
		expect(texts(w, "text.barval")).toEqual(closed.map(String));
		expect(all(w, ".grid")).toHaveLength(0);
		expect(texts(w, "text.xl.on")).toEqual(["Oct"]);
		expect(all(w, "rect.hit")[1].getAttribute("aria-label")).toBe("Apr: 44 requests closed, up 6 on Mar.");
		expect(attr(w, "svg", "role")).toBe("group");
	});

	it("ghost form: a scale, unlabelled caps and a legend from two series", () => {
		const { container: w } = render(
			<EcoBarChart labels={months} data={closed} ghost={[31, 35, 44, 39, 47, 52, 58, 60]} form="ghost" width={900} />,
		);
		expect(texts(w, "text.ytick")).toEqual(["0", "20", "40", "60", "80"]);
		expect(all(w, "line.grid")).toHaveLength(4);
		expect(all(w, "path.ghost")).toHaveLength(8);
		expect(all(w, "text.barval")).toHaveLength(0);
		expect(all(w, ".legend__row")).toHaveLength(2);
	});

	it("stacked: one g per slot, only the top segment rounded, a 2px gap", () => {
		const { container: w } = render(
			<EcoBarChart
				labels={months.slice(0, 2)}
				series={[
					{ name: "Replied", values: [21, 25] },
					{ name: "Awaiting review", values: [12, 13] },
					{ name: "Blocked", values: [5, 6] },
				]}
				width={900}
			/>,
		);
		const pt = all(w, "g.pt")[0];
		expect(all(pt, "g.s1 path.bar, g.s2 path.bar, g.s3 path.bar")).toHaveLength(3);
		expect(attr(pt, "g.s1 path", "d")).not.toContain("A");
		expect(attr(pt, "g.s3 path", "d")).toContain("A");
		expect(all(w, ".legend__row")).toHaveLength(3);
	});

	it("emphasis with a target: s-rest on the others, one value, the target line", () => {
		const { container: w } = render(<EcoBarChart labels={months} data={closed} form="emphasis" target={60} width={900} />);
		expect(all(w, "g.pt.s-rest")).toHaveLength(7);
		expect(texts(w, "text.barval")).toEqual(["71"]);
		expect(attr(w, "line.target", "y1")).toBe("53.3");
		expect(get(w, "text.targetl").textContent).toBe("Target 60");
	});

	it("horizontal: names, values at the end and a vertical zero", () => {
		const { container: w } = render(
			<EcoBarChart labels={["Site reliability", "Platform services"]} data={[31, 27]} form="horizontal" width={554} />,
		);
		expect(texts(w, "text.barname")).toEqual(["Site reliability", "Platform services"]);
		expect(all(w, "text.barval.barval--end")).toHaveLength(2);
		expect(attr(w, "line.ax--strong", "x1")).toBe("132");
	});

	it("opens the ChartTooltip on focus, dims the others, closes on Escape", () => {
		const onActiveChange = vi.fn();
		const { container: w } = render(
			<EcoBarChart
				labels={months}
				data={closed}
				width={900}
				titles={months.map((m) => `${m} 2026`)}
				onActiveChange={onActiveChange}
			/>,
		);
		expect(get(w, ".ctip").hasAttribute("hidden")).toBe(true);
		fireEvent.focus(all(w, "rect.hit")[3]);
		expect(all(w, "g.pt")[3].classList.contains("on")).toBe(true);
		expect(get(w, ".ctip").hasAttribute("hidden")).toBe(false);
		expect(get(w, ".ctip__t").textContent).toBe("Jun 2026");
		expect(get(w, ".ctip__total").textContent).toContain("52");
		expect(get(w, ".ctip__row").textContent).toBe("Change on May 2026+11 (+27%)");
		expect(onActiveChange.mock.calls[0]).toEqual([3]);
		fireEvent.keyDown(get(w, ".chart__fig"), { key: "Escape" });
		expect(get(w, ".ctip").hasAttribute("hidden")).toBe(true);
		expect(all(w, "g.pt.on")).toHaveLength(0);
		expect(onActiveChange.mock.calls).toEqual([[3], [null]]);
	});

	it("follows the pointer, places the card, and closes on Escape anywhere", () => {
		const onActiveChange = vi.fn();
		const { container: w } = render(<EcoBarChart labels={months} data={closed} width={900} onActiveChange={onActiveChange} />);
		const hits = all(w, "rect.hit");
		fireEvent.pointerEnter(hits[1]);
		fireEvent.pointerLeave(hits[1]);
		fireEvent.pointerEnter(hits[6]);
		expect(all(w, "g.pt.on")).toHaveLength(1);
		expect(get(w, ".ctip__t").textContent).toBe("Sep");
		// jsdom has no layout: placed at the clamped corner of a 0×0 frame.
		expect(attr(w, ".ctip", "style")).toMatch(/left: ?0px; ?top: ?0px/);
		act(() => {
			document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
		});
		expect(get(w, ".ctip").hasAttribute("hidden")).toBe(true);
		expect(onActiveChange.mock.calls).toEqual([[1], [null], [6], [null]]);
	});

	it("stacked tooltip lists every series, top segment first; overrides win", () => {
		const { container: w } = render(
			<EcoBarChart
				labels={["Q1"]}
				series={[
					{ name: "A", values: [2] },
					{ name: "B", values: [3], slot: 5 },
				]}
				valueFormat={(v) => `$${v}`}
				pointLabel={() => "Custom label"}
				width={400}
			/>,
		);
		const hit = get(w, "rect.hit");
		expect(hit.getAttribute("aria-label")).toBe("Custom label");
		fireEvent.focus(hit);
		expect(texts(w, ".ctip__label")).toEqual(["B", "A"]);
		expect(all(w, ".ctip__row.s5 .legend__sw")).toHaveLength(1);
		expect(get(w, ".ctip__total").textContent).toBe("$5total");

		const { container: v } = render(
			<EcoBarChart labels={["Q1"]} data={[4]} width={400} tooltip={() => ({ title: "Own card", note: "Hi" })} />,
		);
		fireEvent.focus(get(v, "rect.hit"));
		expect(get(v, ".ctip__t").textContent).toBe("Own card");
		expect(get(v, ".ctip__note").textContent).toBe("Hi");
	});

	it("shows chart__empty when there is no data", () => {
		const { container: w } = render(
			<EcoBarChart labels={[]} data={[]} title="Revenue" emptyTitle="No revenue recorded yet" />,
		);
		expect(w.querySelector("svg")).toBeNull();
		expect(get(w, ".chart__empty").textContent).toContain("No revenue recorded yet");
		expect(get(w, ".chart__t").textContent).toBe("Revenue");
	});

	it("renders head, actions and footer, and passes attributes to the root", () => {
		const { container: w } = render(
			<EcoBarChart
				labels={months}
				data={closed}
				title="Ignored by head"
				head={<p className="eyebrow">Mine</p>}
				footer={<p className="caption">Foot</p>}
				className="extra"
				data-x="1"
			/>,
		);
		const root = get(w, "div.chart");
		expect(root.className).toBe("chart extra");
		expect(root.getAttribute("data-x")).toBe("1");
		expect(w.querySelector(".chart__t")).toBeNull();
		expect(get(w, ".eyebrow").textContent).toBe("Mine");
		expect(root.lastElementChild?.textContent).toBe("Foot");

		const { container: v } = render(<EcoBarChart labels={months} data={closed} actions={<button type="button">Table</button>} />);
		expect(get(v, ".chart__head button").textContent).toBe("Table");
	});
});

describe("EcoLineChart", () => {
	const series = [
		{ name: "Replied", values: [35, 41, 38, 51, 55, 64, 62, 78] },
		{ name: "Awaiting review", values: [30, 28, 33, 31, 36, 34, 38, 41] },
		{ name: "Blocked", values: [18, 22, 16, 19, 14, 12, 15, 11] },
	];
	it("draws a line, an end dot and an end label per series, with a legend", () => {
		const { container: w } = render(<EcoLineChart labels={months} series={series} width={640} />);
		expect(all(w, "polyline.mk-line")).toHaveLength(3);
		expect(texts(w, "text.mk-val--end")).toEqual(["78", "41", "11"]);
		expect(all(w, ".legend__row .legend__key")).toHaveLength(3);
		expect(all(w, "rect.mk-hit")).toHaveLength(8);
	});

	it("emphasis greys the context and drops its labels", () => {
		const { container: w } = render(<EcoLineChart labels={months} series={series} emphasis="Blocked" width={640} />);
		expect(all(w, 'g[style*="text-disabled"]')).toHaveLength(2);
		expect(texts(w, "text.mk-val--end")).toEqual(["11"]);
	});

	it("splits a line at a gap and says 'no data' in the hit label", () => {
		const { container: w } = render(
			<EcoLineChart labels={["A", "B", "C", "D"]} series={[{ name: "X", values: [1, null, 3, 4] }]} width={640} />,
		);
		expect(all(w, "polyline.mk-line")).toHaveLength(2);
		expect(all(w, "rect.mk-hit")[1].getAttribute("aria-label")).toBe("B: X no data.");
	});

	it("focusing a period lists every series and marks its points", () => {
		const onActiveChange = vi.fn();
		const { container: w } = render(
			<EcoLineChart labels={months} series={series} width={640} onActiveChange={onActiveChange} />,
		);
		expect(all(w, "circle.mk-dot")).toHaveLength(3);
		fireEvent.focus(all(w, "rect.mk-hit")[2]);
		expect(all(w, "g.pt")[2].classList.contains("on")).toBe(true);
		expect(all(w, "circle.mk-dot")).toHaveLength(6);
		expect(texts(w, ".ctip__label")).toEqual(["Replied", "Awaiting review", "Blocked"]);
		expect(all(w, ".ctip__row .legend__key")).toHaveLength(3);
		fireEvent.blur(all(w, "rect.mk-hit")[2]);
		expect(get(w, ".ctip").hasAttribute("hidden")).toBe(true);
		expect(onActiveChange.mock.calls).toEqual([[2], [null]]);
	});
});

describe("EcoPieChart and EcoDonutChart", () => {
	const data = [
		{ label: "Replied", value: 38 },
		{ label: "Awaiting review", value: 24 },
		{ label: "Closed", value: 19 },
		{ label: "Blocked", value: 12 },
		{ label: "Draft", value: 7 },
	];
	it("pie: the preview's first wedge, a legend with percentages", () => {
		const { container: w } = render(<EcoPieChart data={data} />);
		const paths = all(w, "path.pie__s");
		expect(paths).toHaveLength(5);
		expect(paths[0].getAttribute("d")).toBe("M110.00 110.00L110.00 6.00A104.00 104.00 0 0 1 181.19 185.81Z");
		expect(texts(w, ".legend__n")).toEqual(["38%", "24%", "19%", "12%", "7%"]);
		expect(attr(w, "svg", "role")).toBe("img");
		expect(attr(w, "svg", "aria-label")).toBe(
			"Pie chart: Replied: 38 (38%), Awaiting review: 24 (24%), Closed: 19 (19%), Blocked: 12 (12%), Draft: 7 (7%).",
		);
	});

	it("donut: ring segments and the total in the middle", () => {
		const { container: w } = render(<EcoDonutChart data={data} centerLabel="Requests" />);
		expect(all(w, "path.pie__s")[0].getAttribute("d")).toBe(
			"M110.00 6.00A104.00 104.00 0 0 1 181.19 185.81L156.55 159.57A68.00 68.00 0 0 0 110.00 42.00Z",
		);
		expect(get(w, "text.donut__n").textContent).toBe("100");
		expect(get(w, "text.donut__l").textContent).toBe("Requests");
		expect(attr(w, "svg", "aria-label")).toMatch(/^Donut chart: 100 requests\. Replied: 38 \(38%\)/);
	});

	it("donut: a full ring is two whole circles with no radial edge (vue-ecosphere 1.10.1)", () => {
		const d = donutPath(110, 110, 104, 68, 0, 360);
		expect(d).not.toContain("L");
		expect(d.match(/M/g)).toHaveLength(2);
		expect(d.match(/Z/g)).toHaveLength(2);
		const { container: w } = render(<EcoDonutChart data={[{ label: "Active", value: 1 }]} />);
		expect(all(w, "path.pie__s")).toHaveLength(1);
		expect(all(w, "path.pie__s")[0].getAttribute("d")).not.toContain("L");
	});

	it("empty data shows chart__empty", () => {
		const { container: w } = render(<EcoDonutChart data={[]} />);
		expect(w.querySelector(".chart__empty")).not.toBeNull();
	});
});

describe("EcoRadarChart", () => {
	it("draws four rings, a spoke and label per axis, an outline and wash per series", () => {
		const { container: w } = render(
			<EcoRadarChart
				axes={["Speed", "Accuracy", "Coverage", "Cost", "Support", "Uptime"]}
				series={[
					{ name: "This quarter", values: [82, 74, 62, 58, 88, 92] },
					{ name: "Last quarter", values: [66, 70, 50, 64, 72, 84] },
				]}
			/>,
		);
		expect(all(w, "polygon.radar__web")).toHaveLength(4);
		expect(all(w, "line.radar__spoke")).toHaveLength(6);
		const t = all(w, "text.radar__t")[0];
		expect([t.getAttribute("x"), t.getAttribute("y")]).toEqual(["130.0", "24.0"]);
		expect(all(w, "polygon.radar__area")).toHaveLength(2);
		expect(all(w, ".legend__row")).toHaveLength(2);
	});
});

describe("EcoStepLineChart", () => {
	const points = [
		{ date: "2021-03-01", value: 10.8 },
		{ date: "2022-01-01", value: 11.4 },
		{ date: "2023-04-01", value: 12.1 },
		{ date: "2023-11-01", value: 11.6 },
	];
	it("steps after each change, hollow markers, labels below on a fall", () => {
		const { container: w } = render(
			<EcoStepLineChart width={900} unit="per unit" valueFormat={(v) => `$${v.toFixed(2)}`} points={points} />,
		);
		expect(attr(w, "path.mk-line", "d")).toMatch(/^M92\.0,\d+\.\d H\d+\.\d V/);
		const dots = all(w, "circle.mk-dot--hollow");
		expect(dots).toHaveLength(4);
		const vals = all(w, "text.mk-val");
		expect(Number(vals[3].getAttribute("y"))).toBeCloseTo(Number(dots[3].getAttribute("cy")) + 20, 1);
		expect(all(w, "rect.mk-hit")[1].getAttribute("aria-label")).toBe(
			"From 1 January 2022: $11.40 per unit, up $0.60 from $10.80.",
		);
		expect(all(w, "text.ax__t--x")[0].textContent).toBe("Mar 2021");
	});

	it("the tooltip gives the change and how long the value held", () => {
		const onActiveChange = vi.fn();
		const { container: w } = render(
			<EcoStepLineChart width={900} valueFormat={(v) => `$${v.toFixed(2)}`} points={points} onActiveChange={onActiveChange} />,
		);
		const hits = all(w, "rect.mk-hit");
		fireEvent.focus(hits[3]);
		expect(get(w, ".ctip__t").textContent).toBe("From 1 November 2023");
		expect(get(w, ".ctip__n").textContent).toBe("−$0.50 (−4.1%)");
		expect(get(w, ".ctip__note").textContent).toBe("Current price");
		expect(hits[3].getAttribute("aria-label")).toMatch(/Current price\.$/);
		fireEvent.focus(hits[0]);
		expect(get(w, ".ctip__n").textContent).toBe("First price");
		expect(get(w, ".ctip__note").textContent).toBe("Held until 1 January 2022");
		expect(all(w, "g.s1 > g.on")).toHaveLength(1);
		expect(onActiveChange.mock.calls).toEqual([[3], [0]]);
	});

	it("spaces by version without dates", () => {
		const { container: w } = render(<EcoStepLineChart width={900} points={[{ value: 8 }, { value: 9 }]} />);
		expect(texts(w, "text.ax__t--x")).toEqual(["v1", "v2"]);
		expect(texts(w, "text.ax__lbl")).toEqual(["Version"]);
		fireEvent.focus(all(w, "rect.mk-hit")[0]);
		expect(get(w, ".ctip__note").textContent).toBe("Held until version 2");
	});
});

describe("EcoDivergingBarChart", () => {
	it("signed ticks, s1 above and s6 below, a 3px stub and the zero line last", () => {
		const { container: w } = render(
			<EcoDivergingBarChart
				width={900}
				valueFormat={(v) => `$${v.toLocaleString("en-US")}`}
				tickFormat={(v) => `$${v / 1000}k`}
				data={[
					{ label: "May", year: 2025, over: 4200, under: 1800 },
					{ label: "Dec", year: 2025, over: 15800, under: 600 },
					{ label: "Jan", year: 2026, over: 19400, under: 12200 },
				]}
			/>,
		);
		expect(texts(w, "text.ytick")).toEqual(["−$20k", "−$10k", "0", "+$10k", "+$20k"]);
		expect(all(w, "path.bar.s1")).toHaveLength(3);
		expect(all(w, "path.bar.s6")).toHaveLength(3);
		expect(all(w, "path.bar.s6")[1].getAttribute("d")).toContain("110.0H");
		const svgKids = get(w, "svg").children;
		expect(svgKids[svgKids.length - 1].getAttribute("class")).toBe("zero");
		expect(texts(w, "text.xl--yr")).toEqual(["2025", "2026"]);
		expect(all(w, "rect.hit")[1].getAttribute("aria-label")).toBe("Dec 2025: $15,800 over budget, $600 under budget.");
	});

	it("names both sides in the legend first and in the tooltip", () => {
		const { container: w } = render(
			<EcoDivergingBarChart width={900} data={[{ label: "May", over: 0, under: 5 }]} overLabel="Ahead" underLabel="Behind" />,
		);
		const root = get(w, "div.chart");
		expect(get(root, ":scope > div > .legend").textContent).toContain("Ahead, above the line");
		fireEvent.focus(get(w, "rect.hit"));
		expect(texts(w, ".ctip__n")).toEqual(["0", "−5"]);
		expect(all(w, ".ctip__row.s1, .ctip__row.s6")).toHaveLength(2);
	});
});

describe("EcoBarList", () => {
	const items = [
		{ name: "Kitchenware", detail: "412 products · 18,240 orders", value: 1.84, display: "$1.84M", share: "38.2%" },
		{ name: "Outdoor furniture", value: 1.12, display: "$1.12M", share: "23.2%" },
		{ name: "Lighting", value: 0.74, display: "$0.74M", share: "15.4%" },
	];
	it("an ordered list with widths scaled to the largest", () => {
		const { container: w } = render(<EcoBarList items={items} />);
		expect(all(w, "ol.barlist__list > li.barlist__row")).toHaveLength(3);
		expect(all(w, ".bar > span").map((s) => s.getAttribute("style"))).toEqual([
			"width: 100%;",
			"width: 60.9%;",
			"width: 40.2%;",
		]);
	});

	it("top N with Show all (uncontrolled)", () => {
		const onExpandedChange = vi.fn();
		const { container: w } = render(
			<EcoBarList items={items} limit={2} noun="product lines" onExpandedChange={onExpandedChange} />,
		);
		expect(all(w, "li[hidden]")).toHaveLength(1);
		expect(get(w, ".barlist__foot .caption").textContent).toBe("Top 2 of 3 product lines");
		const btn = get(w, "button.link");
		expect(btn.getAttribute("aria-expanded")).toBe("false");
		expect(btn.getAttribute("aria-controls")).toBe(attr(w, "ol", "id"));
		fireEvent.click(btn);
		expect(all(w, "li[hidden]")).toHaveLength(0);
		expect(get(w, "button.link").textContent).toBe("Show top 2");
		expect(get(w, "button.link").getAttribute("aria-expanded")).toBe("true");
		expect(onExpandedChange).toHaveBeenLastCalledWith(true);
	});

	it("is controlled through expanded / onExpandedChange", () => {
		function List() {
			const [open, setOpen] = useState(true);
			return (
				<>
					<EcoBarList items={items} limit={1} expanded={open} onExpandedChange={setOpen} />
					<span data-testid="state">{String(open)}</span>
				</>
			);
		}
		const { container: w, getByTestId } = render(<List />);
		expect(all(w, "li[hidden]")).toHaveLength(0);
		fireEvent.click(get(w, "button.link"));
		expect(getByTestId("state").textContent).toBe("false");
		expect(all(w, "li[hidden]")).toHaveLength(2);
		expect(get(w, "button.link").textContent).toBe("Show all 3");
	});

	it("empty", () => {
		const { container: w } = render(<EcoBarList items={[]} emptyText="No sales recorded." />);
		expect(get(w, ".barlist__empty").textContent).toBe("No sales recorded.");
	});

	describe("item links (href, to, as)", () => {
		const regions = [
			{ name: "North", to: { path: "/regions/north" }, value: 2.1, display: "$2.10M" },
			{ name: "South", href: "#south", value: 1.31, display: "$1.31M" },
			{ name: "East", value: 0.86, display: "$0.86M" },
		];

		it("renders a `to` row through the link component, which navigates in the app", () => {
			const navigate = vi.fn();
			const Link = fakeLink(navigate);
			const { container: w } = render(<EcoBarList as={Link} items={regions} />);
			const a = get(all(w, ".barlist__row")[0], "a.barlist__n");
			expect(a.getAttribute("href")).toBe("/app/regions/north");
			expect(a.textContent).toBe("North");
			fireEvent.click(a);
			expect(navigate).toHaveBeenCalledWith({ path: "/regions/north" });
		});

		it("keeps `href` a plain link and leaves a row with neither unlinked", () => {
			const navigate = vi.fn();
			const Link = fakeLink(navigate);
			const { container: w } = render(<EcoBarList as={Link} items={regions} />);
			const [, south, east] = all(w, ".barlist__row");
			const a = get(south, ".barlist__n");
			expect(a.tagName).toBe("A");
			expect(a.getAttribute("href")).toBe("#south");
			fireEvent.click(a);
			expect(navigate).not.toHaveBeenCalled();
			expect(east.querySelector("a")).toBeNull();
			expect(get(east, ".barlist__n").tagName).toBe("SPAN");
		});

		it("without `as`, a string `to` is a plain link and an object is text", () => {
			const { container: w } = render(
				<EcoBarList items={[{ name: "North", to: "/regions/north", value: 2.1 }, { name: "East", to: { path: "/regions/east" }, value: 1 }]} />,
			);
			const [north, east] = all(w, ".barlist__row");
			expect(get(north, "a.barlist__n").getAttribute("href")).toBe("/regions/north");
			expect(east.querySelector("a")).toBeNull();
		});
	});
});

describe("EcoHeatmap", () => {
	const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
	const hours = Array.from({ length: 24 }, (_, h) => String(h));
	const grid = (fill: (r: number, c: number) => number) => days.map((_, r) => hours.map((_, c) => fill(r, c)));
	/** The step a cell is drawn in, from its `heatmap__cell--<step>` class. */
	const stepOf = (el: Element) => {
		const m = el.className.match(/\bheatmap__cell--(\d)\b/);
		return m ? Number(m[1]) : null;
	};

	it("renders_rows_by_columns: 7 rows × 24 columns render 168 cells", () => {
		const { container: w } = render(
			<EcoHeatmap rows={days} columns={hours} values={grid((r, c) => r + c)} ariaLabel="Requests by hour" />,
		);
		expect(attr(w, "[role='grid']", "aria-label")).toBe("Requests by hour");
		expect(all(w, "[role='row']")).toHaveLength(8);
		expect(all(w, "[role='gridcell'].heatmap__cell")).toHaveLength(168);
		expect(texts(w, "[role='rowheader']")).toEqual(days);
		expect(texts(w, "[role='columnheader']")).toEqual(hours);
	});

	it("zero_cells_use_empty_step: an all-zero grid gives every cell step 0", () => {
		const { container: w } = render(<EcoHeatmap rows={days} columns={hours} values={grid(() => 0)} />);
		const steps = all(w, ".heatmap__cell").map(stepOf);
		expect(steps).toHaveLength(168);
		expect(new Set(steps)).toEqual(new Set([0]));
	});

	it("steps_scale_with_values: [[0, 1, 10, 100]] gives four distinct, non-decreasing steps", () => {
		const { container: w } = render(<EcoHeatmap rows={["Mon"]} columns={["0", "1", "2", "3"]} values={[[0, 1, 10, 100]]} />);
		const steps = all(w, ".heatmap__cell").map(stepOf);
		expect(steps.every((s) => s !== null && s >= 0 && s <= 4)).toBe(true);
		expect(new Set(steps).size).toBe(4);
		expect(steps).toEqual([...(steps as number[])].sort((a, b) => a - b));
		expect(steps[0]).toBe(0);
	});

	it("tied_values_keep_distinct_steps: thirty 1s, five 2s and one 50 take steps 1, 3 and 4", () => {
		const values = [[...Array<number>(30).fill(1), ...Array<number>(5).fill(2), 50]];
		const columns = values[0].map((_, c) => String(c));
		expect(heatCuts(values[0])).toEqual([1.5, 2, 26]);
		const { container: w } = render(<EcoHeatmap rows={["Mon"]} columns={columns} values={values} />);
		const steps = new Map<number, Set<number | null>>();
		all(w, ".heatmap__cell").forEach((c, i) => {
			const v = values[0][i];
			steps.set(v, (steps.get(v) ?? new Set()).add(stepOf(c)));
		});
		expect([...steps]).toEqual([
			[1, new Set([1])],
			[2, new Set([3])],
			[50, new Set([4])],
		]);
		// One distinct value above zero, however many cells hold it, is the strongest step.
		expect(heatStep(7, heatCuts([7, 7, 7]))).toBe(4);
		expect(heatStep(7, heatCuts([0, 7]))).toBe(4);
	});

	it('aria_labels: the cell at Fri, 14 reads "Fri 14: 3 requests"', () => {
		const { container: w } = render(
			<EcoHeatmap
				rows={days}
				columns={hours}
				values={grid((r, c) => (r === 4 && c === 14 ? 3 : 0))}
				format={(v) => v + " requests"}
			/>,
		);
		const cells = all(all(w, ".heatmap__row")[5], "[role='gridcell']");
		expect(cells[14].getAttribute("aria-label")).toBe("Fri 14: 3 requests");
		expect(all(w, "[aria-label='Fri 14: 3 requests']")).toHaveLength(1);
	});

	it("ragged_values_warn_not_throw: a short row warns and renders blank cells", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		try {
			const values = grid(() => 1);
			values[2] = values[2].slice(0, 20);
			const { container: w } = render(<EcoHeatmap rows={days} columns={hours} values={values} />);
			expect(all(w, ".heatmap__cell")).toHaveLength(168);
			expect(warn).toHaveBeenCalled();
			expect(String(warn.mock.calls[0][0])).toMatch(/^\[react-ecosphere\] EcoHeatmap: values should be 7 rows × 24 columns/);
			const wed = all(all(w, ".heatmap__row")[3], ".heatmap__cell");
			expect(wed.slice(20).map(stepOf)).toEqual([null, null, null, null]);
			expect(wed.slice(20).every((c) => c.classList.contains("heatmap__cell--blank"))).toBe(true);
			expect(wed[19].classList.contains("heatmap__cell--blank")).toBe(false);
		} finally {
			warn.mockRestore();
		}
	});

	it("steps are quartiles of the distinct values above zero; the largest is always step 4", () => {
		expect(heatCuts([0, 1, 10, 100])).toEqual([5.5, 10, 55]);
		expect(heatCuts([0, 0])).toEqual([]);
		const cuts = heatCuts([0, 1, 10, 100]);
		expect([0, 1, 10, 100].map((v) => heatStep(v, cuts))).toEqual([0, 1, 3, 4]);
		expect(heatStep(-3, cuts)).toBe(0);
		expect(heatStep(7, heatCuts([7]))).toBe(4);
		const manyCuts = heatCuts(Array.from({ length: 100 }, (_, i) => i + 1));
		expect([1, 25, 26, 50, 51, 75, 76, 100].map((v) => heatStep(v, manyCuts))).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
	});

	it("names the grid's column count, a blank cell 'no data', and warns once per shape", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		try {
			const { container: w, rerender } = render(
				<EcoHeatmap rows={["Mon", "Tue"]} columns={["9", "10", "11"]} values={[[1, 2, 3], [4]]} />,
			);
			expect(attr(w, "[role='grid']", "style")).toContain("--heatmap-cols: 3");
			expect(attr(w, "[role='grid']", "aria-label")).toBe("Heatmap");
			expect(all(w, ".heatmap__cell--blank").map((c) => c.getAttribute("aria-label"))).toEqual([
				"Tue 10: no data",
				"Tue 11: no data",
			]);
			expect(warn).toHaveBeenCalledTimes(1);
			rerender(
				<EcoHeatmap rows={["Mon", "Tue"]} columns={["9", "10", "11"]} values={[[1, 2, 3], [4]]} format={(v) => `${v} requests`} />,
			);
			expect(warn).toHaveBeenCalledTimes(1);
			rerender(<EcoHeatmap rows={["Mon", "Tue"]} columns={["9", "10", "11"]} values={[[1, 2, 3], [4, 5, 6]]} />);
			expect(warn).toHaveBeenCalledTimes(1);
			expect(all(w, ".heatmap__cell--blank")).toHaveLength(0);
		} finally {
			warn.mockRestore();
		}
	});

	it("is one tab stop: the arrow keys, Home and End move focus, and focus opens the tooltip", () => {
		const { container: w } = render(
			<EcoHeatmap rows={["Mon", "Tue"]} columns={["9", "10", "11"]} values={[[0, 2, 3], [4, 5, 6]]} format={(v) => `${v} requests`} />,
		);
		const cells = () => all(w, ".heatmap__cell") as HTMLElement[];
		const tabs = () => cells().map((c) => c.getAttribute("tabindex"));
		expect(tabs()).toEqual(["0", "-1", "-1", "-1", "-1", "-1"]);
		expect(get(w, ".ctip").hasAttribute("hidden")).toBe(true);
		act(() => cells()[0].focus());
		expect(get(w, ".ctip").hasAttribute("hidden")).toBe(false);
		expect(get(w, ".ctip__t").textContent).toBe("Mon 9");
		expect(get(w, ".ctip__total").textContent).toBe("0 requests");
		fireEvent.keyDown(cells()[0], { key: "ArrowRight" });
		expect(document.activeElement).toBe(cells()[1]);
		expect(tabs()).toEqual(["-1", "0", "-1", "-1", "-1", "-1"]);
		expect(get(w, ".ctip__t").textContent).toBe("Mon 10");
		fireEvent.keyDown(cells()[1], { key: "ArrowDown" });
		expect(document.activeElement).toBe(cells()[4]);
		fireEvent.keyDown(cells()[4], { key: "End" });
		expect(document.activeElement).toBe(cells()[5]);
		fireEvent.keyDown(cells()[5], { key: "Home", ctrlKey: true });
		expect(document.activeElement).toBe(cells()[0]);
		fireEvent.keyDown(cells()[0], { key: "ArrowUp" });
		expect(document.activeElement).toBe(cells()[0]);
		act(() => cells()[0].blur());
		expect(get(w, ".ctip").hasAttribute("hidden")).toBe(true);
		fireEvent.pointerEnter(cells()[2]);
		expect(get(w, ".ctip__t").textContent).toBe("Mon 11");
		fireEvent.pointerLeave(cells()[2]);
		expect(get(w, ".ctip").hasAttribute("hidden")).toBe(true);
	});
});

describe("EcoChartTooltip", () => {
	it("renders the ctip card with keyed rows and closes on Escape", () => {
		const onClose = vi.fn();
		const { container: w, unmount } = render(
			<EcoChartTooltip
				open
				title="October 2026"
				total="$74,900"
				unit="total"
				rows={[
					{ label: "Support", value: "$11,600", slot: 3 },
					{ label: "Change", value: "+$3,700" },
				]}
				onClose={onClose}
			/>,
		);
		const tip = get(w, ".ctip");
		expect(tip.getAttribute("aria-hidden")).toBe("true");
		expect(w.querySelector(".ctip__row.s3 .legend__sw")).not.toBeNull();
		expect(all(w, ".ctip__row")[1].querySelector(".legend__sw")).toBeNull();
		document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
		expect(onClose).toHaveBeenCalledTimes(1);
		unmount();
		document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it("listens for Escape only while open and not inline", () => {
		const onClose = vi.fn();
		const { rerender } = render(<EcoChartTooltip title="A" onClose={onClose} />);
		document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
		rerender(<EcoChartTooltip title="A" inline open onClose={onClose} />);
		document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
		expect(onClose).not.toHaveBeenCalled();
	});

	it("is placed beside its anchor, flips at the edge and keeps its place when closed", () => {
		const ui = (open: boolean, x = 40) => (
			<div>
				<EcoChartTooltip open={open} title="June" anchor={{ x, y: 100, half: 10 }} />
			</div>
		);
		const { container: w, rerender } = render(ui(false));
		const frame = w.firstElementChild as HTMLElement;
		const tip = get(w, ".ctip") as HTMLElement;
		expect(tip.getAttribute("style")).toBeNull();
		// Give jsdom a layout: a 400×200 frame and a 100×60 card.
		Object.defineProperty(frame, "clientWidth", { value: 400 });
		Object.defineProperty(frame, "clientHeight", { value: 200 });
		Object.defineProperty(tip, "offsetWidth", { value: 100 });
		Object.defineProperty(tip, "offsetHeight", { value: 60 });
		rerender(ui(true));
		expect([tip.style.left, tip.style.top]).toEqual(["58px", "70px"]);
		rerender(ui(true, 350));
		expect(tip.style.left).toBe("232px");
		rerender(ui(false, 350));
		expect(tip.hasAttribute("hidden")).toBe(true);
		expect(tip.style.left).toBe("232px");
	});
});

describe("chart fixes (1.2.1)", () => {
	it("measures a chart that mounts empty once its figure appears", () => {
		const observed: Element[] = [];
		let cb: ResizeObserverCallback | undefined;
		class RO {
			constructor(c: ResizeObserverCallback) {
				cb = c;
			}
			observe(el: Element) {
				observed.push(el);
			}
			unobserve() {}
			disconnect() {}
		}
		vi.stubGlobal("ResizeObserver", RO);
		try {
			const { container: w, rerender } = render(<EcoLineChart labels={[]} series={[]} />);
			expect(w.querySelector(".chart__fig")).toBeNull();
			rerender(<EcoLineChart labels={["Jan", "Feb"]} series={[{ name: "Leads", values: [1, 2] }]} />);
			const fig = get(w, ".chart__fig");
			expect(observed).toContain(fig);
			act(() => cb!([{ contentRect: { width: 320 } } as ResizeObserverEntry], {} as ResizeObserver));
			expect(attr(w, "svg", "viewBox")).toBe("0 0 320 240");
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it("line chart: a series' title names its own last point, and hovering it draws no second dot", () => {
		const { container: w } = render(
			<EcoLineChart
				labels={["Jan", "Feb", "Mar"]}
				series={[
					{ name: "Leads", values: [1, 2, 3] },
					{ name: "Wins", values: [1, 2] },
				]}
			/>,
		);
		expect(texts(w, "g[aria-hidden='true'] > title")).toEqual(["Leads — Mar 3", "Wins — Feb 2"]);
		fireEvent.pointerEnter(all(w, ".mk-hit")[1]);
		const wins = all(w, "svg > g[aria-hidden='true']").find((g) => g.querySelector("title")?.textContent?.startsWith("Wins"))!;
		expect(all(wins, "circle.mk-dot")).toHaveLength(1);
	});

	it("hit areas are one tab stop, moved with the arrow keys", () => {
		const charts = [
			<EcoLineChart key="l" labels={["Jan", "Feb", "Mar"]} series={[{ name: "Leads", values: [1, 2, 3] }]} />,
			<EcoAreaChart key="a" labels={["Jan", "Feb", "Mar"]} data={[1, 2, 3]} />,
			<EcoBarChart key="b" labels={["Jan", "Feb", "Mar"]} series={[{ name: "Leads", values: [1, 2, 3] }]} />,
			<EcoStepLineChart
				key="s"
				points={[
					{ label: "v1", value: 1 },
					{ label: "v2", value: 2 },
					{ label: "v3", value: 3 },
				]}
			/>,
			<EcoDivergingBarChart
				key="d"
				data={[
					{ label: "Jan", over: 1, under: 2 },
					{ label: "Feb", over: 2, under: 1 },
					{ label: "Mar", over: 3, under: 0 },
				]}
			/>,
		];
		for (const chart of charts) {
			const { container: w, unmount } = render(chart);
			const hits = () => all(w, "rect[tabindex]") as SVGElement[];
			expect(hits().map((h) => h.getAttribute("tabindex"))).toEqual(["0", "-1", "-1"]);
			act(() => hits()[0].focus());
			fireEvent.keyDown(hits()[0], { key: "ArrowRight" });
			expect(document.activeElement).toBe(hits()[1]);
			expect(hits().map((h) => h.getAttribute("tabindex"))).toEqual(["-1", "0", "-1"]);
			fireEvent.keyDown(hits()[1], { key: "End" });
			expect(document.activeElement).toBe(hits()[2]);
			fireEvent.keyDown(hits()[2], { key: "Home" });
			expect(document.activeElement).toBe(hits()[0]);
			unmount();
		}
	});

	it("legend rows with the same label all render, keyed apart", () => {
		const err = vi.spyOn(console, "error").mockImplementation(() => {});
		const { container: w, rerender } = render(
			<EcoLineChart
				labels={["Jan", "Feb"]}
				series={[
					{ name: "North", values: [1, 2] },
					{ name: "North", values: [2, 3] },
					{ name: "South", values: [3, 4] },
				]}
			/>,
		);
		expect(all(w, ".legend__row")).toHaveLength(3);
		rerender(
			<EcoLineChart
				labels={["Jan", "Feb"]}
				series={[
					{ name: "South", values: [3, 4] },
					{ name: "North", values: [1, 5] },
					{ name: "North", values: [2, 6] },
				]}
			/>,
		);
		expect(texts(w, ".legend__n")).toEqual(["4", "5", "6"]);
		expect(err.mock.calls.some((c) => String(c[0]).includes("same key"))).toBe(false);
		err.mockRestore();
	});
});
