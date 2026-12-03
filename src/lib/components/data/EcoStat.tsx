import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { has } from "../../internal/data-slot";
import type { EcoStatSegment } from "./types";

export interface EcoStatProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
	/** Eyebrow label, e.g. "Requests closed". */
	label?: string;
	value?: string | number;
	/** Delta text, e.g. "32%". */
	delta?: string;
	/** Direction of the delta: arrow and colour (`stat__delta--down`). */
	trend?: "up" | "down";
	/** Segments of the bar under the figure. */
	segments?: EcoStatSegment[];
	/** Controls at the end of the head, e.g. a period control (`#actions`). */
	actions?: ReactNode;
}

const RAMP = ["var(--p5)", "var(--p2)", "var(--p0)", "var(--p4)", "var(--p3)", "var(--p1)"];

/**
 * Stat — the figure a dashboard leads with: an eyebrow, a value with its delta, and
 * optionally a segmented bar with its legend. Lead with the number, not a chart. Say what the
 * delta is measured against or leave it off. The figure is always `--font-num`, tabular.
 * Put a period control (`wknav`) in `actions`.
 */
export function EcoStat({ label, value, delta, trend = "up", segments, actions, className, ...rest }: EcoStatProps) {
	const segs = (segments ?? []).map((s, i) => ({
		...s,
		color: s.color ?? RAMP[i % RAMP.length],
		display: s.display ?? `${s.value}%`,
	}));
	return (
		<div className={className} {...rest}>
			{label || value != null || has(actions) ? (
				<div className="card__head">
					<div>
						{label && <p className="eyebrow">{label}</p>}
						{value != null && (
							<div className="stat__value">
								<span className="stat__n">{value}</span>
								{delta && (
									<span className={cx("stat__delta", { "stat__delta--down": trend === "down" })}>
										<i className={trend === "down" ? "ri-arrow-down-line" : "ri-arrow-up-line"} aria-hidden="true"></i>
										<span className="sr">{trend === "down" ? "Down " : "Up "}</span>
										{delta}
									</span>
								)}
							</div>
						)}
					</div>
					{actions}
				</div>
			) : null}
			{segs.length ? (
				<>
					<div className="segbar" aria-hidden="true">
						{segs.map((s) => (
							<span key={s.label} style={{ flex: s.value, background: s.color }}></span>
						))}
					</div>
					<div className="legend">
						{segs.map((s) => (
							<div key={s.label} className="legend__row">
								<span className="legend__dot" style={{ background: s.color }}></span>
								<span className="legend__label">{s.label}</span>
								<span className="legend__n">{s.display}</span>
							</div>
						))}
					</div>
				</>
			) : null}
		</div>
	);
}
