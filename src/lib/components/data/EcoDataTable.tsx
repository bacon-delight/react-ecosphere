import { useRef, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useFillHeight } from "../../hooks/useFillHeight";
import { has } from "../../internal/data-slot";
import { useControllableState } from "../../internal/useControllableState";
import { EcoTable, type EcoTableCellScope, type EcoTableExpandedScope, type EcoTableHeadScope } from "./EcoTable";
import type { EcoRowExpandable, EcoRowKey, EcoRowToggleLabel, EcoTableColumn, EcoTableRow, EcoTableSort } from "./types";

/** Scope of `renderActions`: the selected keys and a function that clears them. */
export interface EcoDataTableActionsScope {
	selected: EcoRowKey[];
	clear: () => void;
}

export interface EcoDataTableProps extends Omit<HTMLAttributes<HTMLElement>, "title" | "children"> {
	title?: string;
	/** Total shown beside the title ("1,284"). */
	count?: string | number;
	/** Accessible name of the frame (defaults to `title`). */
	label?: string;
	columns?: EcoTableColumn[];
	rows?: EcoTableRow[];
	rowKey?: string | ((row: EcoTableRow) => EcoRowKey);
	/** Visually hidden caption (defaults to `title`). */
	caption?: string;
	compact?: boolean;
	sticky?: boolean;
	nowrap?: boolean;
	pinFirst?: boolean;
	pinLast?: boolean;
	rowHeader?: boolean;
	selectable?: boolean;
	manualSort?: boolean;
	loading?: boolean;
	/** Scroll area height, e.g. "330px" (the stylesheet default is 420px). */
	maxHeight?: string;
	/**
	 * Fill the page down to the bottom of the window, for a screen that only shows this table:
	 * the rows scroll inside the frame and the footer stays in view. Never shorter than 320px.
	 */
	fill?: boolean;
	rowLabel?: (row: EcoTableRow) => string;
	/** Message for a failed load; shows a notice with Retry instead of the table. */
	error?: string;
	errorTitle?: string;
	clearLabel?: string;
	/**
	 * Rows that open a detail row (`renderExpanded`) under them: `true` for every row, or a
	 * function picking them. Adds a toggle column after the selection column.
	 */
	expandable?: EcoRowExpandable;
	/** Name of a closed row's toggle: a prefix before `rowLabel(row)` ("Show details for"), or a function of the row. */
	expandLabel?: EcoRowToggleLabel;
	/** Name of an open row's toggle: a prefix before `rowLabel(row)` ("Hide details for"), or a function of the row. */
	collapseLabel?: EcoRowToggleLabel;
	/** Visually hidden header of the toggle column (default "Details"). */
	expandColumnLabel?: string;
	/** Selected row keys (controlled; v-model:selected). */
	selected?: EcoRowKey[];
	defaultSelected?: EcoRowKey[];
	onSelectedChange?: (selected: EcoRowKey[]) => void;
	/** The sort (controlled; v-model:sort). `null` is unsorted. */
	sort?: EcoTableSort | null;
	defaultSort?: EcoTableSort | null;
	onSortChange?: (sort: EcoTableSort | null) => void;
	/** Keys of the rows whose detail row is open (controlled; v-model:expanded). */
	expanded?: EcoRowKey[];
	defaultExpanded?: EcoRowKey[];
	onExpandedChange?: (expanded: EcoRowKey[]) => void;
	/** Retry was pressed in the error notice. */
	onRetry?: () => void;
	/** A row's detail row opened. */
	onExpand?: (row: EcoTableRow) => void;
	/** A row's detail row closed. */
	onCollapse?: (row: EcoTableRow) => void;
	/** Toolbar end, beside the title (`#tools`). */
	tools?: ReactNode;
	/** Search and filter bar (`dtable__bar`, `#bar`). */
	bar?: ReactNode;
	/** Pager (`dtable__foot`, `#footer`). */
	footer?: ReactNode;
	/** Bulk actions in the selection bar (`#actions`). One filled button; a destructive one names the count. */
	renderActions?: (scope: EcoDataTableActionsScope) => ReactNode;
	/** Replaces the error notice's Retry button (`#error-actions`). */
	errorActions?: ReactNode;
	/** EmptyState markup in the frame when there are no rows (`#empty`). */
	empty?: ReactNode;
	/** Cell content per column key (`#cell-<key>`), passed to the table. */
	renderCell?: Record<string, (scope: EcoTableCellScope) => ReactNode>;
	/** Header content per column key (`#head-<key>`), passed to the table. */
	renderHead?: Record<string, (scope: EcoTableHeadScope) => ReactNode>;
	/** Content of an open row's detail row (`#expanded`). */
	renderExpanded?: (scope: EcoTableExpandedScope) => ReactNode;
	/** Frame any other table (e.g. `EcoTreeTable`) in `dtable__scroll` instead. */
	children?: ReactNode;
}

const NONE: EcoRowKey[] = [];
const NO_COLUMNS: EcoTableColumn[] = [];
const NO_ROWS: EcoTableRow[] = [];

