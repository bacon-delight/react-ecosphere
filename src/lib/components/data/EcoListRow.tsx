import type { HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { has } from "../../internal/data-slot";
import { useControllableState } from "../../internal/useControllableState";
import type { EcoDataBadgeTone } from "./types";

export interface EcoListRowProps extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> {
	/**
	 * The title. A string also names the star and overflow buttons ("Star Deploy request"); any
	 * other node renders as given (vue-ecosphere's `#title` slot) and leaves those names bare.
	 */
	title?: ReactNode;
	/** Second line part; a node renders as given (`#subtitle`). */
	subtitle?: ReactNode;
	/** The part that truncates; a node renders as given (`#preview`). */
	preview?: ReactNode;
	/** Avatar initials; `avatar` overrides it. */
	initials?: string;
	/** Replaces the initials avatar (`#avatar`). */
	avatar?: ReactNode;
	/** Settled (read) row. Unread rows show the dot and an `sr` "Unread". */
	read?: boolean;
	/** Selected row (`is-sel`). */
	selected?: boolean;
	/** Show the leading star toggle. */
	starrable?: boolean;
	/** Status badge tone; pair with `statusLabel`, or use `badge`. */
	status?: EcoDataBadgeTone;
	statusLabel?: string;
	/** Show the badge dot (the neutral "Archived" badge in the artifact has none). */
	statusDot?: boolean;
	/** Replaces the status badge (`#badge`). */
	badge?: ReactNode;
	/** Time or date at the end of the row; a node renders as given (`#meta`). */
	meta?: ReactNode;
	/** Show the overflow button. */
	moreButton?: boolean;
	/** `aria-expanded` of the overflow button while its menu is open. */
	moreExpanded?: boolean;
	/** The star toggle (controlled; v-model:starred). */
	starred?: boolean;
	defaultStarred?: boolean;
	onStarredChange?: (starred: boolean) => void;
	/** The row was clicked, or Enter / Space pressed while it has focus. */
	onOpen?: (event: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>) => void;
	/** The overflow button was clicked. Open a Menu from it. */
	onMore?: (event: MouseEvent<HTMLButtonElement>) => void;
}

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

/**
 * ListRow — the workhorse list row: leading star toggle, avatar, a title/subtitle/preview
 * block that truncates, a status badge, meta and an overflow button. Unread by default;
 * `read` settles it back. Order inside the body is fixed: title, unread dot, subtitle,
 * em-dash, preview — only the preview truncates.
 */
export function EcoListRow({
	title,
	subtitle,
	preview,
	initials,
	avatar,
	read,
	selected,
	starrable = true,
	status,
	statusLabel,
	statusDot = true,
	badge,
	meta,
	moreButton = true,
	moreExpanded,
	starred: starredProp,
	defaultStarred = false,
	onStarredChange,
	onOpen,
	onMore,
	className,
	onClick,
	onKeyDown,
	...rest
}: EcoListRowProps) {
	const [starred, setStarred] = useControllableState(starredProp, defaultStarred, onStarredChange);
	const name = typeof title === "string" || typeof title === "number" ? String(title) : "";
	return (
		<div
			className={cx("listrow", { "is-read": read, "is-sel": selected }, className)}
			role="button"
			tabIndex={0}
			{...rest}
			onClick={(e) => {
				onOpen?.(e);
				onClick?.(e);
			}}
			onKeyDown={(e) => {
				if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
					e.preventDefault();
					onOpen?.(e);
				}
				onKeyDown?.(e);
			}}
		>
			{starrable && (
				<button
					className={cx("iconbtn iconbtn--sm iconbtn--star listrow__lead", { "is-on": starred })}
					type="button"
					aria-pressed={starred ? "true" : "false"}
					aria-label={`${starred ? "Unstar" : "Star"} ${name}`}
					onClick={(e) => {
						e.stopPropagation();
						setStarred(!starred);
					}}
					onKeyDown={stop}
				>
					<i className={starred ? "ri-star-fill" : "ri-star-line"} aria-hidden="true"></i>
				</button>
			)}
			{has(avatar) ? (
				avatar
			) : initials ? (
				<span className="avatar avatar--sm" aria-hidden="true">
					{initials}
				</span>
			) : null}
			<span className="listrow__b">
				<span className="listrow__t">{title}</span>
				{!read && (
					<>
						<span className="listrow__dot" aria-hidden="true"></span>
						<span className="sr">Unread</span>
					</>
				)}
				{has(subtitle) && <span className="listrow__s">{subtitle}</span>}
				{has(preview) && (
					<>
						<span className="listrow__dash" aria-hidden="true">
							—
						</span>
						<span className="listrow__p">{preview}</span>
					</>
				)}
			</span>
			{has(badge) ? (
				badge
			) : status && statusLabel ? (
				<span className={cx("badge", `badge--${status}`)}>
					{statusDot && <span className="badge__dot" aria-hidden="true"></span>}
					{statusLabel}
				</span>
			) : null}
			{has(meta) && <span className="listrow__meta">{meta}</span>}
			{moreButton && (
				<button
					className="iconbtn iconbtn--sm listrow__more"
					type="button"
					aria-haspopup="menu"
					aria-expanded={moreExpanded ? "true" : "false"}
					aria-label={`Actions for ${name}`}
					onClick={(e) => {
						e.stopPropagation();
						onMore?.(e);
					}}
					onKeyDown={stop}
				>
					<i className="ri-more-2-fill" aria-hidden="true"></i>
				</button>
			)}
		</div>
	);
}
