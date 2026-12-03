import type { HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { DataBadge, has } from "../../internal/data-slot";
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
	/** The row was clicked, or Enter / Space pressed while it has focus. */
	onOpen?: (event: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>) => void;
	onSave?: () => void;
	onAction?: () => void;
}

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

/**
 * RowItem — one row of a RowGroup: avatar, a name with its `score` pill, a qualifier line,
 * then a status badge and the row's actions. The row itself opens (role=button).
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
		onClick,
		onKeyDown,
		...rest
	} = props;
	/*
	 * vue-ecosphere casts an absent `saved` to false (aria-pressed="false") but leaves an explicit
	 * `undefined` alone (no aria-pressed), which is what EcoRowGroup's data rows pass. Same here.
	 */
	const pressed = saved === undefined && "saved" in props ? undefined : saved ? "true" : "false";
	return (
		<div
			className={cx("rowitem", { "is-sel": selected }, className)}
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
			{has(avatar) ? (
				avatar
			) : initials ? (
				<span className="avatar" aria-hidden="true">
					{initials}
				</span>
			) : null}
			<span className="rowitem__b">
				<span className="rowitem__top">
					<span className="rowitem__n">{name}</span>
					{score && <span className={cx("score", `sc${scoreTone}`)}>{score}</span>}
				</span>
				{hint && <span className="rowitem__h">{hint}</span>}
			</span>
			<span className="rowitem__act" onClick={stop} onKeyDown={stop}>
				{has(actions) ? (
					actions
				) : (
					<>
						{status && <DataBadge badge={status} dot={status.dot !== false} />}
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
