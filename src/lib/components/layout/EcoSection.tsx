import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";

export interface EcoSectionProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
	/** The heading (`csec__t`): text or a node. */
	title?: ReactNode;
	/** Heading level of the title. */
	as?: "h2" | "h3" | "h4";
	/** Element to render. */
	tag?: ElementType;
	/** One link or control opposite the heading. */
	action?: ReactNode;
	children?: ReactNode;
}

/**
 * Section — the section below the fold: a display-face heading with one link or control
 * opposite it (`action`), `--gap-section` clear of what came before.
 */
export function EcoSection({ title, as: As = "h3", tag: Tag = "section", action, className, children, ...rest }: EcoSectionProps) {
	return (
		<Tag className={cx("csec", className)} {...rest}>
			<div className="csec__h">
				<As className="csec__t">{title}</As>
				{action}
			</div>
			{children}
		</Tag>
	);
}
