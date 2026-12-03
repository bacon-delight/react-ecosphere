import { h } from "vue";
import { EcoDisclosure as VueDisclosure } from "vue-ecosphere";
import { EcoDisclosure } from "../../src/lib";
import type { ParityCase } from "./types";

const items = [
	{ key: "open", label: "Open", count: 12, notify: true, icon: "inbox-line" },
	{ key: "scheduled", label: "Scheduled", count: 4, icon: "time-line" },
	{ key: "closed", label: "Closed", count: 0, icon: "check-line" },
	{ key: "archived", label: "Archived", disabled: true, icon: "archive-line" },
];
const links = [
	{ key: "overview", label: "Overview", href: "/overview" },
	{ key: "people", label: "People", href: "/people", count: 32 },
	{ key: "billing", label: "Billing", href: "/billing", count: 2, notify: true },
];

const status = {
	key: "status",
	label: "Status",
	options: [
		{ label: "Open", value: "open" },
		{ label: "Waiting on customer", value: "waiting" },
		{ label: "Closed", value: "closed" },
	],
};
const filters = [
	status,
	{ key: "owner", label: "Owner", noun: "owners", apply: true, options: [{ label: "Kim", value: 1 }, { label: "Ana", value: 2 }] },
	{ key: "age", label: "Age (days)", kind: "range" },
	{ key: "ref", label: "Reference", kind: "exact", hint: "The full id, e.g. REQ-1042." },
];

const steps = [
	{ title: "Upload file" },
	{ title: "Read rows", description: "Reading the spreadsheet.", count: "312 of 480 rows read", done: 312, total: 480, details: ["2 rows skipped", "Encoding: UTF-8"] },
	{ title: "Match columns" },
	{ title: "Import", href: "/import" },
];

