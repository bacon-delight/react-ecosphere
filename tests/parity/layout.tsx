import { h } from "vue";
import type { ParityCase } from "./types";

const accountMenuItems = [
	{ label: "Profile", value: "profile", icon: "user-line" },
	{ type: "separator" as const },
	{ label: "Sign out", value: "signout", icon: "logout-box-r-line", danger: true },
];

const messages = [
	{ day: "Today" },
	{ text: "Hey, are the bus passes ready?", time: "9:41 AM" },
	{ text: "Two of them, yes.", mine: true, time: "9:44 AM" },
	{ text: "Can we rotate them?", mine: true, time: "9:44 AM", id: "m3" },
	{ text: "Sure.", who: "Kiara C.", initials: "KC" },
];

const days = [
	{ label: "Mon", date: 14, today: true },
	{ label: "Tue", date: 15 },
	{ label: "Wed" },
];
const rows = [
	{ label: "P1 · 8:00", start: "8:00", end: "8:50" },
	{ label: "P2 · 8:50", start: "8:50", end: "9:40" },
	{ start: "9:40", end: "10:00", break: true },
	{ start: "10:00", end: "10:50" },
	{ start: "11:00", end: "11:40", break: "Lunch" },
];
const events = [
	{ day: 0, start: "8:50", end: "9:40", title: "English", hint: "Ms Rao · 204", subject: 3, crit: true },
	{ day: 0, start: "8:00", end: "9:40", title: "Double maths", subject: 1, id: "dbl" },
	{ day: 1, start: "8:20", end: "8:50", title: "Late start", subject: 2, warn: true, now: true },
	{ day: 2, start: "10:00", end: "10:55", title: "Gap end", subject: 6 },
	{ day: 2, start: "7:00", end: "12:00", title: "All day" },
];
const slots = [
	{ day: 1, start: "8:50", end: "9:40" },
	{ day: 2, start: "8:00", end: "8:50", label: "+ Cover" },
];

