import { h } from "vue";
import { useConfirm as vueUseConfirm, useToast as vueUseToast } from "vue-ecosphere";
import { useConfirm, useToast, type EcoMenuItem, type EcoMenuTriggerScope, type EcoNotification, type EcoNotificationTab } from "../../src/lib";
import { confirmStore } from "../../src/lib/components/feedback/useConfirm";
import type { ParityCase } from "./types";

/* A scoped Vue slot (the harness types slots as scope-less). */
type VueSlot = (scope?: never) => unknown;
const scoped = <S,>(fn: (scope: S) => unknown) => fn as unknown as VueSlot;

/* Store-driven hosts. The two packages keep separate stores, so each side is fed its own copy of
   the same state: from a getter on the case's `vue` / `react` props, which the harness reads just
   before it mounts that side. */
type ToastApi = { push: (o: { title: string; description?: string; tone?: "success" | "warning" | "danger" | "info" | "accent"; icon?: string; action?: string; duration?: number; dismissible?: boolean }) => number };
function seedToasts(t: ToastApi) {
	t.push({ title: "Destination added", description: "Primary cluster is receiving traffic.", tone: "success", duration: 0 });
	t.push({ title: "Rotation failed", description: "Nothing changed — retry once they drain.", tone: "danger", action: "View log", duration: 0 });
	t.push({ title: "Rebuilding search index", dismissible: false, duration: 0 });
	t.push({ title: "Certificate expires in 6 days", tone: "warning", icon: "shield-line", duration: 0 });
}
/* `useConfirm` needs a mounted host, so the question is asked just after mounting: on the Vue side
   from a timer; on the React side the moment the host registers. (The harness waits inside an
   async `act`, which holds React's updates until it ends: a question asked from a timer would
   render only then, one frame short of `is-open`.) */
type Ask = (o: { title: string; text?: string; confirmLabel: string; cancelLabel?: string; danger?: boolean }) => Promise<boolean>;
const askSoon = (ask: Ask, o: Parameters<Ask>[0]) => setTimeout(() => void ask(o), 0);
const askOnMount = (o: Parameters<Ask>[0]) => {
	const off = confirmStore.subscribe(() => {
		if (!confirmStore.get().hosts.length) return;
		off();
		void useConfirm()(o);
	});
};

const archive = { title: "Archive 12 requests?", text: "They leave the open list and stop sending reminders.", confirmLabel: "Archive requests" };
const remove = {
	title: "Delete this report?",
	text: "It disappears for everyone. This cannot be undone.",
	confirmLabel: "Delete report",
	cancelLabel: "Keep it",
	danger: true,
};

/* Menu fixtures. */
const accountItems: EcoMenuItem[] = [
	{ label: "Profile", icon: "user-3-line" },
	{ label: "Settings", icon: "settings-3-line" },
	{ type: "separator" },
	{ label: "Sign out", icon: "logout-box-r-line", danger: true },
];
const filterItems: EcoMenuItem[] = [
	{ type: "checkbox", label: "Starred", value: "starred" },
	{ type: "checkbox", label: "Awaiting review", value: "awaiting" },
	{ type: "checkbox", label: "Replied", value: "replied", disabled: true },
];
const rangeItems: EcoMenuItem[] = [
	{ type: "radio", label: "Week", value: "week" },
	{ type: "radio", label: "Month", value: "month" },
	{ type: "radio", label: "All time", value: "all" },
];
const columnItems: EcoMenuItem[] = [{ type: "head", label: "Visible" }, ...["Request", "Owner", "Status"].map((label) => ({ type: "checkbox" as const, label }))];
const vueTrigger = (label: string) =>
	scoped(({ attrs }: { attrs: Record<string, unknown> }) => h("button", { ...attrs, class: "btn btn--secondary btn--sm", type: "button" }, label));
const reactTrigger = (label: string) => ({ attrs }: EcoMenuTriggerScope) => (
	<button {...attrs} className="btn btn--secondary btn--sm" type="button">
		{label}
	</button>
);

