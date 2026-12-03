import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useEcoId } from "../../hooks/useEcoId";
import type { MeterForm, MeterState } from "./types";

export interface EcoMeterProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
	/** Proportion, 0–100. */
	value: number;
	form?: MeterForm;
	state?: MeterState;
	/** Ring caption below the figure ("Attendance"); it also names the meter. */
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
 * and bad. The bar or ring is a `role="meter"` (0–100) for assistive tech; a ring is named by its
 * `label`, and a bar needs an `aria-label` (or `aria-labelledby`) saying what it measures.
 */
export function EcoMeter({
	value,
	form = "bar",
	state,
	label,
	showValue = true,
	className,
	style,
	children,
	"aria-label": ariaLabel,
	"aria-labelledby": ariaLabelledby,
	...rest
}: EcoMeterProps) {
	const labelId = useEcoId("meter-l");
	const pct = Math.min(100, Math.max(0, Number(value) || 0));
	const text = `${Math.round(pct)}%`;
	const figure = children ?? text;
	/* The value and its name go on the element that draws the proportion (`ring` or `bar`). */
	const meter = {
		role: "meter",
		"aria-valuemin": 0,
		"aria-valuemax": 100,
		"aria-valuenow": Math.round(pct),
		"aria-valuetext": text,
		"aria-label": ariaLabel,
		"aria-labelledby": ariaLabelledby ?? (form === "ring" && label ? labelId : undefined),
	};
	const ringClass = cx("ring", { [`ring--${state}`]: state });
	const ringStyle = { "--v": `${pct}%` } as CSSProperties;
	const bar = (cls?: string, attrs?: object) => (
		<span className={cx("bar", { [`bar--${state}`]: state }, cls)} {...attrs} {...meter}>
			<span style={{ width: `${pct}%` }}></span>
		</span>
	);

	if (form === "ring" && label)
		return (
			<div className={className} style={{ textAlign: "center", ...style }} {...rest}>
				<div className={ringClass} style={ringStyle} {...meter}>
					<b>{figure}</b>
				</div>
				<p id={labelId} className="eyebrow" style={{ marginTop: "10px" }}>
					{label}
				</p>
			</div>
		);
	if (form === "ring")
		return (
			<div className={cx(ringClass, className)} style={{ ...ringStyle, ...style }} {...rest} {...meter}>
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
