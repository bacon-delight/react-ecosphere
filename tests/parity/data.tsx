import { h } from "vue";
import type { ParityCase } from "./types";
import { EcoTreeTable as VueTreeTable } from "vue-ecosphere";
import { EcoTreeTable } from "../../src/lib";
import type { EcoTableColumn, EcoTableRow, EcoTreeNode, EcoTreeTableRow } from "../../src/lib";

/* ------------------------------------------------------------------ fixtures */

const columns: EcoTableColumn[] = [
	{ key: "name", label: "Request", sortable: true },
	{ key: "owner", label: "Owner" },
	{ key: "age", label: "Age", numeric: true, sortable: true, format: (v) => `${v}d` },
	{ key: "actions", label: "Actions", action: true },
];
const rows: EcoTableRow[] = [
	{ id: "a", name: "Deploy request", owner: "Daniel Okafor", age: 3 },
	{ id: "b", name: "access review", owner: "Grace Kim", age: 12 },
	{ id: "c", name: "Key rotation", owner: null, age: 6 },
	{ id: "d", name: "Data export", owner: "Kiara Casmer", age: null },
];

type CellScope = { row: EcoTableRow; value: unknown; index: number };
type DetailScope = { row: EcoTableRow; index: number };
const detailVue = ({ row, index }: DetailScope) => h("p", { class: "detail" }, `${row.name} #${index}`);
const detailReact = ({ row, index }: DetailScope) => <p className="detail">{`${row.name} #${index}`}</p>;

const ttColumns: EcoTableColumn[] = [
	{ key: "name", label: "Unit" },
	{ key: "staff", label: "Staff", numeric: true, width: "90px" },
	{ key: "lead", label: "Lead", format: (v) => (v ? String(v).toUpperCase() : "—") },
];
const ttRows: EcoTreeTableRow[] = [
	{
		id: "north",
		cells: { name: "North region", staff: 412, lead: "ana" },
		href: "/units/north",
		sub: "Region · 3 branches",
		more: { message: "Showing 3 of 9 branches.", label: "Show 6 more" },
		children: [
			{ id: "leeds", cells: { name: "Leeds branch", staff: 120, lead: "ben" }, children: [{ id: "north", cells: { name: "North region", staff: 412 } }] },
			{ id: "york", cells: { name: "York branch", staff: 88 }, hasChildren: true, state: "loading" },
			{ id: "hull", cells: { name: "Hull branch", staff: 40 }, state: "error", stateText: "Timed out after 10s." },
		],
	},
	{ id: "south", cells: { name: "South region", staff: 0 }, children: [] },
	{ id: "west", cells: { name: "West region", staff: 9 }, state: "empty" },
	{ id: "east", cells: { name: "East region", staff: 3 } },
];

const tree: EcoTreeNode[] = [
	{
		id: "north",
		label: "North region",
		href: "/units/north",
		meta: "1000 · Region · 3 branches",
		path: true,
		badges: [{ label: "Active", tone: "success" }],
		children: [
			{
				id: "leeds",
				label: "Leeds branch",
				current: true,
				meta: "1130 · Branch · 4 depots",
				children: [
					{ id: "central", label: "Leeds Central depot", href: "/units/central", badges: [{ label: "Audit due", tone: "warning", dot: false }] },
					{ id: "kirkstall", label: "Kirkstall depot", icon: "store-2-line", note: "Closes for refit in May." },
					{ id: "north", label: "North region", hasChildren: true },
				],
				more: { message: "Showing 3 of 4 depots.", label: "Show 1 more" },
			},
			{ id: "york", label: "York branch", href: "/units/york", hasChildren: true, state: "loading" },
			{ id: "hull", label: "Hull branch", hasChildren: true, state: "error" },
			{ id: "bath", label: "Bath branch", children: [], stateText: "Bath has no depots yet." },
		],
	},
	{ id: "south", label: "South region", icon: "ri-map-pin-line" },
];
const pick: EcoTreeNode[] = [
	{
		id: "leeds",
		label: "Leeds branch",
		meta: "3 depots",
		children: [
			{ id: "central", label: "Leeds Central depot" },
			{ id: "kirkstall", label: "Kirkstall depot", selectable: false },
		],
	},
	{ id: "york", label: "York branch", meta: "4 depots", hasChildren: true },
	{ id: "bath", label: "Bath branch" },
];

