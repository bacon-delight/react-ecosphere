import { Fragment, useRef } from "react";
import { cx } from "../../internal/cx";
import { ChartFrame, type ChartFrameSlots } from "./ChartFrame";
import { EcoChartTooltip } from "./EcoChartTooltip";
import type { ChartAnchor, ChartFormat, ChartLegendItem, ChartTooltipData, DivergingDatum } from "./types";
import { figScale, useChartHover, useChartWidth } from "./useChart";
import {
	bands,
	barWidth,
	columnDownPath,
	columnPath,
	defaultFormat,
	labelledIndices,
	MINUS,
	niceSpan,
	r1,
	thinEvery,
} from "./utils";

export interface EcoDivergingBarChartProps extends ChartFrameSlots {
	data: DivergingDatum[];
	/** Words for the side above the line. */
	overLabel?: string;
	/** Words for the side below the line. */
	underLabel?: string;
	/** Full figures for the tooltip and hit labels ("$15,800"). */
	valueFormat?: ChartFormat;
	/** Tick figures without a sign ("$10k"); the chart adds "+" / "−". */
	tickFormat?: ChartFormat;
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

/**
 * DivergingBarChart — two opposed amounts per period, growing up and down from one strong zero
 * line: over above it in `s1`, under below it in `s6`. One shared "nice" scale, signed ticks,
 * bars 60% of the band (at most 26 units) that stop 1px short of zero, a 3px stub for a tiny
 * amount, and a two-line month / year axis thinned from the latest. Never red and green: the sides
 * are named in words in the legend, the ticks, the tooltip and every hit label.
 */
export function EcoDivergingBarChart({
	data,
	overLabel = "Over budget",
	underLabel = "Under budget",
	valueFormat,
	tickFormat,
	height,
	width,
	title,
	subtitle,
	caption,
	ariaLabel,
	legend = true,
	emptyTitle = "Nothing to compare yet",
	emptyText = "Bars appear once a period has both amounts recorded.",
	tooltip,
	onActiveChange,
	...frame
}: EcoDivergingBarChartProps) {
	const fig = useRef<HTMLDivElement>(null);
	const W = useChartWidth(fig, 900, width);
	const { active, open, close, focus, tabIndexOf, onKeyDown } = useChartHover(onActiveChange);

	const fmt = valueFormat ?? defaultFormat;
	const tickFmt = tickFormat ?? fmt;
	const n = data.length;
	const H = height ?? 240;
	const isEmpty = n === 0;

	const layout = (() => {
		const narrow = W < 480;
		const hi = Math.max(0, ...data.map((d) => d.over));
		const lo = Math.max(0, ...data.map((d) => d.under));
		const { step, top: vTop, bottom: vBot } = niceSpan(hi, lo);
		const span = vTop + vBot || 1;
		const top = 14;
		const bottom = H - 42;
		const y = (v: number) => top + ((vTop - v) / span) * (bottom - top);
		const zero = y(0);
		const ticks: { v: number; y: number; text: string }[] = [];
		for (let v = -vBot; v <= vTop + step * 1e-9; v += step) {
			const vv = Number(v.toPrecision(12));
			const ty = y(vv);
			if (vv !== 0 && Math.abs(ty - zero) < 16) continue;
			const text = vv === 0 ? "0" : vv > 0 ? `+${tickFmt(vv)}` : `${MINUS}${tickFmt(-vv)}`;
			ticks.push({ v: vv, y: ty, text });
		}
		const longest = Math.max(...ticks.map((t) => t.text.length));
		const padL = Math.max(40, 16 + longest * 8 - (narrow ? 8 : 0));
		const padR = narrow ? 4 : 8;
		const { band, starts } = bands(n, padL, W - padR);
		return { padL, padR, top, bottom, y, zero, ticks, band, starts };
	})();

	const pts = (() => {
		const L = layout;
		const bw = barWidth(L.band, 26);
		const every = thinEvery(L.band);
		const keep = labelledIndices(n, every);
		let lastYear: string | undefined;
		return data.map((d, i) => {
			const start = L.starts[i];
			const bx = start + (L.band - bw) / 2;
			const cx = start + L.band / 2;
			let over = "";
			let overTop = L.zero - 1;
			if (d.over > 0) {
				overTop = Math.min(L.y(d.over), L.zero - 1 - 3);
				over = columnPath(bx, bw, L.zero - 1, overTop);
			}
			let under = "";
			let underEnd = L.zero + 1;
			if (d.under > 0) {
				underEnd = Math.max(L.y(-d.under), L.zero + 1 + 3);
				under = columnDownPath(bx, bw, L.zero + 1, underEnd);
			}
			const show = keep.has(i);
			let year: string | undefined;
			if (show && d.year !== undefined) {
				const yv = String(d.year);
				if (yv !== lastYear) year = yv;
				lastYear = yv;
			}
			return { over, under, cx, start, show, year, on: i === n - 1, anchorY: (overTop + underEnd) / 2, half: bw / 2 };
		});
	})();

	const titleOf = (i: number) => {
		const d = data[i];
		return d.title ?? (d.year !== undefined ? `${d.label} ${d.year}` : d.label);
	};

	const hitLabel = (i: number) => {
		const d = data[i];
		return `${titleOf(i)}: ${fmt(d.over)} ${overLabel.toLowerCase()}, ${fmt(d.under)} ${underLabel.toLowerCase()}.`;
	};

	function tipFor(i: number): ChartTooltipData {
		if (tooltip) return tooltip(i);
		const d = data[i];
		return {
			title: titleOf(i),
			rows: [
				{ label: overLabel, value: d.over > 0 ? `+${fmt(d.over)}` : fmt(0), slot: 1, key: "sw" },
				{ label: underLabel, value: d.under > 0 ? `${MINUS}${fmt(d.under)}` : fmt(0), slot: 6, key: "sw" },
			],
		};
	}

	const tip = active === null ? null : tipFor(active);
	let anchor: ChartAnchor | null = null;
	if (active !== null) {
		const p = pts[active];
		const k = figScale(fig, W);
		anchor = { x: p.cx * k, y: p.anchorY * k, half: p.half * k };
	}

	const legendItems: ChartLegendItem[] = legend
		? [
				{ label: `${overLabel}, above the line`, cls: "s1" },
				{ label: `${underLabel}, below the line`, cls: "s6" },
			]
		: [];

	const svgLabel = ariaLabel ?? title ?? "Diverging bar chart";

	return (
		<ChartFrame
			title={title}
			subtitle={subtitle}
			caption={caption}
			empty={isEmpty}
			emptyTitle={emptyTitle}
			emptyText={emptyText}
			emptyHeight={H - 26}
			legend={legendItems}
			legendFirst
			{...frame}
		>
			<div ref={fig} className="chart__fig" style={{ marginTop: "12px" }} onKeyDown={onKeyDown}>
				<svg className="plot" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={svgLabel}>
					<g aria-hidden="true">
						{layout.ticks.map((t) => (
							<Fragment key={t.v}>
								{t.v !== 0 && (
									<line className="grid" x1={r1(layout.padL)} y1={r1(t.y)} x2={r1(W - layout.padR)} y2={r1(t.y)} />
								)}
								<text className="ytick" x={r1(layout.padL - 8)} y={r1(t.y + 4)}>
									{t.text}
								</text>
							</Fragment>
						))}
					</g>
					{pts.map((p, i) => (
						<Fragment key={i}>
							<g className={cx("pt", active === i ? "on" : null)}>
								{p.over && <path className="bar s1" d={p.over} />}
								{p.under && <path className="bar s6" d={p.under} />}
								<rect
									className="hit"
									x={r1(p.start)}
									y={r1(layout.top)}
									width={r1(layout.band)}
									height={r1(layout.bottom - layout.top)}
									rx="6"
									tabIndex={tabIndexOf(i, pts.length)}
									role="img"
									aria-label={hitLabel(i)}
									onPointerEnter={() => open(i)}
									onPointerLeave={close}
									onFocus={() => focus(i)}
									onBlur={close}
								/>
							</g>
							{p.show && (
								<text
									className={cx("xl", p.on ? "on" : null)}
									x={r1(p.cx)}
									y={r1(layout.bottom + 18)}
									aria-hidden="true"
								>
									{data[i].label}
								</text>
							)}
							{p.year && (
								<text className="xl xl--yr" x={r1(p.cx)} y={r1(layout.bottom + 34)} aria-hidden="true">
									{p.year}
								</text>
							)}
						</Fragment>
					))}
					<line
						className="zero"
						x1={r1(layout.padL)}
						y1={r1(layout.zero)}
						x2={r1(W - layout.padR)}
						y2={r1(layout.zero)}
						aria-hidden="true"
					/>
				</svg>
				<EcoChartTooltip {...(tip ?? {})} open={tip !== null} anchor={anchor} onClose={close} />
			</div>
		</ChartFrame>
	);
}