/**
 * DataTable — the table with its working parts in one frame: a title and count with tools,
 * a bar for search and filter chips, the scrolling table, and a footer for the pager. When
 * rows are checked, the same top bar switches to `is-sel`: it says how many are selected,
 * shows the bulk actions (`renderActions`) and "Clear selection" — one row of controls in two
 * states, never a second bar. Keep one filled button there; a destructive action names the
 * count ("Delete 2 requests"). Loading keeps the header with skeleton rows; no rows shows
 * `empty` inside the frame; a failed load shows a notice with Retry, never an empty table.
 * An `expandable` row opens its `renderExpanded` detail in a full-width row under it; keep that
 * for a row's secondary facts, and nest rows with `EcoTreeTable` instead.
 * Put any other table (e.g. `EcoTreeTable`) in `children` to frame it instead.
 */
export function EcoDataTable({
	title,
	count,
	label,
	columns = NO_COLUMNS,
	rows = NO_ROWS,
	rowKey = "id",
	caption,
	compact,
	sticky = true,
	nowrap = true,
	pinFirst,
	pinLast,
	rowHeader = true,
	selectable,
	manualSort,
	loading,
	maxHeight,
	fill,
	rowLabel,
	error,
	errorTitle = "Rows did not load.",
	clearLabel = "Clear selection",
	expandable,
	expandLabel = "Show details for",
	collapseLabel = "Hide details for",
	expandColumnLabel = "Details",
	selected: selectedProp,
	defaultSelected = NONE,
	onSelectedChange,
	sort: sortProp,
	defaultSort = null,
	onSortChange,
	expanded: expandedProp,
	defaultExpanded = NONE,
	onExpandedChange,
	onRetry,
	onExpand,
	onCollapse,
	tools,
	bar,
	footer,
	renderActions,
	errorActions,
	empty,
	renderCell,
	renderHead,
	renderExpanded,
	children,
	className,
	...rest
}: EcoDataTableProps) {
	const [selected, setSelected] = useControllableState(selectedProp, defaultSelected, onSelectedChange);
	const [sort, setSort] = useControllableState<EcoTableSort | null>(sortProp, defaultSort, onSortChange);
	const [expanded, setExpanded] = useControllableState(expandedProp, defaultExpanded, onExpandedChange);

	const clear = () => setSelected([]);
	const frame = useRef<HTMLElement>(null);
	useFillHeight(frame, fill ? "height" : false);
	const scrollStyle = maxHeight ? { maxHeight } : undefined;
	const isEmpty = !loading && !rows.length && has(empty) && !has(children);

	let content: ReactNode;
	if (error)
		content = (
			<div className="notice" role="alert">
				<i className="notice__i ri-error-warning-line" aria-hidden="true"></i>
				<p className="notice__b">
					<b>{errorTitle}</b> {error}
				</p>
				<span className="notice__a" style={{ display: "flex", gap: 8 }}>
					{has(errorActions) ? (
						errorActions
					) : (
						<button className="btn btn--secondary btn--sm" type="button" onClick={() => onRetry?.()}>
							Retry
						</button>
					)}
				</span>
			</div>
		);
	else if (isEmpty) content = empty;
	else if (has(children))
		content = (
			<div className="dtable__scroll" style={scrollStyle}>
				{children}
			</div>
		);
	else
		content = (
			<EcoTable
				selected={selected}
				onSelectedChange={setSelected}
				sort={sort}
				onSortChange={setSort}
				expanded={expanded}
				onExpandedChange={setExpanded}
				wrapClass="dtable__scroll"
				style={scrollStyle}
				columns={columns}
				rows={rows}
				rowKey={rowKey}
				caption={caption ?? title}
				compact={compact}
				sticky={sticky}
				nowrap={nowrap}
				pinFirst={pinFirst}
				pinLast={pinLast}
				rowHeader={rowHeader}
				selectable={selectable}
				manualSort={manualSort}
				loading={loading}
				rowLabel={rowLabel}
				expandable={expandable}
				expandLabel={expandLabel}
				collapseLabel={collapseLabel}
				expandColumnLabel={expandColumnLabel}
				onExpand={onExpand}
				onCollapse={onCollapse}
				renderCell={renderCell}
				renderHead={renderHead}
				renderExpanded={renderExpanded}
			/>
		);

	return (
		<section ref={frame} className={cx("dtable", { "dtable--fill": fill }, className)} aria-label={label ?? title} aria-busy={loading ? "true" : undefined} {...rest}>
			{selected.length ? (
				<div className="dtable__top is-sel">
					<span className="dtable__t" aria-live="polite">
						{selected.length} selected
					</span>
					<span className="dtable__end">
						{renderActions?.({ selected, clear })}
						<button className="btn btn--tertiary btn--sm" type="button" onClick={clear}>
							{clearLabel}
						</button>
					</span>
				</div>
			) : title || has(tools) ? (
				<div className="dtable__top">
					{title && <span className="dtable__t">{title}</span>}
					{count != null && <span className="dtable__n">{count}</span>}
					{has(tools) && <span className="dtable__end">{tools}</span>}
				</div>
			) : null}
			{has(bar) && <div className="dtable__bar">{bar}</div>}
			{content}
			{has(footer) && <div className="dtable__foot">{footer}</div>}
		</section>
	);
}
