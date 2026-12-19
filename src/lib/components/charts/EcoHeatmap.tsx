import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent } from "react";
import { cx } from "../../internal/cx";
import { EcoChartTooltip } from "./EcoChartTooltip";
import type { ChartAnchor, ChartFormat } from "./types";
import { defaultFormat, heatCuts, heatmapProblem, heatStep } from "./utils";

export interface EcoHeatmapProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
	/** Row labels, top to bottom: "Mon"…"Sun". */
	rows: string[];
	/** Column labels, left to right: "0"…"23". */
	columns: string[];
	/** One row of values per row label, one value per column (`rows.length` × `columns.length`). */
	values: number[][];
	/** Accessible name of the grid: "Requests by weekday and hour". */
	ariaLabel?: string;
	/** Formats a value for the tooltip and each cell's label: `(v) => v + " requests"`. */
	format?: ChartFormat;
}

interface Cell {
	key: string;
	/** 0–4, or null for a blank cell (no value). */
	step: number | null;
	text: string;
	label: string;
}

interface At {
	r: number;
	c: number;
}

const clamp = (v: number, n: number) => Math.min(Math.max(v, 0), Math.max(n - 1, 0));

/**
 * Heatmap — one amount across two categories, such as requests by weekday and hour: a CSS grid of
 * cells with the row and column headers, each cell shaded on the chart ramp in five steps. Step 0
 * (`--p0`) is zero; steps 1–4 (`--p2`…`--p5`) are the quartiles of the distinct values above zero,
 * so a few busy hours never wash out the rest and a run of equal low counts never takes the top
 * step. A missing value is a blank cell, never a zero.
 * The grid is `role="grid"` and one tab stop: the arrow keys move between cells, Home and End to the
 * ends of a row, Ctrl+Home and Ctrl+End to the first and last cell. The cell under the pointer or
 * focus opens a ChartTooltip. Each cell is named "<row> <column>: <value>".
 */
export function EcoHeatmap({ rows, columns, values, ariaLabel = "Heatmap", format, className, ...rest }: EcoHeatmapProps) {
	const root = useRef<HTMLDivElement>(null);
	/** The cell under the pointer or focus, whose tooltip is open. */
	const [active, setActive] = useState<At | null>(null);
	const [anchor, setAnchor] = useState<ChartAnchor | null>(null);
	/** The grid's one tab stop (a roving tabindex): the last cell focused, the first at the start. */
	const [roving, setRoving] = useState<At>({ r: 0, c: 0 });

	const fmt = format ?? defaultFormat;
	const raw = rows.map((_, r) =>
		columns.map((_, c) => {
			const v = values?.[r]?.[c];
			return typeof v === "number" && Number.isFinite(v) ? v : null;
		}),
	);
	const cuts = heatCuts(raw.flat().filter((v): v is number => v !== null));
	const grid = rows.map((row, r) =>
		columns.map((col, c): Cell => {
			const v = raw[r][c];
			const text = v === null ? "no data" : fmt(v);
			return { key: `${r}-${c}`, step: v === null ? null : heatStep(v, cuts), text, label: `${row} ${col}: ${text}` };
		}),
	);

	/* A grid that is not rows × columns still renders: warn once per shape, never throw. */
	const problem = heatmapProblem(rows, columns.length, values);
	useEffect(() => {
		if (problem) console.warn(`[react-ecosphere] ${problem}`);
	}, [problem]);

	const stop: At = { r: clamp(roving.r, rows.length), c: clamp(roving.c, columns.length) };

	function open(r: number, c: number, el: HTMLElement) {
		setActive({ r, c });
		const frame = root.current;
		if (!frame) return;
		const box = el.getBoundingClientRect();
		const f = frame.getBoundingClientRect();
		setAnchor({ x: box.left - f.left + box.width / 2, y: box.top - f.top + box.height / 2, half: box.width / 2 });
	}
	const close = () => setActive(null);

	function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
		if (!(e.target as HTMLElement | null)?.classList?.contains("heatmap__cell")) return;
		const { r, c } = stop;
		const last = { r: rows.length - 1, c: columns.length - 1 };
		let next: At | null = null;
		if (e.key === "ArrowRight") next = { r, c: Math.min(c + 1, last.c) };
		else if (e.key === "ArrowLeft") next = { r, c: Math.max(c - 1, 0) };
		else if (e.key === "ArrowDown") next = { r: Math.min(r + 1, last.r), c };
		else if (e.key === "ArrowUp") next = { r: Math.max(r - 1, 0), c };
		else if (e.key === "Home") next = e.ctrlKey ? { r: 0, c: 0 } : { r, c: 0 };
		else if (e.key === "End") next = e.ctrlKey ? last : { r, c: last.c };
		if (!next) return;
		e.preventDefault();
		setRoving(next);
		const row = root.current?.querySelectorAll(".heatmap__row")[next.r + 1];
		row?.querySelectorAll<HTMLElement>(".heatmap__cell")[next.c]?.focus();
	}

	const cell = active ? grid[active.r]?.[active.c] : undefined;
	const tip =
		active && cell
			? cell.step === null
				? { title: `${rows[active.r]} ${columns[active.c]}`, total: "—", note: "No data." }
				: { title: `${rows[active.r]} ${columns[active.c]}`, total: cell.text, note: undefined }
			: null;

	return (
		<div ref={root} className={cx("heatmap", className)} {...rest}>
			{/* The grid scrolls sideways inside itself when the cells reach their minimum width (a phone),
			    never the page; the tooltip stays outside it, placed over the visible part. */}
			<div className="heatmap__scroll">
				<div
					className="heatmap__grid"
					role="grid"
					aria-label={ariaLabel}
					style={{ "--heatmap-cols": columns.length } as CSSProperties}
					onKeyDown={onKeyDown}
				>
					<div className="heatmap__row" role="row">
						<div className="heatmap__corner" role="gridcell"></div>
						{columns.map((col, c) => (
							<div key={c} className="heatmap__col" role="columnheader">
								{col}
							</div>
						))}
					</div>
					{rows.map((row, r) => (
						<div key={r} className="heatmap__row" role="row">
							<div className="heatmap__head" role="rowheader">
								{row}
							</div>
							{grid[r].map((it, c) => (
								<div
									key={it.key}
									className={cx("heatmap__cell", it.step === null ? "heatmap__cell--blank" : `heatmap__cell--${it.step}`)}
									role="gridcell"
									tabIndex={r === stop.r && c === stop.c ? 0 : -1}
									aria-label={it.label}
									onPointerEnter={(e) => open(r, c, e.currentTarget)}
									onPointerLeave={close}
									onFocus={(e) => {
										setRoving({ r, c });
										open(r, c, e.currentTarget);
									}}
									onBlur={close}
								></div>
							))}
						</div>
					))}
				</div>
			</div>
			<EcoChartTooltip open={tip !== null} anchor={anchor} title={tip?.title} total={tip?.total} note={tip?.note} onClose={close} />
		</div>
	);
}
