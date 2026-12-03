import { Fragment, useRef } from "react";
import { cx } from "../../internal/cx";
import { ChartFrame, type ChartFrameSlots } from "./ChartFrame";
import { EcoChartTooltip } from "./EcoChartTooltip";
import type {
	BarChartForm,
	ChartAnchor,
	ChartFormat,
	ChartLegendItem,
	ChartSeries,
	ChartSlot,
	ChartTooltipData,
} from "./types";
import { figScale, useChartHover, useChartWidth } from "./useChart";
import {
	bands,
	barWidth,
	changeText,
	columnPath,
	defaultFormat,
	hbarPath,
	labelledIndices,
	niceTicks,
	r1,
	segmentPath,
	signed,
	slotClass,
	thinEvery,
} from "./utils";

export interface EcoBarChartProps extends ChartFrameSlots {
	/** Period or category labels on the axis ("Mar", "Site reliability"). */
	labels: string[];
	/** One series: a value per label. */
	data?: (number | null)[];
	/** Stacked series, bottom segment first (largest at the bottom). */
	series?: ChartSeries[];
	/** Defaults to `stacked` when `series` is given, else `columns`. */
	form?: BarChartForm;
	/** Last period's values for the `ghost` form. */
	ghost?: (number | null)[];
	/** Legend name of this period (`ghost` form). */
	name?: string;
	/** Legend name of the ghost line. */
	ghostName?: string;
	/** Highlighted label (index or label text): `xl on`, and the emphasised bar. Defaults to the latest. */
	current?: number | string;
	/** A target hairline with its label. */
	target?: number;
	targetLabel?: string;
	/** Long period names for the tooltip and the hit labels ("October 2026"). Default: `labels`. */
	titles?: string[];
	/** Unit after the figure: "requests closed", "open". */
	unit?: string;
	/** Formats every figure in the tooltip and the hit labels. */
	valueFormat?: ChartFormat;
	/** Formats cap labels and legend values (e.g. "$74.9k"). Default: `valueFormat`. */
	capFormat?: ChartFormat;
	/** Formats y ticks. Default: `capFormat`. */
	tickFormat?: ChartFormat;
	/** Show a y-axis with dashed gridlines. Default: on for `ghost`, and for `stacked` past 8 periods. */
	axis?: boolean;
	/** viewBox height (px at the measured width). Default 234; horizontal grows with the rows. */
	height?: number;
	/** Fix the viewBox width instead of measuring the frame. */
	width?: number;
	/** Space for the names in the horizontal form. */
	nameWidth?: number;
	/** Denominator for the share in the horizontal form. Default: the sum of `data`. */
	total?: number;
	title?: string;
	subtitle?: string;
	caption?: string;
	ariaLabel?: string;
	legend?: boolean;
	emptyTitle?: string;
	emptyText?: string;
	/** Override the tooltip card for a band. */
	tooltip?: (index: number) => ChartTooltipData;
	/** Override the hit area's label for a band. */
	pointLabel?: (index: number) => string;
	/** The band under the pointer or focus, or `null` when none. */
	onActiveChange?: (index: number | null) => void;
}

interface Bar {
	d: string;
	cls?: string;
}
interface Pt {
	cls: (string | null)[];
	bars: Bar[];
	ghost?: string;
	val?: { x: number; y: number; text: string; end?: boolean };
	name?: { x: number; y: number; text: string };
	hit: { x: number; y: number; w: number; h: number };
	anchor: ChartAnchor;
	label: string;
}

const NO_DATA: (number | null)[] = [];

/**
 * BarChart — magnitude compared across periods or categories: flat columns or bars from zero,
 * 60% of the band (at most 64 units), a 3px radius on the data end only, a strong baseline.
 * Forms: `columns` (values on the caps, no axis), `ghost` (against last period, with a scale),
 * `stacked` (parts of a whole; with a y-axis past eight periods), `horizontal` (long names) and
 * `emphasis` (one bar in accent, the rest `s-rest`, optionally against a `target`).
 * Label the caps or keep the axis, never both. Hover or focus a band for its ChartTooltip.
 */
