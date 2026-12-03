import { useMemo, type CSSProperties, type ReactNode, type TableHTMLAttributes } from "react";
import { cx } from "../../internal/cx";
import { has } from "../../internal/data-slot";
import { useControllableState } from "../../internal/useControllableState";
import type { EcoBranchState, EcoTableColumn, EcoTreeTableRow } from "./types";

/** Scope of a TreeTable `renderCell` entry. */
export interface EcoTreeTableCellScope {
	row: EcoTreeTableRow;
	value: unknown;
	depth: number;
}

export interface EcoTreeTableProps extends Omit<TableHTMLAttributes<HTMLTableElement>, "children" | "onToggle"> {
	columns: EcoTableColumn[];
	rows: EcoTreeTableRow[];
	/** Visually hidden caption. Say that a row with a toggle lists its children below it. */
	caption?: string;
	compact?: boolean;
	sticky?: boolean;
	nowrap?: boolean;
	repeatText?: string;
	/** Ids of the open rows (controlled; v-model:expanded). */
	expanded?: string[];
	defaultExpanded?: string[];
	onExpandedChange?: (expanded: string[]) => void;
	/** A row was opened or closed. Load its level the first time it opens. */
	onToggle?: (row: EcoTreeTableRow, open: boolean) => void;
	/** Retry was pressed in a level that failed to load. */
	onRetry?: (row: EcoTreeTableRow) => void;
	/** The "show more" button of a level was pressed. */
	onMore?: (row: EcoTreeTableRow) => void;
	/** Cell content per column key (`#cell-<key>`). */
	renderCell?: Record<string, (scope: EcoTreeTableCellScope) => ReactNode>;
	/** Replaces a level's "show more" button (`#more`). */
	renderMore?: (scope: { row: EcoTreeTableRow }) => ReactNode;
}

type Line =
	| { kind: "row"; key: string; row: EcoTreeTableRow; depth: number; repeat: boolean; kids: boolean }
	| { kind: "state"; key: string; parent: EcoTreeTableRow; depth: number; state: EcoBranchState; first: boolean }
	| { kind: "more"; key: string; parent: EcoTreeTableRow; depth: number };

const NONE: string[] = [];
const hasKids = (r: EcoTreeTableRow) => !!(r.hasChildren || r.children?.length || r.state);
const depthStyle = (d: number) => (d > 0 ? ({ "--ttable-depth": d } as CSSProperties) : undefined);

/**
 * TreeTable — nested rows inside a table: a row with children gets a toggle in its name cell,
 * and opening it shows that level's rows directly beneath it, indented one step per level,
 * with their own loading, failed, empty and "show more" rows. Rows stay flat `tr`s in one
 * `tbody`. A row whose id repeats among its ancestors never gets a toggle, so a cycle cannot
 * loop. Native table semantics with disclosure buttons, not `role="treegrid"`. Frame it in
 * `EcoDataTable` (as its children) or a `tablewrap`. Listen to `onToggle` to load a level.
 */
