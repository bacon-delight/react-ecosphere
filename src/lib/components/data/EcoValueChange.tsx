import type { HTMLAttributes } from "react";
import { cx } from "../../internal/cx";
import type { EcoDataBadgeTone } from "./types";

export interface EcoValueChangeProps extends Omit<HTMLAttributes<HTMLParagraphElement>, "children"> {
	from?: string | number;
	to: string | number;
	/** Badge text: "+5.6%", "−3.2%", "No change", "New". */
	change?: string;
	tone?: EcoDataBadgeTone;
	/** The sentence a screen reader hears; defaults to "From A to B, change". */
	label?: string;
}

/**
 * ValueChange — one value moving from before to after: the old value struck through, an
 * arrow, the new value and a signed badge. Every visual part is hidden from assistive tech and
 * an `sr` sentence says the change. Without `from`, it shows the value alone (unchanged / new).
 * Sign the badge with a true minus (U+2212). Neutral unless up or down is plainly better.
 */
export function EcoValueChange({ from, to, change, tone = "neutral", label, className, ...rest }: EcoValueChangeProps) {
	const sentence = label ?? (from != null ? `From ${from} to ${to}${change ? `, ${change}` : ""}` : `${to}${change ? `, ${change}` : ""}`);
	return (
		<p className={cx("vchange", className)} {...rest}>
			<span className="sr">{sentence}</span>
			{from != null && (
				<>
					<span className="vchange__old" aria-hidden="true">
						{from}
					</span>
					<i className="vchange__arr ri-arrow-right-line" aria-hidden="true"></i>
				</>
			)}
			<span className="vchange__new" aria-hidden="true">
				{to}
			</span>
			{change && (
				<span className={cx("badge", `badge--${tone}`)} aria-hidden="true">
					{change}
				</span>
			)}
		</p>
	);
}
