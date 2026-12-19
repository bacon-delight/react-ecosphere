import { h } from "vue";
import type { ParityCase } from "./types";

const months = ["Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct"];
const titles = ["March", "April", "May", "June", "July", "August", "September", "October"].map((m) => `${m} 2026`);
const closed = [38, 44, 41, 52, 58, 66, 61, 71];
const lastYear = [31, 35, 44, 39, 47, 52, 58, 60];
const received = [210, 248, 232, 301, 288, 344, 362, 410];
const outcomes = [
	{ name: "Replied", values: [21, 25, 23, 30, 34, 39, 36, 42] },
	{ name: "Awaiting review", values: [12, 13, 13, 16, 17, 19, 18, 21] },
	{ name: "Blocked", values: [5, 6, 5, 6, 7, 8, 7, 8] },
];
const year = ["Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct"];
const yearTitles = ["November 2025", "December 2025", "January 2026", "February 2026", ...titles];
const revenue = [
	{ name: "Hardware", values: [31200, 29800, 27400, 30600, 33100, 34800, 32500, 36200, 37900, 35400, 38800, 41200] },
	{ name: "Services", values: [14600, 15200, 13900, 16100, 17400, 16800, 18300, 19100, 18600, 20400, 21300, 22100] },
	{ name: "Support", values: [8200, 8400, 8100, 8900, 9300, 9100, 9800, 10200, 10400, 10600, 11100, 11600] },
];
const usd = (v: number) => `$${v.toLocaleString("en-US")}`;
const usdK = (v: number) => `$${Number((v / 1000).toFixed(1))}k`;
const usd2 = (v: number) => `$${v.toFixed(2)}`;
const teams = ["Site reliability", "Platform services", "Security review", "Analytics", "Finance operations", "Customer support"];
const lines = [
	{ name: "Replied", values: [42, 48, 45, 58, 62, 71, 69, 78] },
	{ name: "Awaiting review", values: [30, 28, 33, 31, 36, 34, 38, 41] },
	{ name: "Blocked", values: [18, 22, 16, 19, 14, 12, 15, 11] },
];
const prices = [
	{ date: "2021-03-01", value: 10.8 },
	{ date: "2022-01-01", value: 11.4 },
	{ date: "2023-04-01", value: 12.1 },
	{ date: "2023-11-01", value: 11.6 },
	{ date: "2024-07-01", value: 12.4 },
	{ date: "2025-02-01", value: 13.2 },
	{ date: "2026-01-01", value: 12.9 },
];
const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const spend = (
	[
		["May", 2025, 4200, 1800], ["Jun", 2025, 0, 7600], ["Jul", 2025, 6800, 2100], ["Aug", 2025, 12400, 0],
		["Sep", 2025, 3100, 5400], ["Oct", 2025, 0, 9800], ["Nov", 2025, 900, 3300], ["Dec", 2025, 15800, 600],
		["Jan", 2026, 8700, 0], ["Feb", 2026, 2400, 4100], ["Mar", 2026, 0, 12200], ["Apr", 2026, 5600, 2800],
		["May", 2026, 19400, 0], ["Jun", 2026, 7300, 1500], ["Jul", 2026, 300, 6900], ["Aug", 2026, 11200, 200],
		["Sep", 2026, 4600, 3800], ["Oct", 2026, 9800, 2600],
	] as [string, number, number, number][]
).map(([label, yr, over, under]) => ({ label, year: yr, over, under, title: `${LONG.find((m) => m.startsWith(label))} ${yr}` }));
const productLines = [
	{ name: "Kitchenware", detail: "412 products · 18,240 orders", value: 1.84, display: "$1.84M", share: "38.2%" },
	{ name: "Outdoor furniture", detail: "96 products · 4,310 orders", value: 1.12, display: "$1.12M", share: "23.2%" },
	{ name: "Lighting", detail: "188 products · 9,870 orders", value: 0.74, display: "$0.74M", share: "15.4%" },
	{ name: "Textiles", detail: "240 products · 11,020 orders", value: 0.52, display: "$0.52M", share: "10.8%" },
	{ name: "Garden tools", detail: "131 products · 5,460 orders", value: 0.31, display: "$0.31M", share: "6.4%" },
	{ name: "Tableware", detail: "88 products · 3,150 orders", value: 0.14, display: "$0.14M", share: "2.9%" },
	{ name: "Storage", detail: "64 products · 2,410 orders", value: 0.08, display: "$0.08M", share: "1.7%" },
];
const slices = [
	{ label: "Replied", value: 38 },
	{ label: "Awaiting review", value: 24 },
	{ label: "Closed", value: 19 },
	{ label: "Blocked", value: 12 },
	{ label: "Draft", value: 7 },
];
const axes = ["Speed", "Accuracy", "Coverage", "Cost", "Support", "Uptime"];
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const hours = Array.from({ length: 24 }, (_, h) => String(h));
const byHour = [0, 0, 0, 0, 0, 0, 2, 9, 36, 84, 114, 122, 96, 104, 120, 110, 76, 42, 24, 16, 10, 6, 2, 1];
const weekByHour = [1, 0.96, 1.04, 0.92, 0.84, 0.24, 0.04].map((d) => byHour.map((v) => Math.round(v * d)));
const requestsText = (v: number) => (v === 1 ? "1 request" : `${v.toLocaleString("en-US")} requests`);
const thisQuarter = { name: "This quarter", values: [82, 74, 64, 58, 88, 92] };
const lastQuarter = { name: "Last quarter", values: [66, 70, 52, 64, 72, 86] };