/* ------------------------------------------------------------------ cases */

export default [
	/* ListRow / ListRows */
	{
		name: "unread with status and meta",
		component: "EcoListRow",
		props: { title: "Deploy request", subtitle: "Release 4.12", preview: "Two checks are still running.", initials: "DR", status: "warning", statusLabel: "Pending", meta: "2:20 PM" },
	},
	{
		name: "read, starred, selected, no badge dot, menu open",
		component: "EcoListRow",
		props: { title: "Backup", subtitle: "Weekly snapshot", read: true, starred: true, selected: true, status: "neutral", statusLabel: "Archived", statusDot: false, moreExpanded: true },
	},
	{
		name: "selected, described by unread, subtitle, status and meta",
		component: "EcoListRow",
		props: { title: "Deploy request", subtitle: "Release 4.12", preview: "Two checks are still running.", status: "warning", statusLabel: "Pending", meta: "2:20 PM", selected: true },
	},
	{ name: "bare: no star, no overflow, no title", component: "EcoListRow", props: { starrable: false, moreButton: false, preview: "Only a preview" } },
	{
		name: "slots: avatar, title, badge, meta",
		component: "EcoListRow",
		props: { read: true },
		vueSlots: {
			avatar: () => h("span", { class: "avatar avatar--sm" }, "AL"),
			title: () => h("b", "Access log"),
			badge: () => h("span", { class: "badge badge--danger" }, "Needs review"),
			meta: () => h("time", "9 Aug"),
		},
		react: {
			avatar: <span className="avatar avatar--sm">AL</span>,
			title: <b>Access log</b>,
			badge: <span className="badge badge--danger">Needs review</span>,
			meta: <time>9 Aug</time>,
		},
	},
	{ name: "extra class and attribute", component: "EcoListRow", props: { title: "Row" }, vue: { class: "x", "data-id": "7" }, react: { className: "x", "data-id": "7" } },
	{ name: "surface", component: "EcoListRows", vueSlots: { default: () => h("p", "rows") }, reactChildren: <p>rows</p> },

	/* TaskRow / TaskRows */
	{
		name: "full",
		component: "EcoTaskRow",
		props: { media: "01", title: "Certificate renewal", subtitle: "api.internal expires in 6 days", description: "Auto-renewal is off.", due: "Jul 24", actionLabel: "Renew now" },
	},
	{ name: "custom labels, no snooze or dismiss", component: "EcoTaskRow", props: { title: "Reports", due: "Jul 22", dueLabel: "By", snooze: false, dismiss: false } },
	{ name: "labels on the icon buttons", component: "EcoTaskRow", props: { title: "Reports", snoozeLabel: "Later", dismissLabel: "Hide" } },
	{
		name: "slots: default, media, meta, actions",
		component: "EcoTaskRow",
		props: { title: "Unassigned reports", description: "ignored", due: "ignored" },
		vueSlots: {
			default: () => h("em", "Rich body"),
			media: () => h("span", { class: "avatar avatar--lg" }, "UR"),
			meta: () => ["Owner ", h("b", "none")],
			actions: () => h("button", { class: "btn btn--secondary btn--sm", type: "button" }, "Assign"),
		},
		react: {
			media: <span className="avatar avatar--lg">UR</span>,
			meta: (
				<>
					Owner <b>none</b>
				</>
			),
			actions: (
				<button className="btn btn--secondary btn--sm" type="button">
					Assign
				</button>
			),
		},
		reactChildren: <em>Rich body</em>,
	},
	{ name: "surface", component: "EcoTaskRows", vueSlots: { default: () => h("p", "rows") }, reactChildren: <p>rows</p> },

	/* RowItem / RowGroup */
	{
		name: "score, hint, status, saved, selected",
		component: "EcoRowItem",
		props: { name: "Asha Rao", hint: "Grade 9-B", initials: "AR", score: "95%", scoreTone: 2, status: { label: "Pending", tone: "warning" }, saved: true, selected: true },
	},
	{ name: "defaults, no dot, no primary", component: "EcoRowItem", props: { name: "Ben Ito", status: { label: "Quiet", tone: "quiet", dot: false }, actionLabel: "", saveLabel: "Bookmark" } },
	{ name: "no save button", component: "EcoRowItem", props: { name: "Cy", saveButton: false } },
	{
		name: "slots: avatar and actions",
		component: "EcoRowItem",
		props: { name: "Dee" },
		vueSlots: { avatar: () => h("span", { class: "avatar avatar--xs" }, "D"), actions: () => h("a", { class: "link", href: "/d" }, "View") },
		react: {
			avatar: <span className="avatar avatar--xs">D</span>,
			actions: (
				<a className="link" href="/d">
					View
				</a>
			),
		},
	},
	{
		name: "items with group tone and row tones",
		component: "EcoRowGroup",
		props: {
			title: "Strong match",
			tone: 2,
			level: 3,
			items: [
				{ id: 1, name: "Asha Rao", initials: "AR", hint: "Grade 9-B", score: "95%", status: { label: "Shortlisted", tone: "success" } },
				{ id: 2, name: "Ben Ito", score: "81%", scoreTone: 4, saved: true },
			],
		},
	},
	{ name: "defaults, no items", component: "EcoRowGroup", props: { title: "Empty band" } },
	{
		name: "actions slot per item",
		component: "EcoRowGroup",
		props: { title: "Band", items: [{ id: "x", name: "Xi" }, { id: "y", name: "Yan" }] },
		vueSlots: { actions: (({ item }: { item: { name: string } }) => h("button", { type: "button" }, `Pick ${item.name}`)) as never },
		react: { renderActions: ({ item }: { item: { name: string } }) => <button type="button">{`Pick ${item.name}`}</button> },
	},
	{
		name: "rows in the default slot",
		component: "EcoRowGroup",
		props: { title: "Band", tone: 5 },
		vueSlots: { default: () => h("p", "rows") },
		reactChildren: (
			<>
				<p>rows</p>
			</>
		),
	},

	/* Timeline */
	{
		name: "groups",
		component: "EcoTimeline",
		props: {
			groups: [
				{
					when: "2024",
					tile: "v4",
					title: "Release 4",
					heading: "Platform",
					entries: [
						{ title: "4.12", span: "Jul 2024 – Present", meta: ["2 yrs", "Stable"], description: "Current release." },
						{ title: "4.11", meta: ["Retired"] },
						{ title: "4.10" },
					],
				},
				{ title: "Release 3" },
			],
		},
	},
	{
		name: "trail",
		component: "EcoTimeline",
		props: {
			variant: "trail",
			label: "Evidence for the price",
			level: 4,
			stages: [
				{
					title: "Supplier invoice",
					status: { label: "Source", tone: "accent", dot: true },
					meta: ["invoice.pdf", "page 2", "row 14"],
					body: ["Unit price 4.20.", "Quantity 12."],
					values: [
						{ term: "Unit", detail: "4.20" },
						{ term: "Qty", detail: "12" },
					],
					link: { label: "Open invoice", href: "/inv" },
				},
				{ title: "Ledger", status: { label: "Matched" } },
				{ title: "Report" },
			],
		},
		vue: { class: "x" },
		react: { className: "x" },
	},
	{ name: "empty trail", component: "EcoTimeline", props: { variant: "trail" } },

	/* LeaderRow */
	{ name: "plain", component: "EcoLeaderRow", props: { name: "Asha Rao" } },
	{ name: "ranked top with status", component: "EcoLeaderRow", props: { name: "Asha Rao", hint: "Grade 9-B · 98.4%", initials: "AR", rank: 1, top: true, status: { label: "Leader", tone: "success" } } },
	{ name: "rank zero, status without dot", component: "EcoLeaderRow", props: { name: "Ben", rank: 0, status: { label: "New", dot: false } } },
	{ name: "selectable", component: "EcoLeaderRow", props: { name: "Cy", rank: "2", selectable: true } },
	{ name: "selectable, selected, top", component: "EcoLeaderRow", props: { name: "Dee", selectable: true, selected: true, top: true, initials: "D" } },
	{
		name: "slots: avatar and badge",
		component: "EcoLeaderRow",
		props: { name: "Eve", initials: "E", status: { label: "x" } },
		vueSlots: { avatar: () => h("span", { class: "avatar" }, "E2"), badge: () => h("span", { class: "badge" }, "Custom") },
		react: { avatar: <span className="avatar">E2</span>, badge: <span className="badge">Custom</span> },
	},

	/* Checklist */
	{
		name: "steps and parts",
		component: "EcoChecklist",
		props: {
			steps: [{ label: "States the law", score: "1 / 1" }, { label: "Units", met: false, score: "0 / 1" }, { label: "Working shown" }],
			parts: [
				{ label: "Recall", formula: "10 × 1", tag: "Remember", value: 10 },
				{ label: "Apply", value: "7.5" },
			],
		},
	},
	{ name: "empty with slot", component: "EcoChecklist", vueSlots: { default: () => h("p", "More") }, reactChildren: <p>More</p> },

	/* SourceRow */
	{ name: "placeholder spine", component: "EcoSourceRow", props: { title: "Physics 11", extent: "412 pages", status: { label: "Indexed", tone: "success" } } },
	{ name: "colour spine, no extent", component: "EcoSourceRow", props: { title: "Chemistry", coverColor: "var(--p3)", status: { label: "Indexing", tone: "accent", dot: false } } },
	{ name: "image spine", component: "EcoSourceRow", props: { title: "Biology", coverImage: "/covers/bio.png", coverColor: "red" } },
	{
		name: "badge slot",
		component: "EcoSourceRow",
		props: { title: "Maths" },
		vueSlots: { badge: () => h("span", { class: "badge badge--quiet" }, "Not uploaded") },
		react: { badge: <span className="badge badge--quiet">Not uploaded</span> },
	},

	/* Findings */
	{
		name: "tones, bold runs and links",
		component: "EcoFindings",
		props: {
			items: [
				{ tone: "danger", text: "**West** sales fell **18%**", link: { label: "See West rows", href: "/west" } },
				{ tone: "warning", text: "Returns rose" },
				{ tone: "success", text: "**North** on target", link: { label: "North", href: "/n" } },
				{ text: "Plain note" },
			],
		},
	},
	{ name: "compact, custom label", component: "EcoFindings", props: { compact: true, label: "Sales findings", items: [{ text: "One" }] } },

	/* QuestionItem */
	{
		name: "sources, tag, marks",
		component: "EcoQuestionItem",
		props: { number: 3, question: "State Newton's second law.", marks: 5, sources: ["NCERT Physics 11 · ch 5.4", "CBSE 2023"], tag: "Remember" },
	},
	{ name: "one mark, steps", component: "EcoQuestionItem", props: { number: "4a", question: "Define work.", marks: 1, steps: [{ label: "Force × distance", score: "1 / 1" }] } },
	{ name: "string marks, tag only", component: "EcoQuestionItem", props: { number: 5, marks: "Bonus", tag: "Apply" } },
	{ name: "zero marks", component: "EcoQuestionItem", props: { number: 6, question: "Q", marks: 0 } },
	{
		name: "slots: default and footer",
		component: "EcoQuestionItem",
		props: { number: 7, question: "ignored" },
		vueSlots: { default: () => h("em", "Rich question"), footer: () => h("p", { class: "caption" }, "Footer") },
		reactChildren: <em>Rich question</em>,
		react: { footer: <p className="caption">Footer</p> },
	},

	/* Stat / Kpi / ValueChange */
	{ name: "value with delta up", component: "EcoStat", props: { label: "Requests closed", value: 128, delta: "32%" } },
	{ name: "zero value, delta down", component: "EcoStat", props: { value: 0, delta: "4%", trend: "down" } },
	{
		name: "segments",
		component: "EcoStat",
		props: {
			label: "Channels",
			segments: [
				{ label: "Email", value: 52 },
				{ label: "Chat", value: 30, display: "30 (est.)" },
				{ label: "Phone", value: 18, color: "#123456" },
				{ label: "A", value: 1 },
				{ label: "B", value: 1 },
				{ label: "C", value: 1 },
				{ label: "D", value: 1 },
			],
		},
	},
	{
		name: "actions slot only",
		component: "EcoStat",
		vueSlots: { actions: () => h("div", { class: "wknav" }, "This week") },
		react: { actions: <div className="wknav">This week</div> },
	},
	{ name: "nothing", component: "EcoStat" },
	{ name: "full", component: "EcoKpi", props: { label: "Revenue", icon: "money-dollar-circle-line", value: "$4.82M", delta: "Up 6.1%", vs: "vs April", judgement: "good", hint: "Net of refunds" } },
	{ name: "heading label, flat, ri- icon", component: "EcoKpi", props: { label: "Seats", icon: "ri-user-line", value: 0, delta: "Unchanged", trend: "flat", level: 3 } },
	{ name: "down, bad", component: "EcoKpi", props: { label: "Churn", value: "2.1%", delta: "Down 0.4%", trend: "down", judgement: "bad" } },
	{ name: "loading", component: "EcoKpi", props: { label: "Revenue", icon: "money-dollar-circle-line", value: "$4.82M", loading: true, level: 2 } },
	{ name: "from and to", component: "EcoValueChange", props: { from: "4.20", to: "4.44", change: "+5.6%", tone: "success" } },
	{ name: "value alone", component: "EcoValueChange", props: { to: 12 } },
	{ name: "new, custom sentence", component: "EcoValueChange", props: { to: "9", change: "New", tone: "accent", label: "New value 9" } },
	{ name: "zero from, no change", component: "EcoValueChange", props: { from: 0, to: 0 } },

	/* Table */
	{ name: "basic with caption", component: "EcoTable", props: { columns, rows, caption: "Open requests" } },
	{ name: "fill, scroll label", component: "EcoTable", props: { columns, rows, fill: true, scrollLabel: "Open requests" } },
	{ name: "client: fill", component: "EcoTable", mode: "client", props: { columns, rows, fill: true } },
	{
		name: "compact, sticky, nowrap, fixed, widths, sr label",
		component: "EcoTable",
		props: {
			columns: [
				{ key: "name", label: "Request", width: "40%" },
				{ key: "age", label: "Age", numeric: true, srLabel: true, width: "80px" },
			],
			rows,
			compact: true,
			sticky: true,
			nowrap: true,
			fixed: true,
		},
	},
	{ name: "sorted by age ascending (nulls last)", component: "EcoTable", props: { columns, rows, sort: { key: "age", dir: "asc" } } },
	{ name: "sorted by name descending (case-insensitive)", component: "EcoTable", props: { columns, rows, sort: { key: "name", dir: "desc" } } },
	{
		name: "sorted with sortValue",
		component: "EcoTable",
		props: { columns: [{ key: "name", label: "Request", sortable: true, sortValue: (r: EcoTableRow) => String(r.owner ?? "") }], rows, sort: { key: "name", dir: "asc" } },
	},
	{ name: "manual sort keeps row order", component: "EcoTable", props: { columns, rows, sort: { key: "age", dir: "desc" }, manualSort: true } },
	{ name: "sort on an unknown column", component: "EcoTable", props: { columns, rows, sort: { key: "nope", dir: "asc" } } },
	{ name: "selectable, none selected", component: "EcoTable", props: { columns, rows, selectable: true, rowLabel: (r: EcoTableRow) => `request ${r.id}` } },
	{ name: "selectable, some selected (indeterminate)", component: "EcoTable", props: { columns, rows, selectable: true, selected: ["b", "zz"] } },
	{ name: "selectable, all selected", component: "EcoTable", props: { columns, rows, selectable: true, selected: ["a", "b", "c", "d"], selectAllLabel: "Select page" } },
	{ name: "loading", component: "EcoTable", props: { columns, rows, selectable: true, expandable: true, loading: true, loadingRows: 7 } },
	{
		name: "empty with slot",
		component: "EcoTable",
		props: { columns, rows: [], selectable: true },
		vueSlots: { empty: () => h("p", { class: "caption" }, "No requests yet.") },
		react: { empty: <p className="caption">No requests yet.</p> },
	},
	{ name: "empty without slot", component: "EcoTable", props: { columns, rows: [], selectable: true } },
	{
		name: "expandable, one open",
		component: "EcoTable",
		props: { columns, rows, expandable: true, expanded: ["b"] },
		vueSlots: { expanded: detailVue as never },
		react: { renderExpanded: detailReact },
	},
	{
		name: "expandable function, label functions, selectable",
		component: "EcoTable",
		props: {
			columns,
			rows,
			selectable: true,
			selected: ["c"],
			expandable: (r: EcoTableRow) => (r.age ?? 0) > 4,
			expanded: ["a", "b", "c"],
			expandLabel: "Details zu",
			collapseLabel: (r: EcoTableRow) => `${r.name} schließen`,
			expandColumnLabel: "Mehr",
		},
		vueSlots: { expanded: detailVue as never },
		react: { renderExpanded: detailReact },
	},
	{
		name: "expanded and sorted: detail stays under its row",
		component: "EcoTable",
		props: { columns, rows, expandable: true, expanded: ["b"], sort: { key: "age", dir: "asc" } },
		vueSlots: { expanded: detailVue as never },
		react: { renderExpanded: detailReact },
	},
	{
		name: "pinned, row header, selectable, expandable",
		component: "EcoTable",
		props: { columns, rows, pinFirst: true, pinLast: true, rowHeader: true, selectable: true, expandable: true, expanded: ["a"] },
		vueSlots: { expanded: detailVue as never },
		react: { renderExpanded: detailReact },
	},
	{ name: "pinned in another wrapper (no table--pinned)", component: "EcoTable", props: { columns, rows, pinFirst: true, wrapClass: "dtable__scroll" } },
	{
		name: "cell and head slots",
		component: "EcoTable",
		props: { columns, rows, rowKey: (r: EcoTableRow) => `k-${r.id}` },
		vueSlots: {
			"cell-name": (({ row, index }: CellScope) => [h("span", { class: "table__t" }, String(row.name)), h("span", { class: "table__s" }, `#${index}`)]) as never,
			"cell-actions": (({ row }: CellScope) => h("button", { class: "iconbtn iconbtn--sm", type: "button", "aria-label": `Open ${row.name}` })) as never,
			"head-age": (({ column }: { column: EcoTableColumn }) => h("abbr", { title: "Days open" }, column.label)) as never,
		},
		react: {
			renderCell: {
				name: ({ row, index }: CellScope) => (
					<>
						<span className="table__t">{String(row.name)}</span>
						<span className="table__s">{`#${index}`}</span>
					</>
				),
				actions: ({ row }: CellScope) => <button className="iconbtn iconbtn--sm" type="button" aria-label={`Open ${row.name}`}></button>,
			},
			renderHead: { age: ({ column }: { column: EcoTableColumn }) => <abbr title="Days open">{column.label}</abbr> },
		},
	},
	{ name: "extra class, style and attribute", component: "EcoTable", props: { columns, rows: rows.slice(0, 1) }, vue: { class: "x", style: { maxHeight: "200px" }, "data-x": "1" }, react: { className: "x", style: { maxHeight: "200px" }, "data-x": "1" } },
	{ name: "client: selected and expanded", component: "EcoTable", mode: "client", props: { columns, rows, selectable: true, selected: ["a", "b", "c", "d"], expandable: true, expanded: ["c"] }, vueSlots: { expanded: detailVue as never }, react: { renderExpanded: detailReact } },

	/* DataTable */
	{
		name: "title, count, tools, bar, footer, sorted",
		component: "EcoDataTable",
		props: { title: "Open requests", count: "1,284", columns, rows, sort: { key: "age", dir: "desc" }, maxHeight: "330px" },
		vueSlots: { tools: () => h("button", { type: "button" }, "Refresh"), bar: () => h("div", { class: "dtable__find" }, "Search"), footer: () => h("div", { class: "pager" }, "1–4 of 4") },
		react: {
			tools: <button type="button">Refresh</button>,
			bar: <div className="dtable__find">Search</div>,
			footer: <div className="pager">1–4 of 4</div>,
		},
	},
	{
		name: "selection bar with actions",
		component: "EcoDataTable",
		props: { title: "Open requests", columns, rows, selectable: true, selected: ["a", "c"], pinFirst: true, pinLast: true, label: "Requests", caption: "All requests", clearLabel: "Clear" },
		vueSlots: {
			actions: (({ selected }: { selected: unknown[] }) => h("button", { class: "btn btn--danger btn--sm", type: "button" }, `Delete ${selected.length} requests`)) as never,
			tools: () => h("button", { type: "button" }, "Hidden while selecting"),
		},
		react: {
			renderActions: ({ selected }: { selected: unknown[] }) => <button className="btn btn--danger btn--sm" type="button">{`Delete ${selected.length} requests`}</button>,
			tools: <button type="button">Hidden while selecting</button>,
		},
	},
	{ name: "fill", component: "EcoDataTable", props: { title: "Quotes", fill: true, columns, rows } },
	{ name: "client: fill takes its height", component: "EcoDataTable", mode: "client", props: { title: "Quotes", fill: true, columns, rows } },
	{ name: "count without title or tools", component: "EcoDataTable", props: { count: 3, columns, rows, sticky: false, nowrap: false, rowHeader: false, compact: true } },
	{ name: "loading", component: "EcoDataTable", props: { title: "Open requests", columns, rows: [], loading: true } },
	{ name: "error with Retry", component: "EcoDataTable", props: { title: "Open requests", columns, rows, error: "The server took too long." } },
	{
		name: "error with custom actions and title",
		component: "EcoDataTable",
		props: { error: "Timed out.", errorTitle: "Nope." },
		vueSlots: { "error-actions": () => h("button", { type: "button" }, "Clear sorting") },
		react: { errorActions: <button type="button">Clear sorting</button> },
	},
	{
		name: "empty slot",
		component: "EcoDataTable",
		props: { title: "Open requests", columns, rows: [] },
		vueSlots: { empty: () => h("div", { class: "empty" }, "No matches") },
		react: { empty: <div className="empty">No matches</div> },
	},
	{ name: "no rows, no empty slot", component: "EcoDataTable", props: { title: "Open requests", columns, rows: [] } },
	{
		name: "framing a tree table",
		component: "EcoDataTable",
		props: { title: "Units", maxHeight: "200px" },
		vueSlots: { default: () => h("table", { class: "table" }, [h("tbody", [h("tr", [h("td", "x")])])]) },
		reactChildren: (
			<table className="table">
				<tbody>
					<tr>
						<td>x</td>
					</tr>
				</tbody>
			</table>
		),
	},
	{
		name: "expandable with cell slot",
		component: "EcoDataTable",
		props: { title: "Open requests", columns, rows, selectable: true, expandable: true, expanded: ["d"], compact: true },
		vueSlots: { expanded: detailVue as never, "cell-name": (({ row }: CellScope) => h("b", String(row.name))) as never },
		react: { renderExpanded: detailReact, renderCell: { name: ({ row }: CellScope) => <b>{String(row.name)}</b> } },
	},

	/* TreeTable */
	{ name: "collapsed", component: "EcoTreeTable", props: { columns: ttColumns, rows: ttRows, caption: "Units; a row with a toggle lists its children below it." } },
	{ name: "open levels: repeat, loading, error, more", component: "EcoTreeTable", props: { columns: ttColumns, rows: ttRows, expanded: ["north", "leeds", "york", "hull"], compact: true, sticky: true } },
	{ name: "empty and children-less levels", component: "EcoTreeTable", props: { columns: ttColumns, rows: ttRows, expanded: ["south", "west"], nowrap: false, repeatText: "Repeats." } },
	{
		name: "cell and more slots",
		component: "EcoTreeTable",
		props: { columns: ttColumns, rows: ttRows, expanded: ["north"] },
		vueSlots: {
			"cell-name": (({ row, depth }: { row: EcoTreeTableRow; depth: number }) => h("b", `${String(row.cells.name)} @${depth}`)) as never,
			"cell-staff": (({ value }: { value: unknown }) => h("i", String(value))) as never,
			more: (({ row }: { row: EcoTreeTableRow }) => h("a", { href: `/more/${row.id}` }, "More")) as never,
		},
		react: {
			renderCell: {
				name: ({ row, depth }: { row: EcoTreeTableRow; depth: number }) => <b>{`${String(row.cells.name)} @${depth}`}</b>,
				staff: ({ value }: { value: unknown }) => <i>{String(value)}</i>,
			},
			renderMore: ({ row }: { row: EcoTreeTableRow }) => <a href={`/more/${row.id}`}>More</a>,
		},
	},
	{
		name: "framed in a DataTable",
		component: "EcoDataTable",
		props: { title: "Units" },
		vueSlots: { default: () => h(VueTreeTable, { columns: ttColumns, rows: ttRows, expanded: ["north"] }) },
		reactChildren: <EcoTreeTable columns={ttColumns} rows={ttRows} expanded={["north"]} />,
	},

	/* TreeView */
	{ name: "navigation: path, current, collapsed branch", component: "EcoTreeView", props: { nodes: tree, label: "Hierarchy of North region" } },
	{ name: "navigation: open branches and states", component: "EcoTreeView", props: { nodes: tree, label: "Hierarchy", tight: true, expanded: ["leeds", "york", "hull", "bath"] } },
	{ name: "navigation: maxDepth", component: "EcoTreeView", props: { nodes: tree, labelledby: "h1", maxDepth: 2, expanded: ["leeds"] } },
	{ name: "selectable, single", component: "EcoTreeView", props: { nodes: pick, label: "Pick a depot", selectable: true, expanded: ["leeds"], selected: "central" } },
	{ name: "selectable, multiple, parents", component: "EcoTreeView", props: { nodes: pick, label: "Pick", selectable: true, multiple: true, selectParents: true, selected: ["york", "kirkstall"] } },
	{ name: "selectable over the navigation fixture", component: "EcoTreeView", props: { nodes: tree, selectable: true, expanded: ["north", "leeds", "hull"] } },
	{ name: "client: selectable, roving tab stop", component: "EcoTreeView", mode: "client", props: { nodes: pick, selectable: true, expanded: ["leeds"], selected: ["kirkstall"] } },
] satisfies ParityCase[];
