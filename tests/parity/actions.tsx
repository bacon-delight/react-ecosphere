import type { ParityCase } from "./types";

export default [
	{ name: "primary with icon", component: "EcoButton", props: { variant: "primary", icon: "add-line" }, children: "New request" },
	{ name: "label prop, small danger", component: "EcoButton", props: { variant: "danger", size: "sm", label: "Revoke access" } },
	{ name: "wide tertiary", component: "EcoButton", props: { variant: "tertiary", wide: true }, children: "Cancel" },
	{ name: "string to without a router: plain link", component: "EcoButton", props: { to: "/docs", iconEnd: "arrow-right-line" }, children: "Docs" },
	{ name: "to while loading: a button", component: "EcoButton", props: { to: "/docs", loading: true }, children: "Docs" },
	{ name: "trailing arrow", component: "EcoButton", props: { variant: "onfill", iconEnd: "arrow-right-line" }, children: "Message them" },
	{ name: "disabled", component: "EcoButton", props: { variant: "primary", icon: "add-line", disabled: true }, children: "New request" },
	{ name: "loading", component: "EcoButton", props: { variant: "primary", icon: "save-line", loading: true }, children: "Save changes" },
	{ name: "loading disabled", component: "EcoButton", props: { loading: true, disabled: true }, children: "Export" },
	{ name: "as a link", component: "EcoButton", props: { href: "/docs", icon: "book-line" }, children: "Read the docs" },
	{ name: "link while loading renders a button", component: "EcoButton", props: { href: "/docs", loading: true }, children: "Read the docs" },
	{ name: "submit type", component: "EcoButton", props: { type: "submit", variant: "primary" }, children: "Save" },
	{ name: "extra class and attribute", component: "EcoButton", vue: { class: "extra", "data-x": "1" }, react: { className: "extra", "data-x": "1" }, children: "Go" },

	{ name: "plain", component: "EcoIconButton", props: { label: "Search", icon: "search-line" } },
	{ name: "small outlined with tip and dot", component: "EcoIconButton", props: { label: "Notifications", icon: "notification-3-line", size: "sm", outlined: true, tip: "Notifications", dot: true } },
	{ name: "star toggle, off", component: "EcoIconButton", props: { label: "Add star", labelPressed: "Remove star", star: true } },
	{ name: "star toggle, on", component: "EcoIconButton", props: { label: "Add star", labelPressed: "Remove star", star: true, pressed: true } },
	{ name: "bound toggle, on", component: "EcoIconButton", props: { label: "Pin", icon: "pushpin-line", iconPressed: "pushpin-fill", pressed: true } },
	{ name: "bound toggle, off", component: "EcoIconButton", props: { label: "Pin", icon: "pushpin-line", iconPressed: "pushpin-fill", pressed: false } },
	{ name: "loading", component: "EcoIconButton", props: { label: "Refresh", icon: "refresh-line", loading: true } },
	{ name: "disabled", component: "EcoIconButton", props: { label: "Delete", icon: "delete-bin-line", disabled: true } },

	{ name: "button link", component: "EcoLink", children: "Mark all as read" },
	{ name: "string to without a router: plain link", component: "EcoLink", props: { to: "/plans", arrow: true, label: "See plans" } },
	{ name: "anchor, underlined, arrow", component: "EcoLink", props: { href: "/all", underline: true, arrow: true, label: "View all" } },
	{ name: "disabled anchor", component: "EcoLink", props: { href: "/all", disabled: true }, children: "View all" },
	{ name: "disabled button", component: "EcoLink", props: { disabled: true }, children: "Undo" },

	{ name: "closed", component: "EcoSplitButton", props: { label: "Send", icon: "send-plane-line", menuLabel: "Schedule send", menuId: "m1" } },
	{ name: "open, slot label", component: "EcoSplitButton", props: { menuLabel: "Schedule send", open: true }, children: "Send now" },
	{ name: "disabled", component: "EcoSplitButton", props: { label: "Send", menuLabel: "Schedule send", disabled: true } },
] satisfies ParityCase[];