/* A structured head, as the docs pass it: card__head with an eyebrow and a stat. */
const vueHead = () =>
	h("div", { class: "card__head" }, [
		h("div", [
			h("p", { class: "eyebrow" }, "Requests closed"),
			h("div", { class: "stat__value" }, [h("span", { class: "stat__n" }, "71"), h("span", { class: "stat__delta" }, "16%")]),
		]),
	]);
const reactHead = (
	<div className="card__head">
		<div>
			<p className="eyebrow">Requests closed</p>
			<div className="stat__value">
				<span className="stat__n">71</span>
				<span className="stat__delta">16%</span>
			</div>
		</div>
	</div>
);
const vueToggle = () =>
	h("div", { class: "seg seg--tight", role: "group", "aria-label": "Show as" }, [
		h("button", { class: "on", type: "button", "aria-pressed": "true" }, "Chart"),
		h("button", { type: "button", "aria-pressed": "false" }, "Table"),
	]);
const reactToggle = (
	<div className="seg seg--tight" role="group" aria-label="Show as">
		<button className="on" type="button" aria-pressed="true">
			Chart
		</button>
		<button type="button" aria-pressed="false">
			Table
		</button>
	</div>
);

const areaCases: ParityCase[] = [
	{ name: "basic, titles and unit", component: "EcoAreaChart", props: { labels: months, data: received, titles, unit: "requests", width: 900 } },
	{ name: "measured fallback width", component: "EcoAreaChart", props: { labels: months, data: received, unit: "requests" } },
	{ name: "small multiple, slot 5", component: "EcoAreaChart", props: { labels: months, data: [22, 19, 17, 18, 15, 13, 12, 11], small: true, title: "Blocked", seriesSlot: 5, unit: "blocked" } },
	{ name: "shared max, rest slot, current by text", component: "EcoAreaChart", props: { labels: months, data: received, max: 600, seriesSlot: "rest", current: "Jun", width: 640, height: 172 } },
	{ name: "one point, value format, caption", component: "EcoAreaChart", props: { labels: ["Oct"], data: [410], valueFormat: usd, caption: "One month so far", ariaLabel: "Requests" } },
	{ name: "head slot", component: "EcoAreaChart", props: { labels: months, data: received, width: 600 }, vueSlots: { head: vueHead }, react: { head: reactHead } },
	{ name: "client", component: "EcoAreaChart", props: { labels: months, data: received, unit: "requests" }, mode: "client" },
	{ name: "zeros before a rise (monotone curve)", component: "EcoAreaChart", props: { labels: ["Mon", "Tue", "Wed", "Thu", "Fri"], data: [0, 0, 0, 0, 5], width: 900 } },
];

