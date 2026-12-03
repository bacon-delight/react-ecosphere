import type { HTMLAttributes } from "react";
import { cx } from "../../internal/cx";

export type EcoListRowsProps = HTMLAttributes<HTMLDivElement>;

/**
 * ListRows — the surface that holds a stack of `EcoListRow`s and owns their dividers.
 */
export function EcoListRows({ className, children, ...rest }: EcoListRowsProps) {
	return (
		<div className={cx("listrows", className)} {...rest}>
			{children}
		</div>
	);
}
