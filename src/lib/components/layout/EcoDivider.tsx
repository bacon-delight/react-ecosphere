import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useEcoId } from "../../hooks/useEcoId";

export interface EcoDividerProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
	/** Text set on the rule (`divider__t`); `children` override it. Without either, a plain `<hr>`. */
	label?: string;
	/** Where the label sits: at the start of the rule (the usual case) or centred on it. */
	align?: "start" | "center";
	/** First thing in its container: drops the top margin (`divider--first`). */
	first?: boolean;
	children?: ReactNode;
}

/**
 * Divider — a hairline between two runs of content that belong to the same surface. With a
 * `label` it names the run below it ("Guardian details") in small caps, so it sits further from
 * what came before than from what follows; keep the label to a few words. Between cards or page
 * sections, use the section's own spacing instead of a rule. Set `first` when it opens its
 * container (drops the top margin).
 */
export function EcoDivider({ label, align = "start", first, className, children, ...rest }: EcoDividerProps) {
	const labelId = useEcoId("dvd");
	if (label || children != null)
		return (
			<div
				className={cx("divider", "divider--label", `divider--${align}`, { "divider--first": first }, className)}
				role="separator"
				aria-labelledby={labelId}
				{...rest}
			>
				<span id={labelId} className="divider__t">
					{children ?? label}
				</span>
			</div>
		);
	return <hr className={cx("divider", { "divider--first": first }, className)} {...rest} />;
}