export default [
	/* ChartTooltip */
	{ name: "inline, swatch and plain rows", component: "EcoChartTooltip", props: { inline: true, title: "October 2026", total: "$74,900", unit: "total", rows: [{ label: "Support", value: "$11,600", slot: 3 }, { label: "Change", value: "+$3,700" }] } },
	{ name: "inline, line keys", component: "EcoChartTooltip", props: { inline: true, title: "Week of 12 October", total: "1,284", unit: "requests", rows: [{ label: "Replied", value: "702", slot: 1, key: "key" }, { label: "Blocked", value: "171", slot: "rest", key: "key" }] } },
	{ name: "inline, no data", component: "EcoChartTooltip", props: { inline: true, title: "September 2026", total: "—", note: "Nothing recorded for this month." } },
	{ name: "closed", component: "EcoChartTooltip", props: { title: "October 2026", total: "71" } },
	{ name: "open without anchor", component: "EcoChartTooltip", props: { open: true, title: "October 2026", total: "71", unit: "closed" } },
	{ name: "extra class, attribute and content", component: "EcoChartTooltip", props: { inline: true, title: "Q3" }, vue: { class: "extra", "data-x": "1" }, react: { className: "extra", "data-x": "1" }, children: "Provisional" },
	{ name: "open with anchor (placed)", component: "EcoChartTooltip", props: { open: true, title: "June 2026", total: "52", anchor: { x: 100, y: 80, half: 32 } }, mode: "client" },

	/* BarChart */
	{ name: "columns", component: "EcoBarChart", props: { labels: months, data: closed, width: 900, unit: "requests closed" } },
	{ name: "columns, titles, structured head", component: "EcoBarChart", props: { labels: months, titles, data: closed, unit: "requests closed", ariaLabel: "Requests closed by month" }, vueSlots: { head: vueHead }, react: { head: reactHead } },
	{ name: "columns with a gap and a zero", component: "EcoBarChart", props: { labels: months, data: [38, null, 41, 0, 58, 66, 61, 71], width: 640 } },
	{ name: "columns, axis forced on, current by text", component: "EcoBarChart", props: { labels: months, data: closed, axis: true, current: "Jun", width: 900 } },
	{ name: "ghost", component: "EcoBarChart", props: { form: "ghost", labels: months, titles, data: closed, ghost: lastYear, unit: "closed", title: "Closed, against last year" } },
	{ name: "ghost with a missing ghost value, renamed", component: "EcoBarChart", props: { form: "ghost", labels: months, data: closed, ghost: [31, null, 44, 39, 47, 52, 58, 60], name: "2026", ghostName: "2025", width: 900 } },
	{ name: "stacked, two periods", component: "EcoBarChart", props: { labels: months.slice(0, 2), series: outcomes, width: 900 } },
	{ name: "stacked, eight periods", component: "EcoBarChart", props: { labels: months, titles, series: outcomes, unit: "requests", title: "Requests by outcome" } },
	{ name: "stacked over a year, axis, formats, actions", component: "EcoBarChart", props: { labels: year, titles: yearTitles, series: revenue, valueFormat: usd, capFormat: usdK, height: 270, title: "Revenue by product family", subtitle: "Before tax, November 2025 – October 2026" }, vueSlots: { actions: vueToggle }, react: { actions: reactToggle } },
	{ name: "stacked, narrow 360", component: "EcoBarChart", props: { labels: year, titles: yearTitles, series: revenue, valueFormat: usd, capFormat: usdK, height: 226, width: 360, title: "Revenue by product family" } },
	{ name: "stacked with slots and a zero segment", component: "EcoBarChart", props: { labels: ["Q1", "Q2"], series: [{ name: "A", values: [0, 4], slot: 4 }, { name: "B", values: [3, null], slot: "rest" }], width: 400, legend: false } },
	{ name: "horizontal", component: "EcoBarChart", props: { form: "horizontal", labels: teams, data: [31, 27, 22, 19, 12, 8], unit: "open", title: "Open requests by team" } },
	{ name: "horizontal, total, name width, a zero", component: "EcoBarChart", props: { form: "horizontal", labels: ["Alpha", "Beta", "Gamma"], data: [12, 0, 5], total: 40, nameWidth: 90, width: 400 } },
	{ name: "emphasis with a target", component: "EcoBarChart", props: { form: "emphasis", labels: months, titles, data: closed, target: 60, unit: "closed", width: 900 } },
	{ name: "emphasis, current index, target label", component: "EcoBarChart", props: { form: "emphasis", labels: months, data: closed, current: 3, target: 50, targetLabel: "Goal", width: 900 } },
	{ name: "point labels, caption, footer slot", component: "EcoBarChart", props: { labels: months.slice(0, 3), data: [1, 2, 3], pointLabel: (i: number) => `Bar ${i + 1}`, caption: "Source: helpdesk", width: 300 }, slots: { footer: "Updated hourly" } },
	{ name: "empty", component: "EcoBarChart", props: { labels: [], data: [], title: "Revenue by product family", subtitle: "No data", emptyTitle: "No revenue recorded yet", emptyText: "Columns appear after the first month closes." } },
	{ name: "all zero, extra class", component: "EcoBarChart", props: { labels: months.slice(0, 3), data: [0, 0, null] }, vue: { class: "extra", id: "rev" }, react: { className: "extra", id: "rev" } },
	{ name: "client, measured fallback", component: "EcoBarChart", props: { labels: months, data: closed, unit: "requests closed" }, mode: "client" },

	/* LineChart */
	{ name: "three series", component: "EcoLineChart", props: { labels: months, titles, series: lines, title: "Requests by outcome", subtitle: "March – October" } },
	{ name: "emphasis by name, no legend, caption", component: "EcoLineChart", props: { labels: months, series: lines, emphasis: "Blocked", legend: false, title: "Blocked requests", caption: "Eleven in October." } },
	{ name: "emphasis by index, legend greys", component: "EcoLineChart", props: { labels: months, series: lines, emphasis: 0, width: 900 } },
	{ name: "gaps and a short series", component: "EcoLineChart", props: { labels: months, series: [{ name: "A", values: [3, null, 5, 6, null, null, 8, 9] }, { name: "B", values: [1, 2, 3], slot: 4 }], width: 500 } },
	{ name: "single series, tick format, no end labels", component: "EcoLineChart", props: { labels: months, series: [lines[0]], endLabels: false, tickFormat: (v: number) => `${v}%`, height: 200 } },
	{ name: "five series (no end labels by default)", component: "EcoLineChart", props: { labels: months.slice(0, 4), series: [1, 2, 3, 4, 5].map((k) => ({ name: `S${k}`, values: [k, k + 1, k * 2, k + 3] })), width: 640 } },
	{ name: "one label, narrow", component: "EcoLineChart", props: { labels: ["Oct"], series: [{ name: "A", values: [4] }], width: 320 } },
	{ name: "many labels thin out", component: "EcoLineChart", props: { labels: year.concat(year), series: [{ name: "A", values: year.concat(year).map((_, i) => (i * 7) % 23) }], width: 360 } },
	{ name: "empty", component: "EcoLineChart", props: { labels: months, series: [{ name: "A", values: [null, null] }], title: "Requests" } },
	{ name: "client", component: "EcoLineChart", props: { labels: months, series: lines }, mode: "client" },

	/* AreaChart */
	...areaCases,
	{ name: "empty", component: "EcoAreaChart", props: { labels: [], data: [], title: "Requests received", emptyText: "Nothing yet." } },
	{ name: "empty small multiple", component: "EcoAreaChart", props: { labels: months, data: [], small: true, title: "Blocked" } },

	/* StepLineChart */
	{ name: "by date", component: "EcoStepLineChart", props: { points: prices, valueFormat: usd2, unit: "per unit", axisLabel: "USD per unit", title: "Price per unit", subtitle: "Every agreed change, placed by effective date" } },
	{ name: "by version", component: "EcoStepLineChart", props: { points: [8, 8.5, 8.25, 9.1, 9.6, 9.4].map((value) => ({ value })), valueFormat: usd2, unit: "per seat", axisLabel: "USD per seat", title: "Price per seat" } },
	{ name: "narrow 360", component: "EcoStepLineChart", props: { points: prices, valueFormat: usd2, width: 360, axisLabel: "USD per unit" } },
	{ name: "one point", component: "EcoStepLineChart", props: { points: [{ date: "2026-01-01", value: 12.9 }], valueFormat: usd2, unit: "per unit" } },
	{ name: "labels, titles, Date objects, x title", component: "EcoStepLineChart", props: { points: [{ date: new Date(Date.UTC(2024, 0, 1)), value: 5, label: "Launch", title: "At launch" }, { date: new Date(Date.UTC(2025, 5, 1)), value: 5 }, { date: new Date(Date.UTC(2026, 0, 1)), value: 7, label: "Now" }], xTitle: "Since launch", height: 200, width: 600 } },
	{ name: "mixed dates fall back to versions", component: "EcoStepLineChart", props: { points: [{ date: "2024-01-01", value: 3 }, { value: 2 }, { date: "nope", value: 4 }], width: 500 } },
	{ name: "empty", component: "EcoStepLineChart", props: { points: [], title: "Price per unit", emptyText: "The line starts when the first price takes effect." } },
	{ name: "client", component: "EcoStepLineChart", props: { points: prices, valueFormat: usd2 }, mode: "client" },

	/* DivergingBarChart */
	{ name: "by month", component: "EcoDivergingBarChart", props: { data: spend, valueFormat: usd, tickFormat: (v: number) => `$${v / 1000}k`, title: "Spend against budget", subtitle: "By month, May 2025 – October 2026" } },
	{ name: "three months, stubs", component: "EcoDivergingBarChart", props: { width: 900, valueFormat: usd, tickFormat: (v: number) => `$${v / 1000}k`, data: [{ label: "May", year: 2025, over: 4200, under: 1800 }, { label: "Dec", year: 2025, over: 15800, under: 600 }, { label: "Jan", year: 2026, over: 19400, under: 12200 }] } },
	{ name: "narrow 360", component: "EcoDivergingBarChart", props: { data: spend, height: 216, width: 360, valueFormat: usd, title: "Spend against budget" } },
	{ name: "no years, labels, no legend", component: "EcoDivergingBarChart", props: { data: [{ label: "A", over: 3, under: 0 }, { label: "B", over: 0, under: 2 }, { label: "C", over: 0, under: 0 }], overLabel: "Ahead", underLabel: "Behind", legend: false, width: 400 } },
	{ name: "only over", component: "EcoDivergingBarChart", props: { data: [{ label: "A", over: 10, under: 0 }, { label: "B", over: 25, under: 0 }], width: 400 } },
	{ name: "empty", component: "EcoDivergingBarChart", props: { data: [], title: "Spend against budget", emptyText: "Bars appear once a month has both a budget and recorded spend." } },
	{ name: "client", component: "EcoDivergingBarChart", props: { data: spend, valueFormat: usd }, mode: "client" },

	/* BarList */
	{ name: "ranked rows", component: "EcoBarList", props: { items: productLines.slice(0, 3) } },
	{ name: "top 5 of 7", component: "EcoBarList", props: { items: productLines, limit: 5, noun: "product lines" } },
	{ name: "top 5 of 7, expanded", component: "EcoBarList", props: { items: productLines, limit: 5, noun: "product lines", expanded: true } },
	{ name: "links, title, signed, shared scale, no share", component: "EcoBarList", props: { title: "Decreases", items: [{ name: "Pour-over kettles", href: "#kettles", detail: "$634K to $510K", value: -124, display: "−$124K" }], showShare: false, scaleMax: 182 } },
	{ name: "to without a router: a string is a plain link, an object is text, href wins", component: "EcoBarList", props: { items: [{ name: "North", to: "/regions/north", value: 2.1 }, { name: "South", to: { name: "region", params: { id: "south" } }, value: 1.31 }, { name: "East", href: "#east", to: "/regions/east", value: 0.86 }, { name: "West", value: 0.55 }] } },
	{ name: "computed shares and formats", component: "EcoBarList", props: { items: [{ name: "A", value: 30 }, { name: "B", value: 10, share: 12.345 }, { name: "C", value: 0 }], total: 80, valueFormat: (v: number) => `${v} u` } },
	{ name: "limit not reached", component: "EcoBarList", props: { items: productLines.slice(0, 2), limit: 5 } },
	{ name: "empty", component: "EcoBarList", props: { items: [], title: "Channels", emptyText: "No sales recorded for this store in May." } },
	{ name: "extra class", component: "EcoBarList", props: { items: productLines.slice(0, 1) }, vue: { class: "extra" }, react: { className: "extra" } },
	{ name: "client", component: "EcoBarList", props: { items: productLines, limit: 3 }, mode: "client" },

	/* PieChart */
	{ name: "five slices", component: "EcoPieChart", props: { data: slices, title: "Requests by outcome", subtitle: "August, 100 requests", ariaLabel: "Share of requests by outcome" } },
	{ name: "three slices, size 200", component: "EcoPieChart", props: { data: [{ label: "Replied", value: 61 }, { label: "Awaiting review", value: 27 }, { label: "Blocked", value: 12 }], size: 200, title: "Three parts of a whole" } },
	{ name: "more than six: Other", component: "EcoPieChart", props: { data: [1, 9, 2, 8, 3, 7, 4].map((v, i) => ({ label: `c${i}`, value: v })) } },
	{ name: "unsorted, values in legend, slots", component: "EcoPieChart", props: { data: [{ label: "Low", value: 2, slot: 3 }, { label: "High", value: 5, slot: "rest" }, { label: "Zero", value: 0 }], sort: false, legendValue: "value", valueFormat: (v: number) => `${v} pts` } },
	{ name: "one slice: a full circle", component: "EcoPieChart", props: { data: [{ label: "All", value: 4 }], legend: false } },
	{ name: "empty", component: "EcoPieChart", props: { data: [{ label: "None", value: 0 }], title: "Requests by outcome" } },

	/* DonutChart */
	{ name: "with a total", component: "EcoDonutChart", props: { data: slices, centerLabel: "Requests", title: "Requests by outcome", subtitle: "August", ariaLabel: "Share of requests by outcome" } },
	{ name: "single slice at 100%", component: "EcoDonutChart", props: { data: [{ label: "Active", value: 1 }], centerLabel: "Tenants", title: "Tenants by status" } },
	{ name: "one ratio", component: "EcoDonutChart", props: { data: [{ label: "Used", value: 360 }, { label: "Remaining", value: 140, slot: "rest" }], total: "72%", centerLabel: "of 500", legendValue: "value", size: 200, title: "Plan usage" } },
	{ name: "numeric total, formatted", component: "EcoDonutChart", props: { data: slices.slice(0, 2), total: 1234.5, valueFormat: (v: number) => `${v}!`, sort: false } },
	{ name: "one slice: a full ring", component: "EcoDonutChart", props: { data: [{ label: "All", value: 4 }] } },
	{ name: "more than six: Other", component: "EcoDonutChart", props: { data: [1, 9, 2, 8, 3, 7, 4].map((v, i) => ({ label: `c${i}`, value: v })), legend: false } },
	{ name: "empty", component: "EcoDonutChart", props: { data: [], title: "Plan usage", emptyText: "Nothing yet." } },

	/* RadarChart */
	{ name: "two shapes", component: "EcoRadarChart", props: { axes, series: [thisQuarter, lastQuarter], title: "Service profile", subtitle: "Six measures, each scored out of 100", ariaLabel: "Service profile across six measures" } },
	{ name: "one shape, size 240", component: "EcoRadarChart", props: { axes, series: [thisQuarter], size: 240, title: "This quarter" } },
	{ name: "max, rings, legend value, clamping, slots", component: "EcoRadarChart", props: { axes: ["A", "B", "C", "D", "E"], series: [{ name: "X", values: [3, 12, -1, 5, 7], slot: 4 }, { name: "Y", values: [6, 6, 6], slot: "rest" }, { name: "Z", values: [1, 1, 1, 1, 1] }], max: 10, rings: 5, legendValue: (s: { name: string }) => s.name.toLowerCase() } },
	{ name: "empty: fewer than three axes", component: "EcoRadarChart", props: { axes: ["A", "B"], series: [thisQuarter], title: "Profile" } },
	{ name: "empty: no series", component: "EcoRadarChart", props: { axes, series: [], emptyText: "No scores." } },

	/* Heatmap */
	{ name: "7 × 24, ariaLabel and format", component: "EcoHeatmap", props: { rows: days, columns: hours, values: weekByHour, ariaLabel: "Requests by weekday and hour", format: requestsText } },
	{ name: "1 × 2", component: "EcoHeatmap", props: { rows: ["Fri"], columns: ["14", "15"], values: [[3, 0]], ariaLabel: "Requests by hour", format: (v: number) => `${v} requests` } },
	{ name: "steps 0 to 4, default ariaLabel and format", component: "EcoHeatmap", props: { rows: ["Mon"], columns: ["0", "1", "2", "3", "4"], values: [[0, 1, 10, 100, 18240]] } },
	{ name: "tied low counts keep distinct steps", component: "EcoHeatmap", props: { rows: ["Mon", "Tue"], columns: ["0", "1", "2", "3", "4", "5"], values: [[1, 1, 1, 1, 1, 1], [1, 1, 2, 2, 0, 50]] } },
	{ name: "all zero", component: "EcoHeatmap", props: { rows: ["Mon", "Tue"], columns: ["9", "10", "11"], values: [[0, 0, 0], [0, 0, 0]] } },
	{ name: "ragged: short, long and missing rows are blank", component: "EcoHeatmap", props: { rows: ["Mon", "Tue", "Wed"], columns: ["9", "10", "11"], values: [[1, 2], [3, 4, 5, 6]] } },
	{ name: "no rows", component: "EcoHeatmap", props: { rows: [], columns: ["9", "10"], values: [] } },
	{ name: "extra class and attribute", component: "EcoHeatmap", props: { rows: ["Mon"], columns: ["9"], values: [[2]] }, vue: { class: "extra", "data-x": "1" }, react: { className: "extra", "data-x": "1" } },
	{ name: "client", component: "EcoHeatmap", props: { rows: days, columns: hours, values: weekByHour, format: requestsText }, mode: "client" },
] satisfies ParityCase[];