export default [
	{ name: "tablist, page size, notify, counts, icons, disabled", component: "EcoTabs", props: { items, size: "page", label: "Views" }, vue: { modelValue: "scheduled" }, react: { value: "scheduled" } },
	{ name: "unbound: the first enabled tab is active", component: "EcoTabs", props: { items: [{ key: "a", label: "A", disabled: true }, { key: "b", label: "B" }] } },
	{ name: "string to without a router: links", component: "EcoTabs", props: { items: [{ key: "a", label: "A", to: "/a" }, { key: "b", label: "B", href: "/b" }], label: "Sections" }, vue: { modelValue: "b" }, react: { value: "b" } },
	{ name: "links", component: "EcoTabs", props: { items: links, label: "Sections" }, vue: { modelValue: "people" }, react: { value: "people" } },
	{ name: "links with a panel", component: "EcoTabs", props: { items: links }, vue: { modelValue: "billing" }, react: { value: "billing", renderPanel: ({ item }: { item: { label: string } }) => `Panel ${item.label}` }, vueSlots: { panel: (({ item }: { item: { label: string } }) => `Panel ${item.label}`) as never } },
	/* One tab: the harness renames only ids that exist, and inactive tabs' aria-controls point at panels that are not rendered. */
	{ name: "tablist with the panel slot", component: "EcoTabs", props: { items: [{ key: "only", label: "Only" }] }, react: { renderPanel: ({ item }: { item: { key: string } }) => `Panel ${item.key}` }, vueSlots: { panel: (({ item }: { item: { key: string } }) => `Panel ${item.key}`) as never } },
	{ name: "tablist with a keyed panel", component: "EcoTabs", props: { items: [{ key: "only", label: "Only" }] }, react: { renderPanel: { only: () => "Keyed" } }, vueSlots: { "panel-only": () => "Keyed" } },
	{ name: "keyed panel for another tab: an empty panel", component: "EcoTabs", props: { items: [{ key: "x", label: "X" }] }, react: { renderPanel: { y: () => "Y" } }, vueSlots: { "panel-y": () => "Y" } },
	{ name: "attributes land on the row", component: "EcoTabs", props: { items: links }, vue: { class: "x", id: "row" }, react: { className: "x", id: "row" } },

	{ name: "row", component: "EcoPagination", props: { total: 187 }, vue: { page: 3, pageSize: 25 }, react: { page: 3, pageSize: 25 } },
	{ name: "bar with prefix and few pages", component: "EcoPagination", props: { total: 44, form: "bar", prefix: "Showing" }, vue: { pageSize: 12, page: 2 }, react: { pageSize: 12, page: 2 } },
	{ name: "gaps on both sides", component: "EcoPagination", props: { total: 1000 }, vue: { page: 20, pageSize: 10 }, react: { page: 20, pageSize: 10 } },
	{ name: "near the end", component: "EcoPagination", props: { total: 1000 }, vue: { page: 98, pageSize: 10 }, react: { page: 98, pageSize: 10 } },
	{ name: "page out of range is clamped", component: "EcoPagination", props: { total: 30 }, vue: { page: 9 }, react: { page: 9 } },
	{ name: "empty", component: "EcoPagination", props: { total: 0 } },
	{ name: "compact", component: "EcoPagination", props: { total: 187, form: "compact", pageSizes: [10, 25], jump: true }, vue: { page: 3 }, react: { page: 3 } },
	{ name: "jump field with labels", component: "EcoPagination", props: { total: 187, jump: true, jumpLabel: "Page" }, vue: { page: 4 }, react: { page: 4 } },
	/*
	 * No case with `pageSizes`: vue-ecosphere binds `:value` on the <select>, which Vue writes as a
	 * (non-standard) `value` attribute on the server and the client alike, while React marks the
	 * chosen <option selected> on the server and sets the property on the client. The control is
	 * covered by tests/navigation.spec.tsx instead.
	 */
	{
		name: "count slot",
		component: "EcoPagination",
		props: { total: 187 },
		vue: { page: 2 },
		react: { page: 2, renderCount: (s: { from: number; to: number; total: number; page: number; pages: number }) => `${s.from}-${s.to}/${s.total} p${s.page}/${s.pages}` },
		vueSlots: { count: ((s: { from: number; to: number; total: number; page: number; pages: number }) => `${s.from}-${s.to}/${s.total} p${s.page}/${s.pages}`) as never },
	},

	{ name: "idle chips", component: "EcoFilterChips", props: { filters } },
	{
		name: "active chips and clear filters",
		component: "EcoFilterChips",
		props: { filters, label: "Filter requests", clearAllLabel: "Reset" },
		vue: { modelValue: { status: ["waiting", "open", "closed"], owner: [2], age: { min: 3, max: 1200 }, ref: "REQ-1042-ALPHA-BRAVO" } },
		react: { value: { status: ["waiting", "open", "closed"], owner: [2], age: { min: 3, max: 1200 }, ref: "REQ-1042-ALPHA-BRAVO" } },
	},
	{ name: "range minimum only", component: "EcoFilterChips", props: { filters: [filters[2]] }, vue: { modelValue: { age: { min: 7, max: null } } }, react: { value: { age: { min: 7, max: null } } } },
	{ name: "range maximum only", component: "EcoFilterChips", props: { filters: [filters[2]] }, vue: { modelValue: { age: { max: 30 } } }, react: { value: { age: { max: 30 } } } },
	{ name: "unknown option value shows the raw value", component: "EcoFilterChips", props: { filters: [status] }, vue: { modelValue: { status: ["gone"] } }, react: { value: { status: ["gone"] } } },

	{ name: "derived from current", component: "EcoProgressSteps", props: { steps, current: 1, label: "Catalogue import progress", note: "Steps run in order.", foot: "Started 9:41 AM." } },
	{ name: "nothing started", component: "EcoProgressSteps", props: { steps } },
	{
		name: "horizontal, string to, reachable upcoming step",
		component: "EcoProgressSteps",
		props: {
			horizontal: true,
			label: "New price list",
			current: 1,
			steps: [
				{ title: "Choose a supplier", to: "/new/supplier" },
				{ title: "Upload", to: "/new/upload" },
				{ title: "Check prices", to: "/new/check", reachable: true },
				{ title: "Publish", href: "/new/publish" },
			],
		},
	},
	{
		name: "explicit states",
		component: "EcoProgressSteps",
		props: {
			noteIcon: "ri-alert-line",
			note: "One step stopped.",
			steps: [
				{ title: "A", state: "done" },
				{ title: "B", state: "error", count: "40 of 80", done: 40, total: 80, badge: "Failed" },
				{ title: "C", state: "retry", done: 1, total: 3, description: "Retrying in 30s" },
				{ title: "D", state: "stale", details: ["Last heard 9:40"] },
				{ title: "E", state: "unknown" },
				{ title: "F", state: "current", done: 900, total: 450 },
			],
		},
	},
	{ name: "note and foot slots", component: "EcoProgressSteps", props: { steps: steps.slice(0, 1) }, slots: { note: "Slot note", foot: "Slot foot" } },
	{ name: "horizontal", component: "EcoProgressSteps", props: { steps, current: 2, horizontal: true, label: "Sign-up" } },
	{ name: "horizontal, all done", component: "EcoProgressSteps", props: { steps: steps.map((s, i) => ({ ...s, href: i === 0 ? "/upload" : s.href })), current: 9, horizontal: true } },
	{ name: "attributes on the root", component: "EcoProgressSteps", props: { steps: steps.slice(0, 1) }, vue: { class: "x" }, react: { className: "x" } },

	{ name: "closed", component: "EcoDisclosure", props: { title: "Timing", count: 3, meta: "Total 4,539.25" }, children: "Detail" },
	{ name: "open", component: "EcoDisclosure", props: { title: "Notes", open: true }, children: "Detail" },
	{ name: "disabled with meta", component: "EcoDisclosure", props: { title: "Attachments", disabled: true, meta: "None recorded", count: 0 } },
	{ name: "disabled without meta", component: "EcoDisclosure", props: { title: "Attachments", disabled: true } },
	{ name: "named", component: "EcoDisclosure", props: { title: "FAQ", name: "faq" }, slots: { meta: "Slot meta" } },
	{ name: "title node", component: "EcoDisclosure", props: { title: "ignored" }, vueSlots: { title: () => h("b", "Bold") }, react: { title: <b>Bold</b> } },

	{ name: "group", component: "EcoDisclosureGroup", children: "items" },
	{
		name: "exclusive group with items",
		component: "EcoDisclosureGroup",
		props: { exclusive: true, name: "faqs" },
		vueSlots: { default: () => [h(VueDisclosure, { title: "One", open: true }, () => "1"), h(VueDisclosure, { title: "Two" }, () => "2")] },
		reactChildren: [
			<EcoDisclosure key="1" title="One" open>
				1
			</EcoDisclosure>,
			<EcoDisclosure key="2" title="Two">
				2
			</EcoDisclosure>,
		],
	},
	{
		name: "plain group: items carry no name",
		component: "EcoDisclosureGroup",
		vueSlots: { default: () => [h(VueDisclosure, { title: "One" }, () => "1")] },
		reactChildren: <EcoDisclosure title="One">1</EcoDisclosure>,
	},
] satisfies ParityCase[];
