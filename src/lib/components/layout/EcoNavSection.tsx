import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";

export interface EcoNavSectionProps extends Omit<HTMLAttributes<HTMLParagraphElement>, "children"> {
	/** Label text; `children` override it. */
	label?: string;
	children?: ReactNode;
}

/**
 * NavSection — a section label between groups of nav items, set as an eyebrow. A sidebar
 * that runs past about six items stops being scannable without them. Hidden in the rail.
 */
export function EcoNavSection({ label, className, children, ...rest }: EcoNavSectionProps) {
	return (
		<p className={cx("eyebrow", "navsec", className)} {...rest}>
			{children ?? label}
		</p>
	);
}
