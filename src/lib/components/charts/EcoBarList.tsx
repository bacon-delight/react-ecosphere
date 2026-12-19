import type { ElementType, HTMLAttributes } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { linkTarget, plainHref } from "../../internal/link";
import type { BarListItem, ChartFormat } from "./types";
import { defaultFormat } from "./utils";

export interface EcoBarListProps extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> {
	/** Rows in rank order. */
	items: BarListItem[];
	/** Group title (`h4.barlist__t`), for two related rankings. */
	title?: string;
	/** Show the top N and a "Show all" button. */
	limit?: number;
	/** What the rows are, for the footer caption: "product lines". */
	noun?: string;
	/** The whole the shares are of (including rows the list does not show). Default: the sum. */
	total?: number;
	/** Print the share column. Leave it off where a share means nothing, as with changes. */
	showShare?: boolean;
	/** Scale bars to this instead of the largest item (share one scale across groups). */
	scaleMax?: number;
	valueFormat?: ChartFormat;
	/** Text when there are no rows: "No sales recorded for this store in May." */
	emptyText?: string;
	/** Whether every row is shown (controlled; v-model:expanded). */
	expanded?: boolean;
	defaultExpanded?: boolean;
	onExpandedChange?: (expanded: boolean) => void;
	/**
	 * The link component for items with a `to` (react-router's `Link`); such an item's name renders
	 * it with its `to`. Without `as`, a string `to` becomes the anchor's `href`.
	 */
	as?: ElementType;
}

const trim = (n: number) => String(Number(n.toFixed(1)));

/**
 * BarList — a ranked list of named values: a two-line label, the value, its share of the total
 * and Meter's bar scaled to the largest item. A real `ol`, because the order is the ranking.
 * `limit` shows the top N with a "Show all" disclosure; `scaleMax` scales two related groups
 * (increases and decreases) to one largest absolute change. Bars are `aria-hidden`: the value and
 * the share are always in the row as text. An item's `href` makes its name a link; with `as` (your
 * router's link component) an item's `to` renders through it.
 */
export function EcoBarList({
	items,
	title,
	limit,
	noun = "items",
	total,
	showShare = true,
	scaleMax,
	valueFormat,
	emptyText = "Nothing recorded yet.",
	expanded: expandedProp,
	defaultExpanded = false,
	onExpandedChange,
	as,
	className,
	...rest
}: EcoBarListProps) {
	const [expanded, setExpanded] = useControllableState(expandedProp, defaultExpanded, onExpandedChange);
	const listId = useEcoId("barlist");
	/** Router link component for items with a `to`. */
	const Link: ElementType | undefined = as;
	const fmt = valueFormat ?? defaultFormat;
	const sum = total ?? items.reduce((t, it) => t + Math.max(0, it.value), 0);
	const largest = scaleMax ?? Math.max(0, ...items.map((it) => Math.abs(it.value)));

	const rows = items.map((it, i) => {
		const width = largest > 0 ? (Math.abs(it.value) / largest) * 100 : 0;
		let share: string | undefined;
		if (showShare) {
			if (typeof it.share === "string") share = it.share;
			else if (typeof it.share === "number") share = `${it.share.toFixed(1)}%`;
			else if (sum > 0) share = `${((it.value / sum) * 100).toFixed(1)}%`;
		}
		return {
			...it,
			key: `${i}-${it.name}`,
			display: it.display ?? fmt(it.value),
			share,
			/** Plain href: `href`, or a string `to` (without `as`). */
			link: plainHref(it.href, it.to),
			width: `${trim(Math.min(100, width))}%`,
			hidden: limit !== undefined && !expanded && i >= limit,
		};
	});

	const hasMore = limit !== undefined && items.length > limit;

	return (
		<div className={cx("barlist", className)} {...rest}>
			{title && <h4 className="barlist__t">{title}</h4>}
			{!items.length ? (
				<p className="barlist__empty">{emptyText}</p>
			) : (
				<>
					<ol id={listId} className="barlist__list">
						{rows.map((r) => (
							<li key={r.key} className="barlist__row" hidden={r.hidden}>
								<span className="barlist__b">
									{Link && r.to != null ? (
										<Link className="barlist__n" {...linkTarget(Link, undefined, r.to)}>
											{r.name}
										</Link>
									) : r.link ? (
										<a className="barlist__n" href={r.link}>
											{r.name}
										</a>
									) : (
										<span className="barlist__n">{r.name}</span>
									)}
									{r.detail && <span className="barlist__h">{r.detail}</span>}
								</span>
								<span className="barlist__v">{r.display}</span>
								{r.share && <span className="barlist__pct">{r.share}</span>}
								<span className="bar" aria-hidden="true">
									<span style={{ width: r.width }}></span>
								</span>
							</li>
						))}
					</ol>
					{hasMore && (
						<div className="barlist__foot">
							<span className="caption">
								Top {limit} of {items.length} {noun}
							</span>
							<button
								className="link"
								type="button"
								aria-expanded={expanded}
								aria-controls={listId}
								onClick={() => setExpanded(!expanded)}
							>
								{expanded ? `Show top ${limit}` : `Show all ${items.length}`}
							</button>
						</div>
					)}
				</>
			)}
		</div>
	);
}
