import type { HTMLAttributes, MouseEvent, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { has } from "../../internal/data-slot";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import type { EcoDataBadgeTone } from "./types";

export interface EcoListRowProps extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> {
	/**
	 * The title. A string also names the star and overflow buttons ("Star Deploy request"); any
	 * other node renders as given (vue-ecosphere's `#title` slot), and the buttons are then named by
	 * their own word plus the title element (`aria-labelledby`).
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
	/**
	 * The row was opened: a click anywhere on it, or Enter / Space on its title button. The title
	 * button's hit area covers the row, so the event comes from that button.
	 */
	onOpen?: (event: MouseEvent<HTMLButtonElement>) => void;
	/** The overflow button was clicked. Open a Menu from it. */
	onMore?: (event: MouseEvent<HTMLButtonElement>) => void;
}

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

/**
 * ListRow — the workhorse list row: leading star toggle, avatar, a title/subtitle/preview
 * block that truncates, a status badge, meta and an overflow button. Unread by default;
 * `read` settles it back. Order inside the body is fixed: title, unread dot, subtitle,
 * em-dash, preview — only the preview truncates.
 *
 * The title is the row's button: it takes Tab, Enter and Space, is described by the unread state,
 * subtitle, status and time, and its hit area is stretched over the whole row in CSS. The row itself
 * has no role and no handler, so its star and overflow buttons stay real buttons to a screen reader.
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
	...rest
}: EcoListRowProps) {
	const [starred, setStarred] = useControllableState(starredProp, defaultStarred, onStarredChange);
	const plain = typeof title === "string" || typeof title === "number";
	const name = plain ? String(title) : "";
	const nodeTitle = !plain && has(title);
	const uid = useEcoId("lr");
	const titleId = `${uid}-t`;
	const starId = `${uid}-star`;
	const moreId = `${uid}-more`;
	const unreadId = `${uid}-u`;
	const subId = `${uid}-s`;
	const badgeId = `${uid}-b`;
	const metaId = `${uid}-m`;
	const showBadge = !has(badge) && !!status && !!statusLabel;
	/* What the title button is described by: the rest of the row, less the preview. */
	const describedby =
		[!read && unreadId, has(subtitle) && subId, showBadge && badgeId, has(meta) && metaId].filter(Boolean).join(" ") ||
		undefined;
	return (
		<div className={cx("listrow", { "is-read": read, "is-sel": selected }, className)} {...rest}>
			{starrable && (
				<button
					className={cx("iconbtn iconbtn--sm iconbtn--star listrow__lead", { "is-on": starred })}
					type="button"
					aria-pressed={starred ? "true" : "false"}
					id={nodeTitle ? starId : undefined}
					aria-label={nodeTitle ? (starred ? "Unstar" : "Star") : `${starred ? "Unstar" : "Star"} ${name}`}
					aria-labelledby={nodeTitle ? `${starId} ${titleId}` : undefined}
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
				<button
					className="listrow__t"
					type="button"
					id={nodeTitle ? titleId : undefined}
					aria-describedby={describedby}
					aria-current={selected ? "true" : undefined}
					onClick={(e) => onOpen?.(e)}
				>
					{title}
				</button>
				{!read && (
					<>
						<span className="listrow__dot" aria-hidden="true"></span>
						<span id={unreadId} className="sr">
							Unread
						</span>
					</>
				)}
				{has(subtitle) && (
					<span id={subId} className="listrow__s">
						{subtitle}
					</span>
				)}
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
			) : showBadge ? (
				<span id={badgeId} className={cx("badge", `badge--${status}`)}>
					{statusDot && <span className="badge__dot" aria-hidden="true"></span>}
					{statusLabel}
				</span>
			) : null}
			{has(meta) && (
				<span id={metaId} className="listrow__meta">
					{meta}
				</span>
			)}
			{moreButton && (
				<button
					className="iconbtn iconbtn--sm listrow__more"
					type="button"
					aria-haspopup="menu"
					aria-expanded={moreExpanded ? "true" : "false"}
					id={nodeTitle ? moreId : undefined}
					aria-label={nodeTitle ? "Actions for" : `Actions for ${name}`}
					aria-labelledby={nodeTitle ? `${moreId} ${titleId}` : undefined}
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
