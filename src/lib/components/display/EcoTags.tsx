import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { EcoTag } from "./EcoTag";

export interface EcoTagsProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
	/** Tag labels; `children` override them. */
	items?: string[];
	/** `EcoTag` children, in place of `items`. */
	children?: ReactNode;
}

/** Tags — a wrapping tag cloud (`tags`), e.g. "what you have in common". Pass `items` or `EcoTag` children. */
export function EcoTags({ items, className, children, ...rest }: EcoTagsProps) {
	return (
		<div className={cx("tags", className)} {...rest}>
			{children ?? items?.map((t) => <EcoTag key={t} label={t} />)}
		</div>
	);
}
