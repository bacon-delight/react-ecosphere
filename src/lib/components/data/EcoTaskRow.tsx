import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { has } from "../../internal/data-slot";

export interface EcoTaskRowProps extends Omit<HTMLAttributes<HTMLElement>, "title" | "children"> {
	title: string;
	subtitle?: string;
	/** Body sentence; `children` override it. */
	description?: string;
	/**
	 * Media text in the avatar, e.g. "01" or initials. Any other node replaces the avatar
	 * (vue-ecosphere's `#media` slot).
	 */
	media?: ReactNode;
	/** Due date, shown as "Due **Jul 24**". */
	due?: string;
	dueLabel?: string;
	/** Replaces the due line (`#meta`). */
	meta?: ReactNode;
	/** Primary action label, e.g. "Renew now". */
	actionLabel?: string;
	snoozeLabel?: string;
	dismissLabel?: string;
	/** Show the snooze / dismiss icon buttons. */
	snooze?: boolean;
	dismiss?: boolean;
	/** Replaces the primary and the two icon buttons (`#actions`). */
	actions?: ReactNode;
	onAction?: () => void;
	onSnooze?: () => void;
	onDismiss?: () => void;
	/** Body content; overrides `description` (the default slot). */
	children?: ReactNode;
}

/**
 * TaskRow — a row that owes you an action: media, a two-line body with a due date, then one
 * primary and two outlined icon buttons. Taller and calmer than ListRow — use it where the
 * list is a to-do, not an archive. The primary always names the action, never "OK".
 */
export function EcoTaskRow({
	title,
	subtitle,
	description,
	media,
	due,
	dueLabel = "Due",
	meta,
	actionLabel,
	snoozeLabel = "Snooze",
	dismissLabel = "Dismiss",
	snooze = true,
	dismiss = true,
	actions,
	onAction,
	onSnooze,
	onDismiss,
	children,
	className,
	...rest
}: EcoTaskRowProps) {
	const text = typeof media === "string" || typeof media === "number";
	return (
		<article className={cx("taskrow", className)} {...rest}>
			{text ? (
				media ? (
					<span className="avatar" aria-hidden="true">
						{media}
					</span>
				) : null
			) : has(media) ? (
				media
			) : null}
			<div className="taskrow__b">
				<div className="taskrow__top">
					<span className="taskrow__t">{title}</span>
					{subtitle && <span className="taskrow__s">{subtitle}</span>}
				</div>
				{description || has(children) ? <p className="taskrow__p">{has(children) ? children : description}</p> : null}
				{due || has(meta) ? (
					<p className="taskrow__meta">
						{has(meta) ? (
							meta
						) : (
							<>
								{dueLabel} <b>{due}</b>
							</>
						)}
					</p>
				) : null}
			</div>
			<div className="taskrow__act">
				{has(actions) ? (
					actions
				) : (
					<>
						{actionLabel && (
							<button className="btn btn--primary btn--sm" type="button" onClick={() => onAction?.()}>
								{actionLabel}
							</button>
						)}
						{snooze && (
							<button className="iconbtn iconbtn--out" type="button" title={snoozeLabel} aria-label={`${snoozeLabel} ${title}`} onClick={() => onSnooze?.()}>
								<i className="ri-time-line" aria-hidden="true"></i>
							</button>
						)}
						{dismiss && (
							<button className="iconbtn iconbtn--out" type="button" title={dismissLabel} aria-label={`${dismissLabel} ${title}`} onClick={() => onDismiss?.()}>
								<i className="ri-close-line" aria-hidden="true"></i>
							</button>
						)}
					</>
				)}
			</div>
		</article>
	);
}
