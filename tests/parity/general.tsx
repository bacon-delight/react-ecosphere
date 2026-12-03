import type { ParityCase } from "./types";

export default [
	{ name: "decorative", component: "EcoIcon", props: { name: "add-line" } },
	{ name: "full ri- name, labelled", component: "EcoIcon", props: { name: "ri-alert-line", label: "Warning" } },
	{ name: "extra class", component: "EcoIcon", props: { name: "arrow-right-line" }, vue: { class: "arr" }, react: { className: "arr" } },
	{ name: "defaults", component: "EcoAuroraBackground" },
	{ name: "custom colours, no veil", component: "EcoAuroraBackground", props: { colors: ["1, 2, 3", "4, 5, 6", "7, 8, 9"], veil: 0 } },
] satisfies ParityCase[];
