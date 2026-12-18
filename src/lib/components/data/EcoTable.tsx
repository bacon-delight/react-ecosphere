import { Fragment, useEffect, useMemo, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { has } from "../../internal/data-slot";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { useFillHeight } from "../../hooks/useFillHeight";
import { useScrollable } from "../../internal/useScrollable";
import type { EcoRowExpandable, EcoRowKey, EcoRowToggleLabel, EcoTableColumn, EcoTableRow, EcoTableSort } from "./types";

/** Scope of a `renderCell` entry. */
export interface EcoTableCellScope {
	row: EcoTableRow;
	value: unknown;
	index: number;
}

/** Scope of a `renderHead` entry. */
export interface EcoTableHeadScope {
	column: EcoTableColumn;
}

/** Scope of `renderExpanded`. */
export interface EcoTableExpandedScope {
	row: EcoTableRow;
	index: number;
}

export interface EcoTableProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
	columns: EcoTableColumn[];
	rows: EcoTableRow[];
	/** Row identity: a property name or a function (default `"id"`). */
	rowKey?: string | ((row: EcoTableRow) => EcoRowKey);
	/** Visually hidden caption naming the table. */
	caption?: string;
	compact?: boolean;
	/** Header stays put while the body scrolls (`table--sticky`). */
	sticky?: boolean;
	/** One line per row; a wide table scrolls sideways (`table--nowrap`). */
	nowrap?: boolean;
	/** Fixed layout (`table--fixedw`): column widths come from the header. */
	fixed?: boolean;
	/** Freeze the first (identifying) column. */
	pinFirst?: boolean;
	/** Freeze the last (action) column. */
	pinLast?: boolean;
	/** Render the first column as the row header (`th scope="row"`). */
	rowHeader?: boolean;
	/** Checkbox column with select-all; use `selected` / `onSelectedChange`. */
	selectable?: boolean;
	/** Report sort changes but leave `rows` in the given order (server-side sorting). */
	manualSort?: boolean;
	/** Skeleton rows with `aria-busy` while the page loads. */
	loading?: boolean;
	loadingRows?: number;
	/** Class of the scroll wrapper (default `tablewrap`; `EcoDataTable` passes `dtable__scroll`). */
	wrapClass?: string;
	/** Accessible name of a row's checkbox target; defaults to the first column's text. */
	rowLabel?: (row: EcoTableRow) => string;
	selectAllLabel?: string;
	/** Accessible name of the scroll wrapper while it scrolls, when there is no `caption`. */
	scrollLabel?: string;
	/** Grow to the bottom of the window when the page is short, for a screen that only shows this table. */
	fill?: boolean;
	/**
	 * Rows that open a detail row (`renderExpanded`) under them: `true` for every row, or a
	 * function picking them. Adds a toggle column after the selection column.
	 */
	expandable?: EcoRowExpandable;
	/** Name of a closed row's toggle: a prefix before `rowLabel(row)`, or a function of the row. */
	expandLabel?: EcoRowToggleLabel;
	/** Name of an open row's toggle: a prefix before `rowLabel(row)`, or a function of the row. */
	collapseLabel?: EcoRowToggleLabel;
	/** Visually hidden header of the toggle column. */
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
	/** A row's detail row opened. */
	onExpand?: (row: EcoTableRow) => void;
	/** A row's detail row closed. */
	onCollapse?: (row: EcoTableRow) => void;
	/** Cell content per column key (`#cell-<key>`). */
	renderCell?: Record<string, (scope: EcoTableCellScope) => ReactNode>;
	/** Header content per column key (`#head-<key>`). */
	renderHead?: Record<string, (scope: EcoTableHeadScope) => ReactNode>;
	/** Shown in a full-width row when there are no rows (`#empty`). */
	empty?: ReactNode;
	/** Content of an open row's full-width detail row (`#expanded`). */
	renderExpanded?: (scope: EcoTableExpandedScope) => ReactNode;
}

const NONE: EcoRowKey[] = [];
const SKEL = ["58%", "71%", "44%", "66%", "52%", "63%"];

function compare(a: unknown, b: unknown): number {
	const an = a == null || a === "";
	const bn = b == null || b === "";
	if (an || bn) return an && bn ? 0 : an ? 1 : -1;
	if (typeof a === "number" && typeof b === "number") return a - b;
	return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
}

/** Sets the select-all box's `indeterminate` property (an attribute cannot). */
function useIndeterminate(on: boolean) {
	const ref = useRef<HTMLInputElement>(null);
	useEffect(() => {
		if (ref.current) ref.current.indeterminate = on;
	});
	return ref;
}

/**
 * Table — the base table: a header, hairline-separated rows, figure columns and an optional
 * compact density. Data-driven: pass `columns` and `rows`, and override any cell with
 * `renderCell[key]` or header with `renderHead[key]`. Figures go in `numeric` columns
 * (`col-num`, right-aligned, tabular). Never striped. Selection is the violet tint with an
 * accent rule; sortable headers carry `aria-sort` and a `sortbtn`. Pin the identifying first
 * column and the action column of a wide table with `pinFirst` / `pinLast`. An `expandable` row
 * gets a chevron toggle in a leading column and opens its `renderExpanded` content in a
 * full-width row directly under it — for a row's secondary detail, not for a hierarchy (use
 * EcoTreeTable).
 */