export default [
	{ name: "default lockup", component: "EcoAppShell" },
	{ name: "content tag div", component: "EcoAppShell", props: { contentTag: "div" } },
	{
		name: "brand, suffix, where, rail, open, attributes on main",
		component: "EcoAppShell",
		props: { brand: "logiforma", brandSuffix: "Campus", where: "Requests", rail: true, open: true, sidebarLabel: "School", navLabel: "Sections" },
		vue: { class: "x", "data-x": "1" },
		react: { className: "x", "data-x": "1" },
		children: "Work area",
	},
	{
		name: "every slot",
		component: "EcoAppShell",
		props: { brandLetter: "Q" },
		vueSlots: {
			brand: () => h("img", { class: "logo", alt: "Acme" }),
			nav: () => h("a", { class: "nav-item", href: "/" }, "Home"),
			"sidebar-foot": () => h("span", { class: "foot" }, "v1"),
			topbar: () => h("h1", { class: "topbar__where" }, "Custom"),
			"topbar-end": () => h("button", { type: "button" }, "Account"),
		},
		react: {
			lockup: <img className="logo" alt="Acme" />,
			nav: <a className="nav-item" href="/">Home</a>,
			sidebarFoot: <span className="foot">v1</span>,
			topbar: <h1 className="topbar__where">Custom</h1>,
			topbarEnd: <button type="button">Account</button>,
		},
	},

	{
		name: "floating island topbar with auto-hide, user at the end",
		component: "EcoAppShell",
		props: { topbarStyle: "island", topbarAutoHide: true, where: "Requests" },
		vueSlots: { user: () => h("button", { class: "avatar", type: "button" }, "AJ") },
		react: { user: <button className="avatar" type="button">AJ</button> },
	},
	{ name: "inset topbar", component: "EcoAppShell", props: { topbarStyle: "inset" } },
	{
		name: "no topbar: user in the sidebar foot",
		component: "EcoAppShell",
		props: { topbarStyle: "none" },
		vueSlots: { user: () => h("button", { class: "avatar", type: "button" }, "AJ"), "sidebar-foot": () => h("span", { class: "foot" }, "v1") },
		react: { user: <button className="avatar" type="button">AJ</button>, sidebarFoot: <span className="foot">v1</span> },
	},
	{
		name: "user placement sidebar, with a topbar",
		component: "EcoAppShell",
		props: { userPlacement: "sidebar" },
		vueSlots: { user: () => h("button", { class: "avatar", type: "button" }, "AJ") },
		react: { user: <button className="avatar" type="button">AJ</button> },
	},
	{
		name: "user placement topbar, no topbar style",
		component: "EcoAppShell",
		props: { userPlacement: "topbar", topbarStyle: "none" },
		vueSlots: { user: () => h("button", { class: "avatar", type: "button" }, "AJ") },
		react: { user: <button className="avatar" type="button">AJ</button> },
	},
	{ name: "no topbar, no user: rail button alone", component: "EcoAppShell", props: { topbarStyle: "none" } },

	{ name: "name and detail", component: "EcoAccountMenu", props: { name: "Alex Jordan", detail: "Owner", items: accountMenuItems } },
	{ name: "name only", component: "EcoAccountMenu", props: { name: "alex jordan smith", items: accountMenuItems } },
	{ name: "initials, photo and label", component: "EcoAccountMenu", props: { name: "Alex Jordan", detail: "alex@example.com", initials: "XY", label: "Your account", items: accountMenuItems } },
	{ name: "client: photo", component: "EcoAccountMenu", mode: "client", props: { name: "Alex Jordan", src: "/a.png", items: accountMenuItems } },
	{ name: "head slot", component: "EcoAccountMenu", props: { name: "Alex Jordan", items: accountMenuItems }, vueSlots: { head: () => h("p", { class: "mine" }, "Signed in") }, react: { head: <p className="mine">Signed in</p> } },
	{ name: "active with icon and count", component: "EcoNavItem", props: { label: "Requests", icon: "mail-line", href: "/requests", active: true, count: 4 } },
	{ name: "inactive, string count", component: "EcoNavItem", props: { label: "Search", href: "/search", count: "12" } },
	{ name: "empty count is hidden", component: "EcoNavItem", props: { label: "Search", href: "/search", count: "" } },
	{ name: "to without a router becomes the href", component: "EcoNavItem", props: { label: "Dashboard", to: "/dashboard" } },
	{ name: "object to without a router is #", component: "EcoNavItem", props: { label: "Dashboard", to: { name: "dashboard" } } },
	{ name: "no destination", component: "EcoNavItem", props: { label: "Inbox" }, children: "Inbox (new)" },
	{ name: "extra class", component: "EcoNavItem", props: { label: "A", href: "/a" }, vue: { class: "x", target: "_blank" }, react: { className: "x", target: "_blank" } },

	{ name: "label", component: "EcoNavSection", props: { label: "Records" } },
	{ name: "slot", component: "EcoNavSection", children: "Settings" },

	{ name: "eyebrow and title", component: "EcoMasthead", props: { eyebrow: "2025–26 · Term 2", title: "St. Xavier's Collegiate School" } },
	{ name: "title slot, h2, content", component: "EcoMasthead", props: { as: "h2" }, slots: { title: "Northwind Academy" }, vueSlots: { default: () => h("button", { type: "button" }, "Switch") }, reactChildren: <button type="button">Switch</button> },
	{ name: "pinned tight (keyframes seeked inline)", component: "EcoMasthead", props: { eyebrow: "2025–26", title: "Northwind", tight: true }, mode: "client" },
	{ name: "pinned at rest (keyframes seeked inline)", component: "EcoMasthead", props: { eyebrow: "2025–26", title: "Northwind", rest: true }, mode: "client" },

	{ name: "full", component: "EcoPageHeader", props: { eyebrow: "Operations", title: "Requests", description: "Everything waiting on an owner." }, vueSlots: { actions: () => h("button", { class: "btn btn--primary", type: "button" }, "New") }, react: { actions: <button className="btn btn--primary" type="button">New</button> } },
	{ name: "title only, h1", component: "EcoPageHeader", props: { title: "Settings", as: "h1" } },
	{ name: "slots", component: "EcoPageHeader", slots: { eyebrow: "E", title: "T", description: "D" } },

	{ name: "default", component: "EcoPageGrid", children: "cards" },
	{ name: "rail as section", component: "EcoPageGrid", props: { layout: "rail", tag: "section" }, children: "x" },
	{ name: "studio", component: "EcoPageGrid", props: { layout: "studio" }, vue: { class: "x" }, react: { className: "x" } },

	{ name: "title and action", component: "EcoSection", props: { title: "Upcoming" }, vueSlots: { action: () => h("a", { class: "link", href: "/all" }, "View all"), default: () => "Body" }, react: { action: <a className="link" href="/all">View all</a> }, reactChildren: "Body" },
	{ name: "h2 in a div", component: "EcoSection", props: { title: "Notes", as: "h2", tag: "div" } },

	{ name: "body only", component: "EcoCard", children: "Body" },
	{ name: "fill", component: "EcoCard", props: { title: "Logs", fill: true }, children: "Body" },
	{ name: "client: fill", component: "EcoCard", mode: "client", props: { title: "Logs", fill: true }, children: "Body" },
	{ name: "title", component: "EcoCard", props: { title: "Upcoming" }, children: "Body" },
	{ name: "title h3 with actions, section", component: "EcoCard", props: { title: "Upcoming", as: "h3", tag: "section" }, vueSlots: { actions: () => h("button", { class: "link", type: "button" }, "Calendar") }, react: { actions: <button className="link" type="button">Calendar</button> } },
	{ name: "eyebrow and title", component: "EcoCard", props: { eyebrow: "Requests closed", title: "18" }, children: "x" },
	{
		name: "eyebrow, head, actions, footer, bodyStyle",
		component: "EcoCard",
		props: { eyebrow: "Requests closed" },
		vue: { bodyStyle: { paddingTop: "6px" } },
		react: { bodyStyle: { paddingTop: "6px" }, head: <div className="stat__value">18</div>, actions: <div className="wknav">nav</div>, footer: <div className="card__foot">f</div> },
		vueSlots: { head: () => h("div", { class: "stat__value" }, "18"), actions: () => h("div", { class: "wknav" }, "nav"), footer: () => h("div", { class: "card__foot" }, "f") },
	},
	{ name: "footer action", component: "EcoCard", props: { title: "Applications" }, children: "Body", vueSlots: { footer: () => h("button", { class: "btn", type: "button" }, "View details") }, react: { footer: <button className="btn" type="button">View details</button> } },
	{ name: "flush footer", component: "EcoCard", props: { title: "Applications", flushFooter: true }, children: "Body", vueSlots: { footer: () => h("nav", "pager") }, react: { footer: <nav>pager</nav> } },
	{ name: "head slot without eyebrow", component: "EcoCard", props: { title: "T" }, vueSlots: { head: () => h("span", "h") }, react: { head: <span>h</span> } },
	{ name: "flush", component: "EcoCard", props: { flush: true, title: "Table" }, children: "rows" },
	{ name: "flush with bodyStyle", component: "EcoCard", props: { flush: true }, vue: { bodyStyle: { minHeight: "40px" } }, react: { bodyStyle: { minHeight: "40px" } } },
	{ name: "slot title and eyebrow", component: "EcoCard", slots: { eyebrow: "E", title: "T" } },
	{ name: "title and subtitle", component: "EcoCard", props: { title: "Running cost", subtitle: "What the platform costs to run, before any tenant" }, children: "Body" },
	{ name: "eyebrow, title, subtitle, head and actions", component: "EcoCard", props: { eyebrow: "Platform", title: "Running cost", subtitle: "Before any tenant" }, vueSlots: { head: () => h("div", { class: "stat__value" }, "18"), actions: () => h("button", { class: "link", type: "button" }, "All") }, react: { head: <div className="stat__value">18</div>, actions: <button className="link" type="button">All</button> } },
	{ name: "subtitle alone", component: "EcoCard", props: { subtitle: "Before any tenant" }, children: "Body" },
	{ name: "subtitle node", component: "EcoCard", props: { title: "Running cost" }, vueSlots: { subtitle: () => h("b", "Before any tenant") }, react: { subtitle: <b>Before any tenant</b> } },

	{ name: "plain", component: "EcoDivider" },
	{ name: "plain first", component: "EcoDivider", props: { first: true } },
	{ name: "label", component: "EcoDivider", props: { label: "Guardian details" } },
	{ name: "centred first label", component: "EcoDivider", props: { label: "Fees", align: "center", first: true } },
	{ name: "slot label", component: "EcoDivider", vueSlots: { default: () => h("span", "Fees") }, reactChildren: <span>Fees</span> },

	{ name: "line with highlight", component: "EcoHero", props: { eyebrow: "Saturday, 8 August", count: 14, unit: "requests", line: "are waiting on", highlight: "an owner", lineEnd: "this week", sub: "Six are past their SLA." } },
	{ name: "count zero, no line", component: "EcoHero", props: { count: 0 } },
	{ name: "unit only, h2 line end", component: "EcoHero", props: { unit: "today", lineEnd: "all clear", as: "h2" } },
	{
		name: "panel, cta, foot and slots",
		component: "EcoHero",
		props: { panelCount: 3, panelLabel: "Reminders due", count: "1.2k" },
		vueSlots: {
			eyebrow: () => "Today",
			line: () => ["A ", h("span", { class: "hi" }, "custom"), " line"],
			sub: () => h("b", "Sub"),
			cta: () => h("button", { class: "btn btn--onfill", type: "button" }, "Go"),
			default: () => h("p", "More"),
			panel: () => h("button", { class: "prow", type: "button" }, "Row"),
			"panel-foot": () => h("a", { href: "/all" }, "All"),
		},
		react: {
			eyebrow: "Today",
			line: <>A <span className="hi">custom</span> line</>,
			sub: <b>Sub</b>,
			cta: <button className="btn btn--onfill" type="button">Go</button>,
			panel: <button className="prow" type="button">Row</button>,
			panelFoot: <a href="/all">All</a>,
		},
		reactChildren: <p>More</p>,
	},
	{ name: "panel label only", component: "EcoHero", props: { panelLabel: "Due" } },

	{ name: "button", component: "EcoHeroPanelRow", props: { name: "Kiara Casmer", hint: "api.internal · 6 days" } },
	{ name: "link with initials", component: "EcoHeroPanelRow", props: { name: "Analytics warehouse sync", initials: "AW", href: "/r/1" } },
	{ name: "slot name", component: "EcoHeroPanelRow", props: { name: "x y z" }, children: "Custom" },

	{ name: "messages", component: "EcoThread", props: { name: "Kiara Casmer", hint: "Guardian · Grade 8", messages } },
	{
		name: "status, last, flags, height, placeholder, draft",
		component: "EcoThread",
		props: { name: "Kiara", initials: "K", myInitials: "DD", status: "Open", statusTone: "success", last: "Last reply 2h ago", stacked: true, tint: true, noAvatars: true, stamps: true, placeholder: "Reply", height: "640px", messages: messages.slice(1, 3) },
		vue: { draft: "Hello" },
		react: { draft: "Hello" },
	},
	{ name: "no actions, last only", component: "EcoThread", props: { name: "Kiara", actions: false, last: "Seen" } },
	{
		name: "slots",
		component: "EcoThread",
		props: { name: "Kiara" },
		vueSlots: {
			actions: () => h("button", { type: "button" }, "More"),
			status: () => h("span", { class: "badge badge--warning" }, "Waiting"),
			default: () => h("p", "Custom chat"),
			composer: () => h("div", { class: "chatbox" }, "Read only"),
		},
		react: {
			actions: <button type="button">More</button>,
			status: <span className="badge badge--warning">Waiting</span>,
			composer: <div className="chatbox">Read only</div>,
		},
		reactChildren: <p>Custom chat</p>,
	},
	{ name: "class and style merge", component: "EcoThread", props: { name: "K" }, vue: { class: "x", style: { height: "300px", maxWidth: "40px" } }, react: { className: "x", style: { height: "300px", maxWidth: "40px" } } },

	{ name: "week", component: "EcoTimetable", props: { days, rows, events, slots, now: { day: 0, time: "8:25" }, subjects: ["Maths", "Science", "English"] } },
	{ name: "card, no legend, attrs on ttwrap", component: "EcoTimetable", props: { days: days.slice(0, 1), rows: rows.slice(0, 2), card: true, now: { day: 0, time: "7:00" } }, vue: { class: "x", "data-x": "1" }, react: { className: "x", "data-x": "1" } },
	{ name: "empty rows", component: "EcoTimetable", props: { days, rows: [], events: [{ day: 1, start: "9:00", end: "9:30", title: "Floating" }] } },
] satisfies ParityCase[];
