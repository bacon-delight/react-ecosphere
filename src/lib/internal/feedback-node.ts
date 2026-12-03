/**
 * Slot helpers for the feedback components. Where vue-ecosphere has a prop and a slot of the same
 * name (`title` / `#title`), react-ecosphere takes one `ReactNode` prop.
 */
import type { ReactNode } from "react";

/** Whether a node renders anything: Vue's `prop || $slots.name` (empty string, null, false do not). */
export function hasNode(node: ReactNode): boolean {
	return node != null && node !== false && node !== true && node !== "";
}

/**
 * Whether a prop that doubles as a slot holds plain text (the prop: rendered inside the default
 * markup) rather than a node (the slot: rendered in place of that markup).
 */
export function isText(node: ReactNode): node is string | number {
	return typeof node === "string" || typeof node === "number";
}
