import { h } from "vue";
import type { ParityCase } from "./types";

export default [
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
] satisfies ParityCase[];
