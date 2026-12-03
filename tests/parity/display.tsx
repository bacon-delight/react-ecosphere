import { h } from "vue";
import type { ParityCase } from "./types";

const rangeItems = [
	{ term: "Supplier", value: "Northwind Traders" },
	{ term: "Units", value: 1280, num: true },
	{ term: "Fragile", value: true },
	{ term: "Recalled", value: false },
	{ term: "Batch", value: null },
	{ term: "Notes", value: "" },
];

export default [
	{ name: "neutral status (no dot)", component: "EcoBadge", props: { label: "Archived" } },
	{ name: "success status with dot", component: "EcoBadge", props: { tone: "success", label: "Resolved" } },
	{ name: "slot label", component: "EcoBadge", props: { tone: "warning" }, children: "Due today" },
	{ name: "count", component: "EcoBadge", props: { count: 3 } },
	{ name: "count capped by max", component: "EcoBadge", props: { count: 128, max: 99 } },
	{ name: "accent count", component: "EcoBadge", props: { count: "9", tone: "accent" } },
	{ name: "danger tone on a count adds no modifier", component: "EcoBadge", props: { count: 0, tone: "danger" } },
	{ name: "extra class and attribute", component: "EcoBadge", props: { tone: "danger", label: "Breached" }, vue: { class: "x", title: "SLA" }, react: { className: "x", title: "SLA" } },

	{ name: "initials", component: "EcoAvatar", props: { name: "Aarav Nilesh Shah" } },
	{ name: "single word, small", component: "EcoAvatar", props: { name: "kiara", size: "sm" } },
	{ name: "labelled, large", component: "EcoAvatar", props: { name: "Felipe Alfaro", label: "Felipe Alfaro", size: "lg" } },
	/* Client mode: React 19's server renderer hoists a `<link rel="preload" as="image">` before any <img>. */
	{ name: "photo", component: "EcoAvatar", props: { name: "Kim Cho", src: "/kim.jpg", size: "xs" }, mode: "client" },
	{ name: "slot content", component: "EcoAvatar", children: "+3" },
	{ name: "empty", component: "EcoAvatar" },

	{ name: "number value", component: "EcoScore", props: { level: 1, value: 94 } },
	{ name: "string value", component: "EcoScore", props: { level: 6, value: "n/a" } },
	{ name: "slot", component: "EcoScore", props: { level: 3 }, children: "72" },

	{ name: "label", component: "EcoTag", props: { label: "Grade 8" } },
	{ name: "slot", component: "EcoTag", children: "Robotics club" },
	{ name: "items", component: "EcoTags", props: { items: ["Grade 8", "Robotics club", "Bus 14"] } },
	{
		name: "tag children",
		component: "EcoTags",
		vueSlots: { default: () => [h("span", { class: "tag" }, "A"), h("span", { class: "tag" }, "B")] },
		reactChildren: [<span key="a" className="tag">A</span>, <span key="b" className="tag">B</span>],
	},
	{ name: "empty", component: "EcoTags" },

	{ name: "one bar", component: "EcoSkeleton" },
	{ name: "bars with size, on fill", component: "EcoSkeleton", props: { count: 3, width: "120px", height: "12px", onfill: true } },
	{ name: "circle", component: "EcoSkeleton", props: { shape: "circle", width: "40px" } },
	{ name: "circle with height", component: "EcoSkeleton", props: { shape: "circle", width: "40px", height: "20px" } },
	{ name: "rows", component: "EcoSkeleton", props: { shape: "row", count: 4 } },
	{ name: "lines", component: "EcoSkeleton", props: { shape: "lines", count: 3 } },
	{ name: "one line", component: "EcoSkeleton", props: { shape: "lines" } },
	{ name: "labelled block with heading", component: "EcoSkeleton", props: { shape: "row", count: 3, label: "Loading invoices…", heading: true } },
	{ name: "labelled block", component: "EcoSkeleton", props: { shape: "lines", count: 2, label: "Loading notes…" } },
	{ name: "inline", component: "EcoSkeleton", props: { shape: "row", count: 2, label: "Loading members…", layout: "inline" } },
	{ name: "line", component: "EcoSkeleton", props: { label: "Loading options…", layout: "line" } },
	{ name: "count below one, fractional", component: "EcoSkeleton", props: { count: 0.4 } },
	{ name: "labelled region takes attributes", component: "EcoSkeleton", props: { label: "Loading…" }, vue: { class: "x", "data-x": "1" }, react: { className: "x", "data-x": "1" } },

	{ name: "title and text", component: "EcoEmptyState", props: { title: "Nothing here yet.", text: "Records arrive as they are filed." } },
	{
		name: "first run with action and em title",
		component: "EcoEmptyState",
		props: { icon: "inbox-line", text: "This list fills in as records arrive.", actionLabel: "Add a record", actionIcon: "add-line" },
		vueSlots: { title: () => ["Nothing here ", h("em", "yet"), "."] },
		react: { title: <>Nothing here <em>yet</em>.</> },
	},
	{ name: "h3, slot text, no icon on the button", component: "EcoEmptyState", props: { title: "No matches", as: "h3", actionLabel: "Clear filters" }, children: "Clear the narrowest filter." },
	{
		name: "custom action",
		component: "EcoEmptyState",
		props: { title: "Empty" },
		vueSlots: { action: () => h("a", { class: "link", href: "/new" }, "Create one") },
		react: { action: <a className="link" href="/new">Create one</a> },
	},
	{ name: "bare", component: "EcoEmptyState" },

	{ name: "facts", component: "EcoKeyValue", props: { items: rangeItems } },
	{ name: "grid with title", component: "EcoKeyValue", props: { items: rangeItems, grid: true, title: "Shipment", as: "h4", emptyText: "Unknown" } },
	{
		name: "raw dt/dd children",
		component: "EcoKeyValue",
		vueSlots: { default: () => [h("dt", "Owner"), h("dd", "Kim")] },
		reactChildren: [<dt key="t">Owner</dt>, <dd key="d">Kim</dd>],
	},
	{ name: "attributes land on the dl", component: "EcoKeyValue", props: { items: [{ term: "A", value: 1 }], title: "T" }, vue: { class: "x", id: "kv" }, react: { className: "x", id: "kv" } },

	{ name: "bar with figure", component: "EcoMeter", props: { value: 61, state: "warn" } },
	{ name: "bar clamps and rounds", component: "EcoMeter", props: { value: 33.6 } },
	{ name: "bar named by aria-label", component: "EcoMeter", props: { value: 40, "aria-label": "Profile complete" } },
	{ name: "bare bar", component: "EcoMeter", props: { value: 140, showValue: false, state: "bad" } },
	{ name: "ring", component: "EcoMeter", props: { value: 92, form: "ring", state: "ok" } },
	{ name: "ring with label", component: "EcoMeter", props: { value: -5, form: "ring", label: "Attendance" } },
	{ name: "slot figure", component: "EcoMeter", props: { value: 40 }, children: "4 / 10" },
	{ name: "ring takes class and style", component: "EcoMeter", props: { value: 50, form: "ring" }, vue: { class: "x", style: { margin: "4px" } }, react: { className: "x", style: { margin: "4px" } } },

	{ name: "hatch", component: "EcoPlaceholder", props: { width: "120px", height: "180px", radius: "var(--r-md)" } },
	{ name: "bare hatch", component: "EcoPlaceholder" },
	{ name: "scan", component: "EcoPlaceholder", props: { caption: "Scanned sheet · page 2 of 4", height: "220px" }, children: "Q3" },

	{ name: "plan", component: "EcoPlanCard", props: { eyebrow: "Foundation", title: "Practice that marks itself", price: "₹499", period: "/ month", features: ["Daily practice", "Step-marked instantly"] } },
	{ name: "picked", component: "EcoPlanCard", props: { picked: true, title: "A teacher in the loop", price: "₹1,299", actionLabel: "Choose Guided", features: ["Everything in Foundation"] } },
	{
		name: "custom features and action",
		component: "EcoPlanCard",
		props: { title: "Custom", price: "Talk to us" },
		vueSlots: { features: () => h("li", "Anything you need"), action: () => h("a", { class: "btn btn--secondary btn--wide", href: "/sales" }, "Contact sales") },
		react: { features: <li>Anything you need</li>, action: <a className="btn btn--secondary btn--wide" href="/sales">Contact sales</a> },
	},
] satisfies ParityCase[];
