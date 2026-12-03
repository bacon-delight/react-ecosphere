import type { ElementType, HTMLAttributes } from "react";
import { cx } from "../../internal/cx";
import type { PageGridLayout } from "./types";

export interface EcoPageGridProps extends HTMLAttributes<HTMLElement> {
	layout?: PageGridLayout;
	/** Element to render. */
	tag?: ElementType;
}

/**
 * PageGrid — the four column shapes a screen needs. `2` and `3` are auto-fit card grids
 * that reflow without breakpoints; `rail` is a working column beside a fixed `--rail-w` rail;
 * `studio` is the three-pane editor shape. All four stack to one column at 1240px.
 */
export function EcoPageGrid({ layout = "2", tag: Tag = "div", className, children, ...rest }: EcoPageGridProps) {
	return (
		<Tag className={cx("cg", `cg--${layout}`, className)} {...rest}>
			{children}
		</Tag>
	);
}