export function EcoTreeTable({
	columns,
	rows,
	caption,
	compact,
	sticky,
	nowrap = true,
	repeatText = "Repeats higher up, so it is not expanded again.",
	expanded: expandedProp,
	defaultExpanded = NONE,
	onExpandedChange,
	onToggle,
	onRetry,
	onMore,
	renderCell,
	renderMore,
	className,
	...rest
}: EcoTreeTableProps) {
	const [expanded, setExpanded] = useControllableState(expandedProp, defaultExpanded, onExpandedChange);
	const open = useMemo(() => new Set(expanded), [expanded]);
	const nameKey = columns[0]?.key ?? "";
	const nameOf = (r: EcoTreeTableRow) => String(r.cells[nameKey] ?? "");

	const lines = useMemo(() => {
		const out: Line[] = [];
		const walk = (list: EcoTreeTableRow[], depth: number, ancestors: Set<string>, path: string) => {
			for (const row of list) {
				const repeat = ancestors.has(row.id);
				const kids = hasKids(row) && !repeat;
				const key = `${path}/${row.id}`;
				out.push({ kind: "row", key, row, depth, repeat, kids });
				if (!kids || !open.has(row.id)) continue;
				const d = depth + 1;
				if (row.state === "loading") {
					out.push({ kind: "state", key: `${key}#l1`, parent: row, depth: d, state: "loading", first: true });
					out.push({ kind: "state", key: `${key}#l2`, parent: row, depth: d, state: "loading", first: false });
				} else if (row.state === "error" || row.state === "empty" || (row.children && !row.children.length && !row.hasChildren)) {
					out.push({ kind: "state", key: `${key}#s`, parent: row, depth: d, state: row.state ?? "empty", first: true });
				} else {
					walk(row.children ?? [], d, new Set([...ancestors, row.id]), key);
				}
				if (row.more && row.state !== "loading" && row.state !== "error") out.push({ kind: "more", key: `${key}#m`, parent: row, depth: d });
			}
		};
		walk(rows, 0, new Set(), "");
		return out;
	}, [rows, open]);

	function toggle(row: EcoTreeTableRow) {
		const isOpen = open.has(row.id);
		setExpanded(isOpen ? expanded.filter((x) => x !== row.id) : [...expanded, row.id]);
		onToggle?.(row, !isOpen);
	}

	const display = (col: EcoTableColumn, row: EcoTreeTableRow) => {
		const v = row.cells[col.key];
		return col.format ? col.format(v, row.cells) : v == null ? "" : String(v);
	};

	function cell(col: EcoTableColumn, line: Extract<Line, { kind: "row" }>, fallback: ReactNode) {
		const custom = renderCell?.[col.key]?.({ row: line.row, value: line.row.cells[col.key], depth: line.depth });
		return has(custom) ? custom : fallback;
	}

	function rowLine(line: Extract<Line, { kind: "row" }>) {
		const isOpen = open.has(line.row.id);
		return (
			<tr key={line.key} style={depthStyle(line.depth)}>
				{columns.map((col, i) => {
					if (i > 0)
						return (
							<td key={col.key} className={col.numeric ? "col-num" : undefined}>
								{cell(col, line, display(col, line.row))}
							</td>
						);
					const name = cell(
						col,
						line,
						line.row.href ? (
							<a className="link" href={line.row.href}>
								{display(col, line.row)}
							</a>
						) : (
							display(col, line.row)
						),
					);
					return (
						<th key={col.key} scope="row">
							<span className="ttable__name">
								{line.kids ? (
									<button
										className="iconbtn iconbtn--sm ttable__tog"
										type="button"
										aria-expanded={isOpen ? "true" : "false"}
										aria-label={`${isOpen ? "Collapse" : "Expand"} children for ${nameOf(line.row)}`}
										onClick={() => toggle(line.row)}
									>
										<i className="ri-arrow-right-s-line" aria-hidden="true"></i>
									</button>
								) : (
									<span className="ttable__pad" aria-hidden="true">
										{line.repeat && <i className="ri-loop-left-line"></i>}
									</span>
								)}
								{line.row.sub || line.repeat ? (
									<span className="ttable__b">
										{name}
										<span className="table__s">{line.repeat ? repeatText : line.row.sub}</span>
									</span>
								) : (
									name
								)}
							</span>
						</th>
					);
				})}
			</tr>
		);
	}

	function stateLine(line: Extract<Line, { kind: "state" }>) {
		const p = line.parent;
		let content: ReactNode;
		if (line.state === "loading")
			content = line.first ? (
				<>
					<span className="sr" role="status">
						{p.stateText ?? `Loading children of ${nameOf(p)}`}
					</span>
					<span className="skel" style={{ width: "46%" }} aria-hidden="true"></span>
				</>
			) : (
				<span className="skel" style={{ width: "32%" }}></span>
			);
		else if (line.state === "error")
			content = (
				<div className="notice" role="alert">
					<i className="notice__i ri-error-warning-line" aria-hidden="true"></i>
					<p className="notice__b">
						<b>Children did not load.</b> {p.stateText ?? "The server did not answer in time."}
					</p>
					<span className="notice__a">
						<button className="btn btn--secondary btn--sm" type="button" onClick={() => onRetry?.(p)}>
							Retry
						</button>
					</span>
				</div>
			);
		else content = <p className="ttable__msg">{p.stateText ?? `No child units to show under ${nameOf(p)}.`}</p>;
		return (
			<tr key={line.key} className="ttable__state" style={depthStyle(line.depth)} aria-hidden={line.state === "loading" && !line.first ? "true" : undefined}>
				<td colSpan={columns.length}>{content}</td>
			</tr>
		);
	}

	function moreLine(line: Extract<Line, { kind: "more" }>) {
		const p = line.parent;
		const custom = renderMore?.({ row: p });
		return (
			<tr key={line.key} className="ttable__state" style={depthStyle(line.depth)}>
				<td colSpan={columns.length}>
					<div className="ttable__more">
						<p className="ttable__msg">{p.more?.message}</p>
						{has(custom) ? (
							custom
						) : (
							<button className="btn btn--secondary btn--sm" type="button" onClick={() => onMore?.(p)}>
								{p.more?.label}
							</button>
						)}
					</div>
				</td>
			</tr>
		);
	}

	return (
		<table className={cx("table ttable", { "table--compact": compact, "table--sticky": sticky, "table--nowrap": nowrap }, className)} {...rest}>
			{caption && <caption className="sr">{caption}</caption>}
			<thead>
				<tr>
					{columns.map((col) => (
						<th key={col.key} className={col.numeric ? "col-num" : undefined} scope="col" style={col.width ? { width: col.width } : undefined}>
							{col.label}
						</th>
					))}
				</tr>
			</thead>
			<tbody>{lines.map((line) => (line.kind === "row" ? rowLine(line) : line.kind === "state" ? stateLine(line) : moreLine(line)))}</tbody>
		</table>
	);
}
