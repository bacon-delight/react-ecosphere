import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import type { StatusTone } from "../../types";

export interface EcoBadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
	/** Status tone. Status badges default to `neutral`; counts to the danger fill. */
	tone?: StatusTone;
	/** Text label; `children` override it. */
	label?: string;
	/** Render a notification count instead of a status. */
	count?: number | string;
	/** Cap the count, e.g. `99` shows "99+". */
	max?: number;
	children?: ReactNode;
}

/**
 * Badge — a status label with a dot (success, warning, danger, accent, neutral), or with `count`
 * a notification count (`badge--notification`): filled, no dot, tabular figures. Status colour is
 * never alone — every status badge carries its own text label. A count defaults to danger; pass
 * `tone="accent"` or `"neutral"` when it is informational rather than urgent.
 */
export function EcoBadge({ tone, label, count, max, className, children, ...rest }: EcoBadgeProps) {
	if (count !== undefined && count !== null) {
		const n = Number(count);
		const shown = max !== undefined && Number.isFinite(n) && n > max ? `${max}+` : String(count);
		return (
			<span className={cx("badge", "badge--notification", { [`badge--${tone}`]: tone === "accent" || tone === "neutral" }, className)} {...rest}>
				{shown}
			</span>
		);
	}
	const status = tone ?? "neutral";
	return (
		<span className={cx("badge", `badge--${status}`, className)} {...rest}>
			{status !== "neutral" && <span className="badge__dot" aria-hidden="true"></span>}
			{children ?? label}
		</span>
	);
}
