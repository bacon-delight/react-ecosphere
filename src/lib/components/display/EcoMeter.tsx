import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import type { MeterForm, MeterState } from "./types";

export interface EcoMeterProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
	/** Proportion, 0–100. */
	value: number;
	form?: MeterForm;
	state?: MeterState;
	/** Ring caption below the figure ("Attendance"). */
	label?: string;
	/** Show the figure beside a bar. Off only when the figure is printed elsewhere in the row. */
	showValue?: boolean;
	/** Replaces the figure. */
	children?: ReactNode;
}

/**
 * Meter — one proportion, as a 6px bar (one column of many: a table cell, beside a label, down a
 * list) or a 92px ring (a single figure leading a card). Always paired with its figure. `state`
 * colours the fill by state, not by value: use it only where high and low genuinely mean good
 * and bad.
 */
export function EcoMeter({ value, form = "bar", state, label, showValue = true, className, style, children, ...rest }: EcoMeterProps) {
	const pct = Math.min(100, Math.max(0, Number(value) || 0));
	const figure = children ?? `${Math.round(pct)}%`;
	const ringClass = cx("ring", { [`ring--${state}`]: state });
	const ringStyle = { "--v": `${pct}%` } as CSSProperties;
	const bar = (cls?: string, attrs?: object) => (
		<span className={cx("bar", { [`bar--${state}`]: state }, cls)} {...attrs}>
			<span style={{ width: `${pct}%` }}></span>
		</span>
	);

	if (form === "ring" && label)
		return (
			<div className={className} style={{ textAlign: "center", ...style }} {...rest}>
				<div className={ringClass} style={ringStyle}>
					<b>{figure}</b>
				</div>
				<p className="eyebrow" style={{ marginTop: "10px" }}>
					{label}
				</p>
			</div>
		);
	if (form === "ring")
		return (
			<div className={cx(ringClass, className)} style={{ ...ringStyle, ...style }} {...rest}>
				<b>{figure}</b>
			</div>
		);
	if (showValue)
		return (
			<span className={cx("cline", className)} style={style} {...rest}>
				{bar()}
				<span className="num" style={{ width: "38px", textAlign: "right", fontSize: "12px", color: "var(--text-muted)" }}>
					{figure}
				</span>
			</span>
		);
	return bar(className, { style, ...rest });
}
