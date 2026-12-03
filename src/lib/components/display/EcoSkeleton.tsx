import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import type { SkeletonLayout, SkeletonShape } from "./types";

export interface EcoSkeletonProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
	shape?: SkeletonShape;
	/** Rows (`row`), lines (`lines`) or bars (`bar`) to draw. */
	count?: number;
	/** CSS width of a `bar` or `circle`. */
	width?: string;
	/** CSS height of a `bar` or `circle`. */
	height?: string;
	/** On a filled ground (`skel--onfill`). */
	onfill?: boolean;
	/** What is loading ("Loading invoices…"). Wraps the shapes in a `loading` status region. */
	label?: string;
	layout?: SkeletonLayout;
	/** In a `block` layout, lead with a 24px heading bar about 35% wide. */
	heading?: boolean;
}

/** Row text widths, taken from the artifact's loading rows. */
const ROW_WIDTHS: [string, string][] = [
	["38%", "62%"],
	["44%", "56%"],
	["32%", "68%"],
];

/**
 * Skeleton — loading placeholders shaped like the content they stand in for: rows for a list,
 * bars for a table, a block for a chart. A grey box reads as "something is loading"; use
 * `EcoPlaceholder` (a hatch) for space that is simply empty.
 *
 * Give it a `label` to make it the loading region itself (`loading`, `role="status"`):
 * `layout="block"` for a view or panel (with a hidden status line), `"inline"` inside a card or
 * drawer section (with a visible `body-sm` line), `"line"` for one form field's options.
 * Set `aria-busy="true"` on the region whose content is being replaced.
 *
 * `className`, `style` and other attributes land on the status region, so only when `label` is
 * set: an unlabelled skeleton is just its shapes, with no wrapper element.
 */
export function EcoSkeleton({
	shape = "bar",
	count = 1,
	width,
	height,
	onfill,
	label,
	layout = "block",
	heading,
	className,
	...rest
}: EcoSkeletonProps) {
	const skel = cx("skel", { "skel--onfill": onfill });
	if (label && layout === "line")
		return (
			<p className={cx("loading", "loading--line", className)} role="status" {...rest}>
				<span className={skel} aria-hidden="true"></span>
				<span className="body-sm">{label}</span>
			</p>
		);

	const n = Math.max(1, Math.floor(count));
	const range = Array.from({ length: n }, (_, i) => i + 1);
	let shapes: ReactNode;
	if (shape === "row")
		shapes = range.map((i) => (
			<div key={i} className="skelrow" aria-hidden="true">
				<span className={cx(skel, "skel--circle", "skelrow__av")}></span>
				<span className="skelrow__b">
					<span className={skel} style={{ width: ROW_WIDTHS[(i - 1) % 3][0], height: "9px" }}></span>
					<span className={skel} style={{ width: ROW_WIDTHS[(i - 1) % 3][1], height: "9px" }}></span>
				</span>
				<span className={cx(skel, "skelrow__d")}></span>
			</div>
		));
	else if (shape === "lines")
		shapes = (
			<div style={{ display: "flex", flexDirection: "column", gap: "10px" }} aria-hidden="true">
				{range.map((i) => (
					<span key={i} className={skel} style={{ width: i === n && n > 1 ? "60%" : "100%", height: "9px" }}></span>
				))}
			</div>
		);
	else if (shape === "circle")
		shapes = <span className={cx(skel, "skel--circle")} style={{ width, height: height ?? width }} aria-hidden="true"></span>;
	else shapes = range.map((i) => <span key={i} className={skel} style={{ width, height }} aria-hidden="true"></span>);

	const content = (
		<>
			{label && layout === "inline" && <p className="body-sm">{label}</p>}
			{label && layout === "block" && heading && <span className={skel} style={{ width: "35%", height: "24px" }} aria-hidden="true"></span>}
			{shapes}
			{label && layout === "block" && <span className="sr">{label}</span>}
		</>
	);
	if (!label) return content;
	return (
		<div
			className={cx("loading", { "loading--inline": layout === "inline" }, className)}
			role="status"
			aria-label={layout === "block" ? label : undefined}
			{...rest}
		>
			{content}
		</div>
	);
}
