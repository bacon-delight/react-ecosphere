import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";

export interface EcoPageHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> {
	/** The title (`ptitle`): text or a node. */
	title?: ReactNode;
	/** Small caps label above the title: text or a node. */
	eyebrow?: ReactNode;
	/** One sentence, capped at 64ch (`psub`): text or a node. */
	description?: ReactNode;
	/** Heading level of the title. */
	as?: "h1" | "h2" | "h3";
	/** One primary and the rest secondary or tertiary (`pacts`); they wrap rather than compress. */
	actions?: ReactNode;
}

/**
 * PageHeader — eyebrow, title, one sentence of what the screen governs, and the actions on
 * the same baseline. Use the description to say what depends on this screen; leave it off
 * when the title is self-evident. Keep one primary button in `actions`; a scope control
 * (CycleSelect) goes ahead of the buttons. Actions wrap rather than compress.
 */
export function EcoPageHeader({ title, eyebrow, description, as: As = "h2", actions, className, ...rest }: EcoPageHeaderProps) {
	return (
		<div className={cx("ptop", className)} {...rest}>
			<div>
				{eyebrow && <p className="eyebrow">{eyebrow}</p>}
				<As className="ptitle">{title}</As>
				{description && <p className="psub">{description}</p>}
			</div>
			{actions != null && <div className="pacts">{actions}</div>}
		</div>
	);
}
