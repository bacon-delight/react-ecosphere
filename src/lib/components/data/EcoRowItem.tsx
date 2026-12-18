import type { HTMLAttributes, MouseEvent, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { DataBadge, has } from "../../internal/data-slot";
import { useEcoId } from "../../hooks/useEcoId";
import type { EcoDataBadge, EcoScoreStep } from "./types";

export interface EcoRowItemProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
	name: string;
	hint?: string;
	initials?: string;
	/** Replaces the initials avatar (`#avatar`). */
	avatar?: ReactNode;
	/** Score pill text, e.g. "95%". */
	score?: string;
	scoreTone?: EcoScoreStep;
	status?: EcoDataBadge;
	/** Show the save (bookmark) button. */
	saveButton?: boolean;
	saved?: boolean;
	saveLabel?: string;
	/** Primary action label (default "Open"); empty string hides it. */
	actionLabel?: string;
	selected?: boolean;
	/** Replaces the status badge, save button and primary (`#actions`). */
	actions?: ReactNode;
	/**
	 * The row was opened: a click anywhere on it outside its actions, or Enter / Space on its name
	 * button. The name button's hit area covers the row, so the event comes from that button.
	 */
	onOpen?: (event: MouseEvent<HTMLButtonElement>) => void;
	onSave?: () => void;
	onAction?: () => void;
}

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

/**
 * RowItem — one row of a RowGroup: avatar, a name with its `score` pill, a qualifier line,
 * then a status badge and the row's actions. The name is the row's button: it takes Tab, Enter and
 * Space, is described by the score, qualifier and status, and its hit area is stretched over the
 * whole row in CSS. The row itself has no role and no handler, so its action buttons stay real
 * buttons to a screen reader.
 */
export function EcoRowItem(props: EcoRowItemProps) {
	const {
		name,
		hint,
		initials,
		avatar,
		score,
		scoreTone = 1,
		status,
		saveButton = true,
		saved,
		saveLabel = "Save",
		actionLabel = "Open",
		selected,
		actions,
		onOpen,
		onSave,
		onAction,
		className,
		...rest
	} = props;
	/*
	 * vue-ecosphere casts an absent `saved` to false (aria-pressed="false") but leaves an explicit
	 * `undefined` alone (no aria-pressed). Same here; EcoRowGroup passes a boolean.
	 */
	const pressed = saved === undefined && "saved" in props ? undefined : saved ? "true" : "false";
	const uid = useEcoId("ri");
	const scoreId = `${uid}-s`;
	const hintId = `${uid}-h`;
	const statusId = `${uid}-b`;
	const ownActions = !has(actions);
	/* What the name button is described by: the rest of the row's text. */
	const describedby =
		[score && scoreId, hint && hintId, ownActions && status && statusId].filter(Boolean).join(" ") || undefined;
	return (
		<div className={cx("rowitem", { "is-sel": selected }, className)} {...rest}>
			{has(avatar) ? (
				avatar
			) : initials ? (
				<span className="avatar" aria-hidden="true">
					{initials}
				</span>
			) : null}
			<span className="rowitem__b">
				<span className="rowitem__top">
					<button
						className="rowitem__n"
						type="button"
						aria-describedby={describedby}
						aria-current={selected ? "true" : undefined}
						onClick={(e) => onOpen?.(e)}
					>
						{name}
					</button>
					{score && (
						<span id={scoreId} className={cx("score", `sc${scoreTone}`)}>
							{score}
						</span>
					)}
				</span>
				{hint && (
					<span id={hintId} className="rowitem__h">
						{hint}
					</span>
				)}
			</span>
			<span className="rowitem__act" onClick={stop} onKeyDown={stop}>
				{!ownActions ? (
					actions
				) : (
					<>
						{status && <DataBadge id={statusId} badge={status} dot={status.dot !== false} />}
						{saveButton && (
							<button
								className={cx("iconbtn iconbtn--out", { "is-on": saved })}
								type="button"
								title={saveLabel}
								aria-label={`${saveLabel} ${name}`}
								aria-pressed={pressed}
								onClick={() => onSave?.()}
							>
								<i className={saved ? "ri-bookmark-fill" : "ri-bookmark-line"} aria-hidden="true"></i>
							</button>
						)}
						{actionLabel && (
							<button className="btn btn--primary btn--sm" type="button" onClick={() => onAction?.()}>
								{actionLabel}
							</button>
						)}
					</>
				)}
			</span>
		</div>
	);
}