/* Notifications fixtures. */
const notifItems: EcoNotification[] = [
	{ id: 1, kind: "reply", category: "rep", title: "Grace Kim", text: "Replied to your request", date: "Aug 8", unread: true },
	{ id: 2, kind: "fup", category: "alr", section: "Needs a follow-up", title: "Adam Woods", text: "Idle for 8 days", date: "Aug 8" },
	{ id: 3, kind: "err", category: "alr", section: "Errors", title: "Message could not be delivered", date: "Aug 5", unread: true },
	{ id: 4, category: "sys", title: "Sync complete", icon: "refresh-line" },
];
const notifTabs: EcoNotificationTab[] = [
	{ key: "all", label: "All" },
	{ key: "rep", label: "Replies", count: 1 },
	{ key: "alr", label: "Alerts", count: 2 },
	{ key: "sys", label: "System" },
	{ key: "arc", label: "Archived", count: 0 },
];

export default [
	/* ── Spinner ─────────────────────────────────────────────────────────────── */
	{ name: "default", component: "EcoSpinner" },
	{ name: "large with caption", component: "EcoSpinner", props: { size: "lg", caption: "Recalculating totals…" } },
	{ name: "decorative", component: "EcoSpinner", props: { size: "sm", label: "" } },
	{ name: "not spinning", component: "EcoSpinner", props: { spinning: false } },
	{
		name: "wrapping content",
		component: "EcoSpinner",
		props: { label: "Refreshing" },
		vueSlots: { default: () => h("p", "Totals") },
		reactChildren: <p>Totals</p>,
	},
	{
		name: "wrapping content, idle",
		component: "EcoSpinner",
		props: { spinning: false },
		vueSlots: { default: () => h("p", "Totals") },
		reactChildren: <p>Totals</p>,
	},

	/* ── Menu ────────────────────────────────────────────────────────────────── */
	{
		name: "actions, closed, with trigger",
		component: "EcoMenu",
		props: { items: accountItems },
		vueSlots: { trigger: vueTrigger("Account") },
		react: { renderTrigger: reactTrigger("Account") },
	},
	{
		name: "checklist, open, right, wide, labelled",
		component: "EcoMenu",
		props: { items: filterItems, open: true, align: "right", wide: true, label: "Filter requests", checked: ["awaiting"] },
	},
	{
		name: "single choice (rangemenu)",
		component: "EcoMenu",
		props: { items: rangeItems, selected: "month", open: true },
		vueSlots: { trigger: vueTrigger("Month") },
		react: { renderTrigger: reactTrigger("Month") },
	},
	{
		name: "scrolling checklist with caption and footer",
		component: "EcoMenu",
		props: { items: columnItems, scroll: true, head: "Columns", label: "Columns", checked: ["Request", "Status"] },
		vueSlots: { foot: scoped(() => h("button", { class: "link link--ul", type: "button" }, "Reset")) },
		react: { renderFoot: () => <button className="link link--ul" type="button">Reset</button> },
	},
	{
		name: "head node, split footer, hand-written entries",
		component: "EcoMenu",
		props: { items: [{ label: "Profile" }], label: "Account" },
		vueSlots: {
			head: () => h("div", { class: "menu__who" }, "Alex Jordan"),
			default: scoped(() => h("button", { class: "menu__opt", role: "menuitem", type: "button", tabindex: -1 }, "Help")),
			foot: scoped(() => [h("span", { class: "menu__who-h" }, "Northwind"), h("button", { class: "link link--ul", type: "button" }, "Switch")]),
		},
		react: {
			head: <div className="menu__who">Alex Jordan</div>,
			children: () => (
				<button className="menu__opt" role="menuitem" type="button" tabIndex={-1}>
					Help
				</button>
			),
			renderFoot: () => (
				<>
					<span className="menu__who-h">Northwind</span>
					<button className="link link--ul" type="button">
						Switch
					</button>
				</>
			),
		},
	},
	{
		name: "empty, extra class and style",
		component: "EcoMenu",
		props: { label: "Empty" },
		vue: { class: "extra", style: { marginLeft: "4px" }, "data-x": "1" },
		react: { className: "extra", style: { marginLeft: "4px" }, "data-x": "1" },
	},

	/* ── Dialog (teleported: client) ─────────────────────────────────────────── */
	{ name: "closed", component: "EcoDialog", props: { title: "Add a destination", confirmLabel: "Add destination" }, mode: "client" },
	{
		name: "open renders nothing inline on the server",
		component: "EcoDialog",
		props: { open: true, title: "Add a destination", confirmLabel: "Add destination" },
	},
	{
		name: "open, not closable: no ×",
		component: "EcoDialog",
		props: { open: true, title: "Before you continue", closable: false, confirmLabel: "Continue" },
		mode: "client",
	},
	{
		name: "open, default footer",
		component: "EcoDialog",
		props: { open: true, title: "Add a destination", subtitle: "Pick one of the destinations already configured.", confirmLabel: "Add destination" },
		mode: "client",
	},
	{
		name: "open, danger, note, body, commit disabled",
		component: "EcoDialog",
		props: {
			open: true,
			danger: true,
			title: "Delete “Cold storage”?",
			note: "* Required",
			confirmLabel: "Delete destination",
			cancelLabel: "Keep it",
			confirmDisabled: true,
			closeLabel: "Dismiss",
		},
		children: "Everything routed here stops on save.",
		mode: "client",
	},
	{
		name: "open, loading",
		component: "EcoDialog",
		props: { open: true, title: "Rotate the API key?", confirmLabel: "Rotate key", confirmLoading: true },
		mode: "client",
	},
	{
		name: "open, wide, footer slot, title and subtitle nodes",
		component: "EcoDialog",
		props: { open: true, wide: true, title: "New class", dismissible: false },
		vueSlots: {
			title: () => h("span", "New class"),
			subtitle: () => ["A class is a ", h("b", "grade level"), "."],
			default: () => h("div", { class: "fgrid" }, "Fields"),
			footer: scoped(() => [
				h("p", { class: "dlg__note" }, "Registers open later."),
				h("span", { class: "sp" }),
				h("button", { class: "btn btn--primary btn--sm", type: "button" }, "Create class"),
			]),
		},
		react: {
			title: <span>New class</span>,
			subtitle: (
				<>
					A class is a <b>grade level</b>.
				</>
			),
			children: <div className="fgrid">Fields</div>,
			renderFooter: () => (
				<>
					<p className="dlg__note">Registers open later.</p>
					<span className="sp"></span>
					<button className="btn btn--primary btn--sm" type="button">
						Create class
					</button>
				</>
			),
		},
		mode: "client",
	},
	{
		name: "open, no footer, note slot ignored without one",
		component: "EcoDialog",
		props: { open: true, title: "Details", note: "Read only" },
		children: "Nothing to commit.",
		mode: "client",
	},

	/* ── Drawer (teleported: client) ─────────────────────────────────────────── */
	{ name: "closed", component: "EcoDrawer", props: { title: "Reminders due" }, mode: "client" },
	{
		name: "open, note and body",
		component: "EcoDrawer",
		props: { open: true, title: "Reminders due", note: "6 people" },
		vueSlots: { default: () => h("article", { class: "taskrow" }, "Adam Woods") },
		reactChildren: <article className="taskrow">Adam Woods</article>,
		mode: "client",
	},
	{
		name: "open, px width, actions, scoped body",
		component: "EcoDrawer",
		props: { open: true, title: "Edit guardian", width: 520, closeLabel: "Close panel", dismissible: false },
		vueSlots: {
			actions: () => h("button", { class: "iconbtn", type: "button", "aria-label": "More" }, [h("i", { class: "ri-more-line", "aria-hidden": "true" })]),
			default: scoped(() => h("p", "Form")),
		},
		react: {
			actions: (
				<button className="iconbtn" type="button" aria-label="More">
					<i className="ri-more-line" aria-hidden="true"></i>
				</button>
			),
			children: () => <p>Form</p>,
		},
		mode: "client",
	},
	{
		name: "open, CSS-length width, title and note nodes",
		component: "EcoDrawer",
		props: { open: true, width: "40rem" },
		vue: { title: "x" },
		react: { title: <span>Student</span>, note: <b>Grade 6</b> },
		vueSlots: { title: () => h("span", "Student"), note: () => h("b", "Grade 6") },
		mode: "client",
	},

	/* ── ComposeModal (teleported: client) ───────────────────────────────────── */
	{ name: "open, empty draft", component: "EcoComposeModal", props: { open: true }, mode: "client" },
	{
		name: "open, filled draft, scheduled",
		component: "EcoComposeModal",
		props: {
			open: true,
			to: "grace.kim@example.com",
			cc: "ops@example.com",
			subject: "Re: your request",
			body: "Thanks for the update.",
			when: "Tomorrow, 09:00",
			title: "Reply",
			sendLabel: "Send reply",
		},
		mode: "client",
	},
	{
		name: "open, sending",
		component: "EcoComposeModal",
		props: { open: true, to: "grace.kim@example.com", body: "Thanks.", sendLoading: true },
		mode: "client",
	},
	{
		name: "open, rail, To slot, not schedulable, send enabled",
		component: "EcoComposeModal",
		props: { open: true, schedulable: false, sendEnabled: true, dismissible: true, toPlaceholder: "To", subjectPlaceholder: "Subject", bodyPlaceholder: "Message" },
		vueSlots: {
			to: () => h("span", { class: "chip" }, "Grace Kim"),
			rail: () => h("dl", { class: "kv" }, [h("dt", "Name"), h("dd", "Grace Kim")]),
		},
		react: {
			toField: <span className="chip">Grace Kim</span>,
			rail: (
				<dl className="kv">
					<dt>Name</dt>
					<dd>Grace Kim</dd>
				</dl>
			),
		},
		mode: "client",
	},

	/* ── Toast ───────────────────────────────────────────────────────────────── */
	{ name: "accent, title only", component: "EcoToast", props: { title: "Rebuilding search index" } },
	{ name: "not live", component: "EcoToast", props: { title: "Saved", live: false } },
	{ name: "success with description", component: "EcoToast", props: { tone: "success", title: "Destination added", description: "Primary cluster is receiving traffic." } },
	{ name: "danger with action", component: "EcoToast", props: { tone: "danger", title: "Rotation failed", action: "View log", dismissLabel: "Close" } },
	{ name: "warning, custom icon, not dismissible", component: "EcoToast", props: { tone: "warning", icon: "shield-line", title: "Certificate expires", dismissible: false } },
	{ name: "info, leaving", component: "EcoToast", props: { tone: "info", title: "Export queued", leaving: true } },
	{
		name: "description and action slots",
		component: "EcoToast",
		props: { title: "Rotation failed", description: "ignored" },
		vueSlots: { default: () => ["Four sessions ", h("b", "remain"), "."], action: () => h("a", { class: "link", href: "/log" }, "View log") },
		reactChildren: (
			<>
				Four sessions <b>remain</b>.
			</>
		),
		react: { action: <a className="link" href="/log">View log</a> },
	},
	{ name: "extra class and attribute", component: "EcoToast", props: { title: "Saved" }, vue: { class: "extra", id: "t1" }, react: { className: "extra", id: "t1" } },
	{ name: "enters on the next frame", component: "EcoToast", props: { tone: "success", title: "Record saved" }, mode: "client" },

	/* ── Toaster (store-driven, teleported) ──────────────────────────────────── */
	{ name: "renders nothing inline on the server", component: "EcoToaster" },
	{ name: "empty stack", component: "EcoToaster", mode: "client" },
	{
		name: "with toasts, newest first",
		component: "EcoToaster",
		get vue() {
			seedToasts(vueUseToast() as unknown as ToastApi);
			return {};
		},
		get react() {
			seedToasts(useToast());
			return {};
		},
		mode: "client",
	},

	/* ── ConfirmHost (store-driven, teleported) ──────────────────────────────── */
	{ name: "idle", component: "EcoConfirmHost" },
	{ name: "idle", component: "EcoConfirmHost", mode: "client" },
	{
		name: "asking",
		component: "EcoConfirmHost",
		get vue() {
			askSoon(vueUseConfirm(), archive);
			return {};
		},
		get react() {
			askOnMount(archive);
			return {};
		},
		mode: "client",
	},
	{
		name: "asking, destructive",
		component: "EcoConfirmHost",
		get vue() {
			askSoon(vueUseConfirm(), remove);
			return {};
		},
		get react() {
			askOnMount(remove);
			return {};
		},
		mode: "client",
	},

	/* ── Notice ──────────────────────────────────────────────────────────────── */
	{
		name: "warning (default) with action",
		component: "EcoNotice",
		props: { title: "You have used all 20 requests on your plan today.", text: "Your limit resets at 9:00 AM.", action: "See plans" },
	},
	{ name: "info", component: "EcoNotice", props: { tone: "info", title: "Term 2 starts on 6 January.", text: "Timetables publish a week before." } },
	{ name: "success, dismissible", component: "EcoNotice", props: { tone: "success", title: "Imported 120 students.", dismissible: true, dismissLabel: "Hide" } },
	{ name: "danger, custom icon", component: "EcoNotice", props: { tone: "danger", icon: "lightbulb-line", text: "Row 18 has no admission number." } },
	{ name: "title only", component: "EcoNotice", props: { title: "Limit reached." } },
	{
		name: "body and action slots",
		component: "EcoNotice",
		props: { title: "3 classes have no teacher.", text: "ignored" },
		vueSlots: { default: () => ["Students see an ", h("em", "empty"), " slot."], action: () => h("a", { class: "link", href: "/assign" }, "Assign") },
		reactChildren: (
			<>
				Students see an <em>empty</em> slot.
			</>
		),
		react: { action: <a className="link" href="/assign">Assign</a> },
	},
	{ name: "extra class and attribute", component: "EcoNotice", props: { text: "Heads up." }, vue: { class: "extra", "data-x": "1" }, react: { className: "extra", "data-x": "1" } },

	/* ── Notifications ───────────────────────────────────────────────────────── */
	{ name: "closed, tabs, grouped overview", component: "EcoNotifications", props: { items: notifItems, tabs: notifTabs } },
	{ name: "open on a category tab", component: "EcoNotifications", props: { items: notifItems, tabs: notifTabs, open: true, tab: "alr" } },
	{
		name: "no tabs, custom labels, nothing unread",
		component: "EcoNotifications",
		props: {
			items: notifItems.map((n) => ({ ...n, unread: false })),
			title: "Inbox",
			markAllLabel: "",
			viewAllLabel: "See everything",
			bellLabel: "Inbox",
		},
	},
	{
		name: "custom trigger, empty tab, no footer",
		component: "EcoNotifications",
		props: { items: notifItems, tabs: notifTabs, tab: "arc", viewAllLabel: "", open: true },
		vueSlots: {
			trigger: scoped(({ attrs }: { attrs: Record<string, unknown> }) => h("button", { ...attrs, class: "btn btn--sm", type: "button" }, "Alerts")),
			empty: scoped(({ tab }: { tab: string }) => h("p", { class: "notif__empty" }, `Nothing in ${tab}`)),
		},
		react: {
			renderTrigger: ({ attrs }: { attrs: object }) => (
				<button {...attrs} className="btn btn--sm" type="button">
					Alerts
				</button>
			),
			renderEmpty: ({ tab }: { tab: string }) => <p className="notif__empty">{`Nothing in ${tab}`}</p>,
		},
	},
	{ name: "extra class and style", component: "EcoNotifications", props: { items: [] }, vue: { class: "extra", style: { marginTop: "2px" } }, react: { className: "extra", style: { marginTop: "2px" } } },

	/* ── Tooltip ─────────────────────────────────────────────────────────────── */
	{
		name: "top (server: no describedby yet)",
		component: "EcoTooltip",
		props: { text: "Copy link" },
		vueSlots: { default: () => h("button", { type: "button", class: "iconbtn", "aria-label": "Copy" }) },
		reactChildren: <button type="button" className="iconbtn" aria-label="Copy"></button>,
	},
	{
		name: "bottom, rich content",
		component: "EcoTooltip",
		props: { placement: "bottom" },
		vueSlots: { default: () => h("button", { type: "button" }, "Save"), content: () => ["Save ", h("kbd", "⌘S")] },
		reactChildren: <button type="button">Save</button>,
		react: {
			content: (
				<>
					Save <kbd>⌘S</kbd>
				</>
			),
		},
	},
	{
		name: "disabled",
		component: "EcoTooltip",
		props: { text: "Copy link", disabled: true },
		vueSlots: { default: () => h("button", { type: "button" }, "Copy") },
		reactChildren: <button type="button">Copy</button>,
	},
	{
		name: "no text: no bubble",
		component: "EcoTooltip",
		vueSlots: { default: () => h("button", { type: "button" }, "Copy") },
		reactChildren: <button type="button">Copy</button>,
	},
	{
		name: "wires the trigger's aria-describedby, keeping its own",
		component: "EcoTooltip",
		props: { text: "Copy link", placement: "end" },
		vue: { class: "extra" },
		react: { className: "extra" },
		vueSlots: { default: () => h("button", { type: "button", class: "iconbtn", "aria-label": "Copy", "aria-describedby": "own-hint" }) },
		reactChildren: <button type="button" className="iconbtn" aria-label="Copy" aria-describedby="own-hint"></button>,
		mode: "client",
	},
	{
		name: "disabled leaves the trigger alone",
		component: "EcoTooltip",
		props: { text: "Copy link", disabled: true },
		vueSlots: { default: () => h("button", { type: "button", "aria-describedby": "own-hint" }, "Copy") },
		reactChildren: (
			<button type="button" aria-describedby="own-hint">
				Copy
			</button>
		),
		mode: "client",
	},
] satisfies ParityCase[];
