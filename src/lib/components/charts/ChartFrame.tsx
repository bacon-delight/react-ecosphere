import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import type { ChartLegendItem } from "./types";
import { styleObject } from "./useChart";

/** What every chart passes through to its frame: the head, actions and footer slots, and root attributes. */
export interface ChartFrameSlots extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> {
	/** Replaces the whole head (title, sub-title and actions). */
	head?: ReactNode;
	/** Beside the title in `chart__head`: a Chart | Table toggle, a menu. */
	actions?: ReactNode;
	/** After the legend and the caption. */
	footer?: ReactNode;
}

export interface ChartFrameProps extends ChartFrameSlots {
	title?: string;
	subtitle?: string;
	/** A bare `h3.chart__t` with no head (small multiples). */
	bare?: boolean;
	empty?: boolean;
	emptyIcon?: string;
	emptyTitle?: string;
	emptyText?: string;
	emptyHeight?: number;
	legend?: ChartLegendItem[];
	/** Put the legend above the figure (DivergingBarChart names both sides first). */
	legendFirst?: boolean;
	caption?: string;
	children?: ReactNode;
}

const NO_LEGEND: ChartLegendItem[] = [];

function Legend({ items, first }: { items: ChartLegendItem[]; first?: boolean }) {
	return (
		<div className="legend legend--row" style={first ? { marginTop: 0 } : undefined}>
			{items.map((l) => (
				<div key={l.label} className={cx("legend__row", l.cls)} style={styleObject(l.style)}>
					<span className={l.key === "key" ? "legend__key" : "legend__sw"}></span>
					<span className="legend__label">{l.label}</span>
					{l.n && <span className="legend__n">{l.n}</span>}
				</div>
			))}
		</div>
	);
}

/**
 * Internal frame shared by the charts: `chart` → optional `chart__head` (title, sub-title,
 * actions) → the figure, or `chart__empty` at the chart's height so the card does not jump →
 * `legend legend--row` → optional caption. Not exported.
 */
export function ChartFrame({
	title,
	subtitle,
	bare = false,
	empty = false,
	emptyIcon = "ri-bar-chart-2-line",
	emptyTitle = "No data yet",
	emptyText,
	emptyHeight,
	legend = NO_LEGEND,
	legendFirst = false,
	caption,
	head,
	actions,
	footer,
	children,
	className,
	...rest
}: ChartFrameProps) {
	const hasActions = actions !== undefined && actions !== null && actions !== false;
	let headNode: ReactNode = null;
	if (head !== undefined && head !== null && head !== false) headNode = head;
	else if (bare && title) headNode = <h3 className="chart__t">{title}</h3>;
	else if (title || subtitle || hasActions)
		headNode = (
			<div className="chart__head">
				<div>
					{title && <h3 className="chart__t">{title}</h3>}
					{subtitle && <p className="chart__sub">{subtitle}</p>}
				</div>
				{actions}
			</div>
		);

	let body: ReactNode;
	if (empty)
		body = (
			<div className="chart__empty" style={emptyHeight ? { minHeight: `${emptyHeight}px` } : undefined}>
				<i className={emptyIcon} aria-hidden="true"></i>
				<p>
					<strong>{emptyTitle}</strong>
				</p>
				{emptyText && <p>{emptyText}</p>}
			</div>
		);
	else
		body = (
			<>
				{/* Legend above the plot: wrapped with the figure, so the figure's own 12px margin sets the gap. */}
				{legendFirst && legend.length ? (
					<div>
						<Legend items={legend} first />
						{children}
					</div>
				) : (
					children
				)}
				{!legendFirst && legend.length > 0 && <Legend items={legend} />}
			</>
		);

	return (
		<div className={cx("chart", className)} {...rest}>
			{headNode}
			{body}
			{caption && <p className="chart__sub">{caption}</p>}
			{footer}
		</div>
	);
}
