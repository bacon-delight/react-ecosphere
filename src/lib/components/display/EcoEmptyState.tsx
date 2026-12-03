import type { HTMLAttributes, MouseEvent, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { EcoButton } from "../actions/EcoButton";
import { EcoIcon } from "../general/EcoIcon";
import type { IconName } from "../../types";

export interface EcoEmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> {
	/** RemixIcon name in the round well. */
	icon?: IconName;
	/** Headline. Pass a node for the one `em` that carries the accent: `<>Nothing here <em>yet</em>.</>`. */
	title?: ReactNode;
	/** The help line; `children` override it. */
	text?: string;
	/** Primary action label. The `action` node overrides the button. */
	actionLabel?: string;
	actionIcon?: IconName;
	/** Heading level for the headline. */
	as?: "h2" | "h3" | "h4";
	/** Replaces the primary button (inside `tries`). */
	action?: ReactNode;
	/** The primary button was pressed. */
	onAction?: (event: MouseEvent<HTMLButtonElement>) => void;
	children?: ReactNode;
}

/**
 * EmptyState — icon, display headline, one line of help, one primary. Two jobs need different
 * copy and a different button: a list empty because nothing exists yet, and a list a filter
 * emptied. One `em` in the headline carries the accent (pass `title` as a node for it). The help
 * line says what will fill the space or what to change — never "No data available". Inside a
 * card or section use one `body-sm` line instead; a full empty state there is out of proportion.
 */
export function EcoEmptyState({
	icon = "inbox-line",
	title,
	text,
	actionLabel,
	actionIcon,
	as: As = "h2",
	action,
	onAction,
	className,
	children,
	...rest
}: EcoEmptyStateProps) {
	return (
		<div className={cx("empty", className)} {...rest}>
			<span className="empty__ico" aria-hidden="true">
				<EcoIcon name={icon} />
			</span>
			<As className="empty__t">{title}</As>
			{(text || children != null) && <p className="empty__h">{children ?? text}</p>}
			{(action != null || actionLabel) && (
				<div className="tries">
					{action ?? (
						<EcoButton variant="primary" icon={actionIcon} onClick={(e) => onAction?.(e as MouseEvent<HTMLButtonElement>)}>
							{actionLabel}
						</EcoButton>
					)}
				</div>
			)}
		</div>
	);
}