export function EcoBarChart({
	labels,
	data = NO_DATA,
	series,
	form,
	ghost,
	name = "This year",
	ghostName = "Last year",
	current,
	target,
	targetLabel,
	titles,
	unit,
	valueFormat,
	capFormat,
	tickFormat,
	axis,
	height,
	width,
	nameWidth = 132,
	total,
	title,
	subtitle,
	caption,
	ariaLabel,
	legend = true,
	emptyTitle = "No data yet",
	emptyText = "Bars appear once the first period has a value.",
	tooltip,
	pointLabel,
	onActiveChange,
	...frame
}: EcoBarChartProps) {
	const fig = useRef<HTMLDivElement>(null);
	const effForm: BarChartForm = form ?? (series?.length ? "stacked" : "columns");
	const horizontal = effForm === "horizontal";
	const W = useChartWidth(fig, horizontal ? 554 : 900, width);
	const { active, open, close, focus, tabIndexOf, onKeyDown } = useChartHover(onActiveChange);

	const fmt = valueFormat ?? defaultFormat;
	const capFmt = capFormat ?? fmt;
	const tickFmt = tickFormat ?? capFmt;
	const n = labels.length;
	const titleOf = (i: number) => titles?.[i] ?? labels[i] ?? "";
	const u = (s?: string) => (s ? ` ${s}` : "");

	const stacked = effForm === "stacked" && !!series?.length;
	const seriesList = series ?? [];
	const valueAt = (s: ChartSeries, i: number) => Math.max(0, s.values[i] ?? 0);
	const totals = Array.from({ length: n }, (_, i) =>
		stacked ? seriesList.reduce((t, s) => t + valueAt(s, i), 0) : (data[i] ?? null),
	);
	const isEmpty = n === 0 || !totals.some((v) => v !== null && Number.isFinite(v) && v !== 0);

	let currentIdx: number;
	if (typeof current === "number") currentIdx = current;
	else if (typeof current === "string") currentIdx = labels.indexOf(current);
	else currentIdx = horizontal ? -1 : n - 1;

	const axisOn = !horizontal && (axis ?? (effForm === "ghost" || (stacked && n > 8)));
	/** Which caps carry their value. */
	let caps: "all" | "current" | "none";
	if (effForm === "emphasis") caps = "current";
	else if (effForm === "ghost") caps = "none";
	else if (stacked) caps = axisOn ? "current" : "all";
	else caps = axisOn ? "none" : "all";

	const H = horizontal ? 8 + n * 34 : (height ?? 234);

	const vals = totals.filter((v): v is number => v !== null);
	if (effForm === "ghost") for (const g of ghost ?? []) if (g !== null && g !== undefined) vals.push(g);
	if (target !== undefined) vals.push(target);
	const maxVal = Math.max(0, ...vals);

	/** Vertical layout. */
	const layout = (() => {
		const w = W;
		const narrow = w < 480;
		const ticks = axisOn ? niceTicks(maxVal) : null;
		const tickTexts = ticks ? ticks.ticks.map((t) => (t === 0 ? "0" : tickFmt(t))) : [];
		const longest = Math.max(0, ...tickTexts.map((t) => t.length));
		const padL = ticks ? Math.max(40, 12 + longest * 8 - (narrow ? 4 : 0)) : 8;
		const padR = narrow && ticks ? 4 : 8;
		const top = axisOn ? (caps === "none" ? 14 : 18) : 26;
		const base = H - 32;
		const yMax = ticks ? ticks.max : maxVal || 1;
		const k = (base - top) / yMax;
		const { band, starts } = bands(n, padL, w - padR);
		return { w, padL, padR, top, base, k, band, starts, ticks, tickTexts, y: (v: number) => base - v * k };
	})();

	const hLayout = (() => {
		const x0 = nameWidth;
		const xEnd = W - 40;
		const max = maxVal || 1;
		return { x0, xEnd, k: (xEnd - x0) / max };
	})();

	const shareTotal = total ?? data.reduce<number>((t, v) => t + Math.max(0, v ?? 0), 0);
	const share = (v: number) => (shareTotal > 0 ? `${Math.round((v / shareTotal) * 100)}%` : "—");

	function ariaFor(i: number): string {
		const t = titleOf(i);
		const f = fmt;
		if (stacked) {
			const parts = seriesList.map((s) => `${s.name} ${f(valueAt(s, i))}`).join(", ");
			return `${t}: ${f(totals[i] ?? 0)}${u(unit ?? "total")}. ${parts}.`;
		}
		const v = data[i];
		if (v === null || v === undefined) return `${t}: no data.`;
		if (horizontal) return `${t}: ${f(v)}${u(unit)}, ${share(v)} of the total.`;
		if (effForm === "ghost") {
			const g = ghost?.[i];
			if (g === null || g === undefined) return `${t}: ${f(v)}${u(unit)} ${name.toLowerCase()}.`;
			const d = v - g;
			const dir = d > 0 ? `, up ${f(d)}` : d < 0 ? `, down ${f(-d)}` : ", the same";
			return `${t}: ${f(v)}${u(unit)} ${name.toLowerCase()} against ${f(g)} ${ghostName.toLowerCase()}${dir}.`;
		}
		if (target !== undefined) {
			const d = v - target;
			const rel = d === 0 ? "on" : `${f(Math.abs(d))} ${d > 0 ? "over" : "under"}`;
			return `${t}: ${f(v)}${u(unit)}, ${rel} the target of ${f(target)}.`;
		}
		const prev = i > 0 ? data[i - 1] : null;
		if (prev === null || prev === undefined) return `${t}: ${f(v)}${u(unit)}.`;
		const d = v - prev;
		const dir = d > 0 ? `up ${f(d)}` : d < 0 ? `down ${f(-d)}` : "level";
		return `${t}: ${f(v)}${u(unit)}, ${dir} on ${titleOf(i - 1)}.`;
	}

	function verticalPts(): Pt[] {
		const L = layout;
		const bw = barWidth(L.band);
		return labels.map((_, i) => {
			const start = L.starts[i];
			const bx = start + (L.band - bw) / 2;
			const cx = start + L.band / 2;
			const bars: Bar[] = [];
			const tot = totals[i] ?? 0;
			let barTop = L.base;
			if (stacked) {
				const segs = seriesList.map((s, j) => ({ v: valueAt(s, i), cls: slotClass(s.slot, j) }));
				const positive = segs.map((s, j) => (s.v > 0 ? j : -1)).filter((j) => j >= 0);
				const first = positive[0];
				const last = positive[positive.length - 1];
				let cum = 0;
				segs.forEach((s, j) => {
					if (s.v <= 0) return;
					const yTop = L.y(cum + s.v);
					const bottom = j === first ? L.base : L.y(cum) - 2;
					const d = j === last ? columnPath(bx, bw, bottom, yTop) : segmentPath(bx, bw, yTop, bottom - yTop);
					bars.push({ d, cls: s.cls });
					cum += s.v;
				});
				barTop = L.y(cum);
			} else if (tot > 0) {
				barTop = L.y(tot);
				bars.push({ d: columnPath(bx, bw, L.base, barTop) });
			}
			let ghostD: string | undefined;
			const g = ghost?.[i];
			if (effForm === "ghost" && g !== null && g !== undefined) {
				ghostD = `M${r1(bx - 6)} ${r1(L.y(g))}H${r1(bx + bw + 6)}`;
			}
			const showCap = caps === "all" || (caps === "current" && i === currentIdx);
			const capText = capFmt(tot);
			// Keep a centred cap inside the plot: at narrow widths the last column's label otherwise spills past the right edge.
			const capX = Math.max(capText.length * 3.6 + 1, Math.min(cx, L.w - capText.length * 3.6 - 1));
			const val = showCap && totals[i] !== null ? { x: capX, y: barTop - 8, text: capText } : undefined;
			return {
				cls: ["pt", effForm === "emphasis" && i !== currentIdx ? "s-rest" : null, active === i ? "on" : null],
				bars,
				ghost: ghostD,
				val,
				hit: { x: start, y: L.top, w: L.band, h: L.base - L.top },
				anchor: { x: cx, y: barTop, half: bw / 2 },
				label: pointLabel ? pointLabel(i) : ariaFor(i),
			};
		});
	}

	function horizontalPts(): Pt[] {
		const { x0, k } = hLayout;
		const rowH = 34;
		const th = Math.round(barWidth(rowH));
		return labels.map((label, i) => {
			const y0 = 4 + i * rowH;
			const v = Math.max(0, data[i] ?? 0);
			const end = x0 + v * k;
			const text = capFmt(v);
			return {
				cls: ["pt", active === i ? "on" : null],
				bars: v > 0 ? [{ d: hbarPath(x0, end, y0 + (rowH - th) / 2, th) }] : [],
				name: { x: x0 - 12, y: y0 + 21, text: label },
				val: { x: end + 8, y: y0 + 21, text, end: true },
				hit: { x: 0, y: y0, w: W, h: rowH },
				anchor: { x: end + 8 + text.length * 7, y: y0 + rowH / 2 },
				label: pointLabel ? pointLabel(i) : ariaFor(i),
			};
		});
	}

	const pts: Pt[] = isEmpty ? [] : horizontal ? horizontalPts() : verticalPts();

	function tipFor(i: number): ChartTooltipData {
		if (tooltip) return tooltip(i);
		const f = fmt;
		const t = titleOf(i);
		if (stacked) {
			return {
				title: t,
				total: f(totals[i] ?? 0),
				unit: unit ?? "total",
				rows: seriesList
					.map((s, j) => ({
						label: s.name,
						value: f(valueAt(s, i)),
						slot: s.slot ?? (Math.min(j + 1, 6) as ChartSlot),
						key: "sw" as const,
					}))
					.reverse(),
			};
		}
		const v = data[i];
		if (v === null || v === undefined) return { title: t, total: "—", note: "No data for this period." };
		if (horizontal) {
			return { title: t, total: f(v), unit, rows: [{ label: "Share of total", value: share(v) }] };
		}
		if (effForm === "ghost") {
			const g = ghost?.[i];
			const rows =
				g === null || g === undefined
					? []
					: [
							{ label: ghostName, value: f(g) },
							{ label: "Change", value: changeText(v, g, f) },
						];
			return { title: t, total: f(v), unit: name.toLowerCase(), rows };
		}
		if (target !== undefined) {
			return {
				title: t,
				total: f(v),
				unit,
				rows: [{ label: `Against target of ${f(target)}`, value: signed(v - target, f) }],
			};
		}
		const prev = i > 0 ? data[i - 1] : null;
		const rows =
			prev === null || prev === undefined ? [] : [{ label: `Change on ${titleOf(i - 1)}`, value: changeText(v, prev, f) }];
		return { title: t, total: f(v), unit, rows };
	}

	const tip = active === null ? null : tipFor(active);
	let anchor: ChartAnchor | null = null;
	if (active !== null) {
		const a = pts[active]?.anchor;
		const k = figScale(fig, W);
		anchor = a ? { x: a.x * k, y: a.y * k, half: (a.half ?? 0) * k } : null;
	}

	const xls = (() => {
		if (horizontal || isEmpty) return [];
		const L = layout;
		const keep = labelledIndices(n, thinEvery(L.band));
		return labels.map((text, i) => ({ text, x: L.starts[i] + L.band / 2, show: keep.has(i), on: i === currentIdx }));
	})();

	const grid = layout.ticks ? layout.ticks.ticks.map((t, j) => ({ v: t, y: layout.y(t), text: layout.tickTexts[j] })) : [];

	let legendItems: ChartLegendItem[] = [];
	if (legend) {
		if (effForm === "ghost") {
			legendItems = [
				{ label: name, cls: "s1" },
				{ label: ghostName, key: "key", style: "color:var(--text-primary)" },
			];
		} else if (stacked && seriesList.length >= 2) {
			const last = n - 1;
			legendItems = seriesList.map((s, j) => ({ label: s.name, cls: slotClass(s.slot, j), n: capFmt(valueAt(s, last)) }));
		}
	}

	const svgLabel = ariaLabel ?? title ?? "Bar chart";

	return (
		<ChartFrame
			title={title}
			subtitle={subtitle}
			caption={caption}
			empty={isEmpty}
			emptyTitle={emptyTitle}
			emptyText={emptyText}
			emptyHeight={H + 2}
			legend={legendItems}
			{...frame}
		>
			<div ref={fig} className="chart__fig" onKeyDown={onKeyDown}>
				<svg className={cx("plot", stacked ? null : "s1")} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={svgLabel}>
					{grid.length > 0 && (
						<g aria-hidden="true">
							{grid.map((g) => (
								<Fragment key={g.v}>
									{g.v !== 0 && (
										<line className="grid" x1={r1(layout.padL)} y1={r1(g.y)} x2={r1(W - layout.padR)} y2={r1(g.y)} />
									)}
									<text className="ytick" x={r1(layout.padL - 8)} y={r1(g.y + 4)}>
										{g.text}
									</text>
								</Fragment>
							))}
						</g>
					)}
					{pts.map((p, i) => (
						<Fragment key={i}>
							<g className={cx(p.cls)}>
								{p.bars.map((b, j) =>
									b.cls ? (
										<g key={j} className={b.cls}>
											<path className="bar" d={b.d} />
										</g>
									) : (
										<path key={j} className="bar" d={b.d} />
									),
								)}
								{p.ghost && <path className="ghost" d={p.ghost} />}
								{p.name && (
									<text className="barname" x={r1(p.name.x)} y={r1(p.name.y)} aria-hidden="true">
										{p.name.text}
									</text>
								)}
								{p.val && (
									<text
										className={cx("barval", p.val.end ? "barval--end" : null)}
										x={r1(p.val.x)}
										y={r1(p.val.y)}
										aria-hidden="true"
									>
										{p.val.text}
									</text>
								)}
								<rect
									className="hit"
									x={r1(p.hit.x)}
									y={r1(p.hit.y)}
									width={r1(p.hit.w)}
									height={r1(p.hit.h)}
									rx="6"
									tabIndex={tabIndexOf(i, pts.length)}
									role="img"
									aria-label={p.label}
									onPointerEnter={() => open(i)}
									onPointerLeave={close}
									onFocus={() => focus(i)}
									onBlur={close}
								/>
							</g>
							{xls[i]?.show && (
								<text
									className={cx("xl", xls[i].on ? "on" : null)}
									x={r1(xls[i].x)}
									y={r1(layout.base + 22)}
									aria-hidden="true"
								>
									{xls[i].text}
								</text>
							)}
						</Fragment>
					))}
					{target !== undefined && !horizontal && (
						<>
							<line
								className="target"
								x1={r1(layout.padL)}
								y1={r1(layout.y(target))}
								x2={r1(W - layout.padR)}
								y2={r1(layout.y(target))}
								aria-hidden="true"
							/>
							<text className="targetl" x={r1(layout.padL)} y={r1(layout.y(target) - 7)} aria-hidden="true">
								{targetLabel ?? `Target ${fmt(target)}`}
							</text>
						</>
					)}
					{horizontal ? (
						<line className="ax ax--strong" x1={hLayout.x0} y1="4" x2={hLayout.x0} y2={H - 4} aria-hidden="true" />
					) : (
						<line
							className="ax ax--strong"
							x1={r1(layout.padL)}
							y1={r1(layout.base)}
							x2={r1(W - layout.padR)}
							y2={r1(layout.base)}
							aria-hidden="true"
						/>
					)}
				</svg>
				<EcoChartTooltip {...(tip ?? {})} open={tip !== null} anchor={anchor} onClose={close} />
			</div>
		</ChartFrame>
	);
}
