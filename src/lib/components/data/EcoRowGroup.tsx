import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { has } from "../../internal/data-slot";
import { EcoRowItem } from "./EcoRowItem";
import type { EcoRowItemData, EcoScoreStep } from "./types";

export interface EcoRowGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> {
	title: string;
	/** Band dot / default score step, 1…6. */
	tone?: EcoScoreStep;
	/** Heading level of the band title. */
	level?: 2 | 3 | 4;
	/** Rows as data; or put `EcoRowItem`s in `children`. */
	items?: EcoRowItemData[];
	/** A data row was opened. */
	onOpen?: (item: EcoRowItemData) => void;
	/** A data row's save button was pressed. */
	onSave?: (item: EcoRowItemData) => void;
	/** A data row's primary was pressed. */
	onAction?: (item: EcoRowItemData) => void;
	/** Replaces each data row's badge, save button and primary (`#actions="{ item }"`). */
	renderActions?: (scope: { item: EcoRowItemData }) => ReactNode;
	/** `EcoRowItem`s, instead of `items`. */
	children?: ReactNode;
}

/**
 * RowGroup — a titled band with its rows underneath: the unit you repeat when a list is
 * ranked or bucketed rather than flat. The band dot takes the same `dot1`…`dot6` ramp as
 * `score`, so a group's colour and its rows' scores agree. Two or three groups per view.
 */
export function EcoRowGroup({ title, tone = 1, level = 2, items, onOpen, onSave, onAction, renderActions, children, className, ...rest }: EcoRowGroupProps) {
	const Heading = `h${level}` as "h2";
	return (
		<div className={cx("rowgroup", className)} {...rest}>
			<div className="rowgroup__head">
				<span className={cx("rowgroup__dot", `dot${tone}`)} aria-hidden="true"></span>
				<Heading className="rowgroup__t">{title}</Heading>
				<span className="rowgroup__rule" aria-hidden="true"></span>
			</div>
			{has(children)
				? children
				: items?.map((item) => (
						<EcoRowItem
							key={item.id}
							name={item.name}
							hint={item.hint}
							initials={item.initials}
							score={item.score}
							scoreTone={item.scoreTone ?? tone}
							status={item.status}
							saved={!!item.saved}
							actions={renderActions?.({ item })}
							onOpen={() => onOpen?.(item)}
							onSave={() => onSave?.(item)}
							onAction={() => onAction?.(item)}
						/>
					))}
		</div>
	);
}
