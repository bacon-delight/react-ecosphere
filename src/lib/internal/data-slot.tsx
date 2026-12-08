/**
 * Internal helpers for the data group (rows, tables, trees). Not exported from the package.
 */
import type { ReactNode } from "react";
import { cx } from "./cx";
import type { EcoDataBadge } from "../components/data/types";

/**
 * Whether a slot-like prop has content, the way vue-ecosphere tests `$slots.foo`: a slot that is
 * passed but renders nothing falls back to the default content, so `undefined`, `null`, `false`
 * and `""` count as absent here.
 */
export function has(node: ReactNode): boolean {
	return node !== undefined && node !== null && node !== false && node !== "";
}

/**
 * A status badge from data, as the data rows render it: `badge badge--<tone>` (default `neutral`)
 * with the leading `badge__dot` when `dot` is true. `id` is for a row that describes its button
 * by the badge.
 */
export function DataBadge({ badge, dot, id }: { badge: EcoDataBadge; dot: boolean; id?: string }) {
	return (
		<span id={id} className={cx("badge", `badge--${badge.tone ?? "neutral"}`)}>
			{dot && <span className="badge__dot" aria-hidden="true"></span>}
			{badge.label}
		</span>
	);
}
