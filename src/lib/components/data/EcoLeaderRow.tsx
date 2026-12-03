import type { HTMLAttributes, MouseEvent, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { DataBadge, has } from "../../internal/data-slot";
import type { EcoDataBadge } from "./types";

export interface EcoLeaderRowProps extends Omit<HTMLAttributes<HTMLElement>, "children" | "onClick"> {
	name: string;
	/** Why this row is in this list ("Grade 9-B · 98.4% attendance"). One line; it truncates. */
	hint?: string;
	initials?: string;
	/** Replaces the initials avatar (`#avatar`). */
	avatar?: ReactNode;
	rank?: number | string;
	/** First place: the numeral takes `--accent`. */
	top?: boolean;
	status?: EcoDataBadge;
	/** Replaces the status badge (`#badge`). */
	badge?: ReactNode;
	/** Render as a `<button class="lbrl lbr">`. */
	selectable?: boolean;
	selected?: boolean;
	/** The row was clicked (plain or selectable). */
	onClick?: (event: MouseEvent<HTMLElement>) => void;
}

/**
 * LeaderRow — the compact row a rail is made of: position, avatar, a name with one line of
 * why it is here, and its state. `top` puts the leader's numeral in accent; leave `rank` out
 * when the list is not ranked. `selectable` renders the row as a button (`lbrl`) for a rail
 * that selects what the body shows; selected takes the violet selection tint.
 */
export function EcoLeaderRow({ name, hint, initials, avatar, rank, top, status, badge, selectable, selected, onClick, className, ...rest }: EcoLeaderRowProps) {
	const inner = (
		<>
			{rank != null && <span className="lbr__p">{rank}</span>}
			{has(avatar) ? (
				avatar
			) : initials ? (
				<span className="avatar avatar--sm" aria-hidden="true">
					{initials}
				</span>
			) : null}
			<span className="lbr__b">
				<span className="lbr__n">{name}</span>
				{hint && <span className="lbr__h">{hint}</span>}
			</span>
			{has(badge) ? badge : status ? <DataBadge badge={status} dot={status.dot !== false} /> : null}
		</>
	);
	if (selectable)
		return (
			<button
				className={cx("lbrl lbr", { "lbr--top": top, "is-sel": selected }, className)}
				type="button"
				aria-pressed={selected ? "true" : "false"}
				{...(rest as HTMLAttributes<HTMLButtonElement>)}
				onClick={onClick}
			>
				{inner}
			</button>
		);
	return (
		<div className={cx("lbr", { "lbr--top": top }, className)} {...(rest as HTMLAttributes<HTMLDivElement>)} onClick={onClick}>
			{inner}
		</div>
	);
}
