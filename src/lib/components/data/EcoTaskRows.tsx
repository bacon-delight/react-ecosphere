import type { HTMLAttributes } from "react";
import { cx } from "../../internal/cx";

export type EcoTaskRowsProps = HTMLAttributes<HTMLDivElement>;

/**
 * TaskRows — wrap task rows in it: it owns the surface, the border and the dividers,
 * so a row is never flush against whatever happens to contain it.
 */
export function EcoTaskRows({ className, children, ...rest }: EcoTaskRowsProps) {
	return (
		<div className={cx("taskrows", className)} {...rest}>
			{children}
		</div>
	);
}
