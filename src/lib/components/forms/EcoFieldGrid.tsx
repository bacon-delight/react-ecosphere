import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";

export interface EcoFieldGridProps extends HTMLAttributes<HTMLDivElement> {
	/** First thing in its container: drops the top margin (`fgrid--first`). */
	first?: boolean;
	/** Two fields. */
	children?: ReactNode;
}

/** Field grid — two fields side by side (`fgrid`), e.g. Title and Company. */
export function EcoFieldGrid({ first = false, className, children, ...rest }: EcoFieldGridProps) {
	return (
		<div className={cx("fgrid", { "fgrid--first": first }, className)} {...rest}>
			{children}
		</div>
	);
}