export function EcoTable({
	columns,
	rows,
	rowKey = "id",
	caption,
	compact,
	sticky,
	nowrap,
	fixed,
	pinFirst,
	pinLast,
	rowHeader,
	selectable,
	manualSort,
	loading,
	loadingRows = 4,
	wrapClass = "tablewrap",
	rowLabel,
	selectAllLabel = "Select all rows on this page",
	scrollLabel = "Table",
	fill,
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
	onExpand,
	onCollapse,
	renderCell,
	renderHead,
	empty,
	renderExpanded,
	className,
	onScroll,
	...rest
}: EcoTableProps) {
	const [selected, setSelected] = useControllableState(selectedProp, defaultSelected, onSelectedChange);
	const [sort, setSort] = useControllableState<EcoTableSort | null>(sortProp, defaultSort, onSortChange);
	const [expanded, setExpanded] = useControllableState(expandedProp, defaultExpanded, onExpandedChange);
	const [scrolled, setScrolled] = useState(false);
	const uid = useEcoId("tbl");
	/* While the wrapper scrolls it is a tab stop, so the arrow keys can scroll it. */
	const wrap = useRef<HTMLDivElement>(null);
	const scrollable = useScrollable(wrap);
	useFillHeight(wrap, fill ? "min" : false);

	const keyOf = (row: EcoTableRow): EcoRowKey => (typeof rowKey === "function" ? rowKey(row) : (row[rowKey] as EcoRowKey));

	const viewRows = useMemo(() => {
		const s = sort;
		if (!s || manualSort) return rows;
		const col = columns.find((c) => c.key === s.key);
		if (!col) return rows;
		const get = col.sortValue ?? ((r: EcoTableRow) => r[col.key] as string | number | null | undefined);
		const dir = s.dir === "desc" ? -1 : 1;
		return rows
			.map((r, i) => ({ r, i }))
			.sort((x, y) => compare(get(x.r), get(y.r)) * dir || x.i - y.i)
			.map((x) => x.r);
	}, [sort, manualSort, rows, columns]);

	function toggleSort(col: EcoTableColumn) {
		const s = sort;
		if (!s || s.key !== col.key) setSort({ key: col.key, dir: "asc" });
		else if (s.dir === "asc") setSort({ key: col.key, dir: "desc" });
		else setSort(null);
	}
	const ariaSort = (col: EcoTableColumn) => (sort?.key === col.key ? (sort.dir === "asc" ? "ascending" : "descending") : undefined);
	const sortIcon = (col: EcoTableColumn) => (sort?.key === col.key && sort.dir === "desc" ? "ri-arrow-down-line" : "ri-arrow-up-line");

	const pageKeys = viewRows.map(keyOf);
	const selSet = new Set(selected);
	const allSelected = pageKeys.length > 0 && pageKeys.every((k) => selSet.has(k));
	const someSelected = !allSelected && pageKeys.some((k) => selSet.has(k));
	const allRef = useIndeterminate(someSelected);

	function toggleAll() {
		const page = new Set(pageKeys);
		setSelected(allSelected ? selected.filter((k) => !page.has(k)) : [...selected, ...pageKeys.filter((k) => !selSet.has(k))]);
	}
	function toggleRow(k: EcoRowKey) {
		setSelected(selSet.has(k) ? selected.filter((x) => x !== k) : [...selected, k]);
	}

	const labelOf = (row: EcoTableRow) => (rowLabel ? rowLabel(row) : String(row[columns[0]?.key ?? ""] ?? ""));

	const detailId = (index: number) => `${uid}-x${index}`;
	const expSet = new Set(expanded);
	const canExpand = (row: EcoTableRow) => (typeof expandable === "function" ? expandable(row) : !!expandable);
	const isOpen = (row: EcoTableRow) => canExpand(row) && expSet.has(keyOf(row));

	function toggleExpand(row: EcoTableRow) {
		const k = keyOf(row);
		const wasOpen = expSet.has(k);
		setExpanded(wasOpen ? expanded.filter((x) => x !== k) : [...expanded, k]);
		if (wasOpen) onCollapse?.(row);
		else onExpand?.(row);
	}
	function toggleLabel(row: EcoTableRow) {
		const l = isOpen(row) ? collapseLabel : expandLabel;
		return typeof l === "function" ? l(row) : `${l} ${labelOf(row)}`;
	}

	function display(col: EcoTableColumn, row: EcoTableRow) {
		const v = row[col.key];
		if (col.format) return col.format(v, row);
		return v == null ? "" : String(v);
	}

	const last = columns.length - 1;
	const colspan = columns.length + (selectable ? 1 : 0) + (expandable ? 1 : 0);
	const pinned = pinFirst || pinLast;

	const cellClass = (col: EcoTableColumn, i: number) =>
		cx({
			"col-num": col.numeric,
			"col-act": col.action,
			"is-pin": pinFirst && i === 0,
			"is-pin--next": pinFirst && i === 0 && selectable,
			"is-pin--exp": pinFirst && i === 0 && !!expandable,
			"is-pin-end": pinLast && i === last,
		}) || undefined;

	function head(col: EcoTableColumn) {
		const custom = renderHead?.[col.key]?.({ column: col });
		if (has(custom)) return custom;
		if (col.sortable)
			return (
				<button className="sortbtn" type="button" onClick={() => toggleSort(col)}>
					{col.label}
					<i className={sortIcon(col)} aria-hidden="true"></i>
				</button>
			);
		if (col.srLabel || col.action) return <span className="sr">{col.label}</span>;
		return col.label;
	}

	function cell(col: EcoTableColumn, row: EcoTableRow, index: number) {
		const custom = renderCell?.[col.key]?.({ row, value: row[col.key], index });
		return has(custom) ? custom : display(col, row);
	}

	function body() {
		if (loading)
			return Array.from({ length: loadingRows }, (_, n) => (
				<tr key={`sk${n + 1}`} aria-hidden="true">
					<td colSpan={colspan}>
						<span className="skel" style={{ width: SKEL[n % SKEL.length] }}></span>
					</td>
				</tr>
			));
		if (!viewRows.length && has(empty))
			return (
				<tr>
					<td colSpan={colspan}>{empty}</td>
				</tr>
			);
		return viewRows.map((row, ri) => {
			const k = keyOf(row);
			const open = isOpen(row);
			return (
				<Fragment key={k}>
					<tr className={cx({ "is-sel": selectable && selSet.has(k), "is-open": open }) || undefined}>
						{selectable && (
							<td className={cx("col-sel", { "is-pin": pinFirst })}>
								<input className="cbox" type="checkbox" checked={selSet.has(k)} aria-label={`Select ${labelOf(row)}`} onChange={() => toggleRow(k)} />
							</td>
						)}
						{expandable && (
							<td className={cx("col-exp", { "is-pin": pinFirst, "is-pin--next": pinFirst && selectable })}>
								{canExpand(row) && (
									<button
										className="iconbtn iconbtn--sm table__tog"
										type="button"
										aria-expanded={open ? "true" : "false"}
										aria-controls={open ? detailId(ri) : undefined}
										aria-label={toggleLabel(row)}
										onClick={() => toggleExpand(row)}
									>
										<i className="ri-arrow-right-s-line" aria-hidden="true"></i>
									</button>
								)}
							</td>
						)}
						{columns.map((col, i) =>
							rowHeader && i === 0 ? (
								<th key={col.key} className={cellClass(col, i)} scope="row">
									{cell(col, row, ri)}
								</th>
							) : (
								<td key={col.key} className={cellClass(col, i)}>
									{cell(col, row, ri)}
								</td>
							),
						)}
					</tr>
					{open && (
						<tr id={detailId(ri)} className={cx("table__detail", { "table__detail--sel": selectable })}>
							<td colSpan={colspan}>{renderExpanded?.({ row, index: ri })}</td>
						</tr>
					)}
				</Fragment>
			);
		});
	}

	return (
		<div
			ref={wrap}
			className={cx(wrapClass, { "is-scrolled": scrolled, "tablewrap--fill": fill }, className)}
			tabIndex={scrollable ? 0 : undefined}
			role={scrollable ? "group" : undefined}
			aria-label={scrollable ? caption || scrollLabel : undefined}
			{...rest}
			onScroll={(e) => {
				setScrolled(e.currentTarget.scrollLeft > 0);
				onScroll?.(e);
			}}
		>
			<table
				className={cx("table", {
					"table--compact": compact,
					"table--sticky": sticky,
					"table--nowrap": nowrap,
					"table--fixedw": fixed,
					"table--pinned": pinned && wrapClass === "tablewrap",
				})}
				aria-busy={loading ? "true" : undefined}
			>
				{caption && <caption className="sr">{caption}</caption>}
				<thead>
					<tr>
						{selectable && (
							<th className={cx("col-sel", { "is-pin": pinFirst })} scope="col">
								<input
									ref={allRef}
									className="cbox"
									type="checkbox"
									checked={allSelected}
									disabled={loading || !pageKeys.length}
									aria-label={selectAllLabel}
									onChange={toggleAll}
								/>
							</th>
						)}
						{expandable && (
							<th className={cx("col-exp", { "is-pin": pinFirst, "is-pin--next": pinFirst && selectable })} scope="col">
								<span className="sr">{expandColumnLabel}</span>
							</th>
						)}
						{columns.map((col, i) => (
							<th
								key={col.key}
								className={cellClass(col, i)}
								scope="col"
								aria-sort={col.sortable ? ariaSort(col) : undefined}
								style={col.width ? { width: col.width } : undefined}
							>
								{head(col)}
							</th>
						))}
					</tr>
				</thead>
				<tbody>{body()}</tbody>
			</table>
		</div>
	);
}
