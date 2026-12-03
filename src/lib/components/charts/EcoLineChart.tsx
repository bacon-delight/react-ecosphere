import { Fragment, useRef } from "react";
import { cx } from "../../internal/cx";
import { ChartFrame, type ChartFrameSlots } from "./ChartFrame";
import { EcoChartTooltip } from "./EcoChartTooltip";
import type { ChartAnchor, ChartFormat, ChartLegendItem, ChartSeries, ChartSlot, ChartTooltipData } from "./types";
import { figScale, styleObject, useChartHover, useChartWidth } from "./useChart";
import { defaultFormat, labelledIndices, niceTicks, pointsAttr, r1, slotClass, thinEvery, type Pt } from "./utils";

export interface EcoLineChartProps extends ChartFrameSlots {
	labels: string[];
	/** Two to four series, in slot order. */
	series: ChartSeries[];
	/** The one series the story is about (index or name); the others turn grey and lose their labels. */
	emphasis?: number | string;
	/** Value beside each line's last point. Default: on for four series or fewer. */
	endLabels?: boolean;
	valueFormat?: ChartFormat;
	tickFormat?: ChartFormat;
	/** Long period names for the tooltip ("October 2026"). */
	titles?: string[];
	height?: number;
	width?: number;
	title?: string;
	subtitle?: string;
	caption?: string;
	ariaLabel?: string;
	legend?: boolean;
	emptyTitle?: string;
	emptyText?: string;
	tooltip?: (index: number) => ChartTooltipData;
	/** The period under the pointer or focus, or `null` when none. */
	onActiveChange?: (index: number | null) => void;
}

interface Line {
	cls: string;
	style?: string;
	name: string;
	segments: Pt[][];
	/** The series' own last point with a value, and its index. */
	last?: Pt & { v: number; i: number };
	pts: (Pt | null)[];
	emphasised: boolean;
	slot: ChartSlot;
}

/**
 * LineChart — change over time: a 2px line per series in its slot, a dot on the last point and
 * the value beside it. Two to four series; one y-axis only. Label the line ends rather than every
 * point. `emphasis` keeps one series in its slot colour and greys the rest (`--text-disabled`),
 * which is almost always clearer than several colours competing. Hover or focus a period for a
 * ChartTooltip listing every series.
 */
