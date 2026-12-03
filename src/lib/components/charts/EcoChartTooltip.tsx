import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import type { ChartAnchor, ChartTooltipRow } from "./types";
import { useIsoLayoutEffect } from "./useChart";
import { placeTooltip, slotClass } from "./utils";

export interface EcoChartTooltipProps extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> {
	/** The period: "October 2026". */
	title?: string;
	/** Headline figure; "—" when the period has no data. */
	total?: string;
	unit?: string;
	rows?: ChartTooltipRow[];
	note?: string;
	/** Shown (removes `hidden`). */
	open?: boolean;
	/** The mark, in px relative to `chart__fig`. The card is placed beside it and clamped to the frame. */
	anchor?: ChartAnchor | null;
	/** Render in flow (for documentation and static cards) instead of absolutely placed. */
	inline?: boolean;
	/** Escape was pressed while the card was open. */
	onClose?: () => void;
	/** Extra content at the end of the card. */
	children?: ReactNode;
}

const NO_ROWS: ChartTooltipRow[] = [];

/**
 * ChartTooltip — the `ctip` card that opens beside the column or point under the pointer or
 * keyboard focus: the period as a title, a total, one keyed row per series (top segment first)
 * and a note. Place it inside `chart__fig`, after the `svg`. It stays `aria-hidden`: the hit
 * area's label already says everything. Escape closes it.
 */
export function EcoChartTooltip({
	title,
	total,
	unit,
	rows = NO_ROWS,
	note,
	open = false,
	anchor,
	inline = false,
	onClose,
	children,
	className,
	style,
	...rest
}: EcoChartTooltipProps) {
	const el = useRef<HTMLDivElement>(null);
	const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
	const close = useRef(onClose);
	close.current = onClose;

	/* Place beside the anchor once the card has rendered its content (Vue: after nextTick). */
	useIsoLayoutEffect(() => {
		if (inline || !open || !anchor) return;
		const node = el.current;
		const frame = node?.parentElement;
		if (!node || !frame) return;
		setPos(
			placeTooltip(
				anchor,
				{ width: frame.clientWidth, height: frame.clientHeight },
				{ width: node.offsetWidth, height: node.offsetHeight },
			),
		);
		// Same triggers as vue-ecosphere's watcher (open, anchor x / y, title, row count).
	}, [open, anchor?.x, anchor?.y, title, rows.length]);

	useEffect(() => {
		if (!open || inline || typeof document === "undefined") return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") close.current?.();
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [open, inline]);

	const own: CSSProperties | undefined = inline
		? { position: "relative" }
		: pos
			? { left: `${pos.left}px`, top: `${pos.top}px` }
			: undefined;

	return (
		<div
			ref={el}
			className={cx("ctip", className)}
			aria-hidden="true"
			hidden={!inline && !open}
			style={own || style ? { ...own, ...style } : undefined}
			{...rest}
		>
			{title && <p className="ctip__t">{title}</p>}
			{total && (
				<p className="ctip__total">
					{total}
					{unit && <span className="ctip__unit">{unit}</span>}
				</p>
			)}
			{rows.length > 0 && (
				<ul className="ctip__rows">
					{rows.map((r, i) => (
						<li key={i} className={cx("ctip__row", r.slot !== undefined ? slotClass(r.slot) : null)}>
							{r.slot !== undefined && <span className={r.key === "key" ? "legend__key" : "legend__sw"}></span>}
							<span className="ctip__label">{r.label}</span>
							<span className="ctip__n">{r.value}</span>
						</li>
					))}
				</ul>
			)}
			{note && <p className="ctip__note">{note}</p>}
			{children}
		</div>
	);
}
