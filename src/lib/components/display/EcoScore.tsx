import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import type { ScoreLevel } from "./types";

export interface EcoScoreProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
	/** Step on the scale: 1 is the best match, 6 the weakest. */
	level: ScoreLevel;
	/** The figure. A number is shown as a percentage; `children` override it. */
	value?: number | string;
	children?: ReactNode;
}

/**
 * Score — a match-score pill on the six-step scale, `sc1` (best) to `sc6`. Its figure always
 * travels with the colour, so the state survives for anyone who cannot separate the hues.
 */
export function EcoScore({ level, value, className, children, ...rest }: EcoScoreProps) {
	const text = typeof value === "number" ? `${value}%` : (value ?? "");
	return (
		<span className={cx("score", `sc${level}`, className)} {...rest}>
			{children ?? text}
		</span>
	);
}