export function EcoLineChart({
	labels,
	series,
	emphasis,
	endLabels,
	valueFormat,
	tickFormat,
	titles,
	height,
	width,
	title,
	subtitle,
	caption,
	ariaLabel,
	legend = true,
	emptyTitle = "No data yet",
	emptyText = "Lines appear after the first period closes.",
	tooltip,
	onActiveChange,
	...frame
}: EcoLineChartProps) {
	const fig = useRef<HTMLDivElement>(null);
	const W = useChartWidth(fig, 640, width);
	const { active, open, close, focus, tabIndexOf, onKeyDown } = useChartHover(onActiveChange);

	const fmt = valueFormat ?? defaultFormat;
	const tickFmt = tickFormat ?? fmt;
	const n = labels.length;
	const H = height ?? 240;
	const isEmpty = n === 0 || !series.some((s) => s.values.some((v) => v !== null && v !== undefined));

	let emphIdx = -1;
	if (typeof emphasis === "number") emphIdx = emphasis;
	else if (typeof emphasis === "string") emphIdx = series.findIndex((s) => s.name === emphasis);
	const showEnds = endLabels ?? series.length <= 4;

	const layout = (() => {
		const all = series.flatMap((s) => s.values.filter((v): v is number => v !== null && v !== undefined));
		const ticks = niceTicks(Math.max(0, ...all));
		const texts = ticks.ticks.map((t) => (t === 0 ? "0" : tickFmt(t)));
		const padL = Math.max(44, 16 + Math.max(...texts.map((t) => t.length)) * 7);
		const padR = showEnds ? 54 : 16;
		const top = 14;
		const base = H - 28;
		const x1 = W - padR;
		const step = n > 1 ? (x1 - padL) / (n - 1) : 0;
		return {
			padL,
			x1,
			top,
			base,
			step: step || x1 - padL,
			ticks: ticks.ticks.map((t, j) => ({ v: t, text: texts[j] })),
			x: (i: number) => (n > 1 ? padL + i * step : (padL + x1) / 2),
			y: (v: number) => base - (v / ticks.max) * (base - top),
		};
	})();

	const lines: Line[] = series.map((s, j) => {
		const L = layout;
		const pts = s.values
			.slice(0, n)
			.map((v, i) => (v === null || v === undefined ? null : { x: L.x(i), y: L.y(v) }));
		const segments: Pt[][] = [];
		let cur: Pt[] = [];
		for (const p of pts) {
			if (p) cur.push(p);
			else if (cur.length) {
				segments.push(cur);
				cur = [];
			}
		}
		if (cur.length) segments.push(cur);
		let li = -1;
		for (let i = pts.length - 1; i >= 0; i--)
			if (pts[i]) {
				li = i;
				break;
			}
		const grey = emphIdx >= 0 && emphIdx !== j;
		return {
			cls: grey ? "" : slotClass(s.slot, j),
			style: grey ? "color:var(--text-disabled)" : undefined,
			name: s.name,
			segments,
			last: li >= 0 ? { ...(pts[li] as Pt), v: s.values[li] as number, i: li } : undefined,
			pts,
			emphasised: !grey,
			slot: s.slot ?? (Math.min(j + 1, 6) as ChartSlot),
		};
	});

	const keep = labelledIndices(n, thinEvery(layout.step, 44));
	const xls = labels.map((t, i) => ({ t, x: layout.x(i), show: keep.has(i) }));

	const titleOf = (i: number) => titles?.[i] ?? labels[i] ?? "";
	const valueText = (v: number | null | undefined) => (v === null || v === undefined ? "no data" : fmt(v));

	function tipFor(i: number): ChartTooltipData {
		if (tooltip) return tooltip(i);
		return {
			title: titleOf(i),
			rows: series.map((s, j) => ({
				label: s.name,
				value: s.values[i] === null || s.values[i] === undefined ? "—" : fmt(s.values[i] as number),
				slot: s.slot ?? (Math.min(j + 1, 6) as ChartSlot),
				key: "key" as const,
			})),
		};
	}
	const hitLabel = (i: number) => `${titleOf(i)}: ${series.map((s) => `${s.name} ${valueText(s.values[i])}`).join(", ")}.`;

	const tip = active === null ? null : tipFor(active);
	let anchor: ChartAnchor | null = null;
	if (active !== null) {
		const i = active;
		const ys = lines.map((l) => l.pts[i]?.y).filter((y): y is number => y !== undefined);
		const k = figScale(fig, W);
		anchor = { x: layout.x(i) * k, y: (ys.length ? Math.min(...ys) : layout.base) * k, half: 4 };
	}

	const legendItems: ChartLegendItem[] =
		legend && series.length >= 2
			? lines.map((l) => ({
					label: l.name,
					cls: l.cls || undefined,
					style: l.style,
					key: "key" as const,
					n: l.last ? fmt(l.last.v) : undefined,
				}))
			: [];

	const svgLabel = ariaLabel ?? title ?? "Line chart";

	return (
		<ChartFrame
			title={title}
			subtitle={subtitle}
			caption={caption}
			empty={isEmpty}
			emptyIcon="ri-line-chart-line"
			emptyTitle={emptyTitle}
			emptyText={emptyText}
			emptyHeight={H}
			legend={legendItems}
			{...frame}
		>
			<div ref={fig} className="chart__fig" onKeyDown={onKeyDown}>
				<svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={svgLabel}>
					<g aria-hidden="true">
						{layout.ticks.map((t) => (
							<Fragment key={t.v}>
								<line
									className="ax"
									x1={r1(layout.padL)}
									y1={r1(layout.y(t.v))}
									x2={r1(layout.x1)}
									y2={r1(layout.y(t.v))}
								/>
								<text className="ax__t ax__t--y" x={r1(layout.padL - 8)} y={r1(layout.y(t.v) + 4)}>
									{t.text}
								</text>
							</Fragment>
						))}
						{xls.map(
							(l, i) =>
								l.show && (
									<text key={i} className="ax__t ax__t--x" x={r1(l.x)} y={r1(layout.base + 20)}>
										{l.t}
									</text>
								),
						)}
						<line
							className="ax ax--strong"
							x1={r1(layout.padL)}
							y1={r1(layout.base)}
							x2={r1(layout.x1)}
							y2={r1(layout.base)}
						/>
					</g>
					{lines.map((l, j) => {
						const ap = active !== null ? l.pts[active] : null;
						return (
							<g key={j} className={l.cls || undefined} style={styleObject(l.style)} aria-hidden="true">
								<title>{`${l.name}${l.last ? ` — ${labels[l.last.i]} ${fmt(l.last.v)}` : ""}`}</title>
								{l.segments.map((seg, k) => (
									<polyline key={k} className="mk-line" points={pointsAttr(seg)} />
								))}
								{l.last && <circle className="mk-dot" cx={r1(l.last.x)} cy={r1(l.last.y)} r="4" />}
								{active !== null && ap && active !== l.last?.i && (
									<circle className="mk-dot" cx={r1(ap.x)} cy={r1(ap.y)} r="4" />
								)}
								{showEnds && l.emphasised && l.last && (
									<text className="mk-val mk-val--end" x={r1(l.last.x + 10)} y={r1(l.last.y + 4)}>
										{fmt(l.last.v)}
									</text>
								)}
							</g>
						);
					})}
					{labels.map((_, i) => (
						<g key={`h${i}`} className={cx("pt", active === i ? "on" : null)}>
							<rect
								className="mk-hit"
								x={r1(Math.max(0, layout.x(i) - layout.step / 2))}
								y={r1(layout.top)}
								width={r1(layout.step)}
								height={r1(layout.base - layout.top)}
								rx="6"
								tabIndex={tabIndexOf(i, labels.length)}
								role="img"
								aria-label={hitLabel(i)}
								onPointerEnter={() => open(i)}
								onPointerLeave={close}
								onFocus={() => focus(i)}
								onBlur={close}
							/>
						</g>
					))}
				</svg>
				<EcoChartTooltip {...(tip ?? {})} open={tip !== null} anchor={anchor} onClose={close} />
			</div>
		</ChartFrame>
	);
}
