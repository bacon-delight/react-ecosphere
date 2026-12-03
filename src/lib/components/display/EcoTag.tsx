import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";

export interface EcoTagProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
	/** Text label; `children` override it. */
	label?: string;
	children?: ReactNode;
}

/** Tag — one pill in a tag cloud (`tag`), e.g. a shared group or school. Sits inside `EcoTags`. */
export function EcoTag({ label, className, children, ...rest }: EcoTagProps) {
	return (
		<span className={cx("tag", className)} {...rest}>
			{children ?? label}
		</span>
	);
}
