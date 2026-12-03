import { Fragment, useRef } from "react";
import { ChartFrame, type ChartFrameSlots } from "./ChartFrame";
import { EcoChartTooltip } from "./EcoChartTooltip";
import type { ChartAnchor, ChartFormat, ChartTooltipData, StepPoint } from "./types";
import { figScale, useChartHover, useChartWidth } from "./useChart";
import { changeText, defaultFormat, r1, stepPath, thinByDistance } from "./utils";

export interface EcoStepLineChartProps extends ChartFrameSlots {
	points: StepPoint[];
	/** Unit after the value: "per unit". */
	unit?: string;
	/** Axis unit at the top left: "USD per unit". */
	axisLabel?: string;
	/** Axis title at the bottom left. Default: "Effective date" or "Version". */
	xTitle?: string;
	valueFormat?: ChartFormat;
	height?: number;
	width?: number;
	title?: string;
	subtitle?: string;
	caption?: string;
	ariaLabel?: string;
	emptyTitle?: string;
	emptyText?: string;
	tooltip?: (index: number) => ChartTooltipData;
	/** The change under the pointer or focus, or `null` when none. */
	onActiveChange?: (index: number | null) => void;
}

const toDate = (d: Date | string | undefined) => (d === undefined ? null : d instanceof Date ? d : new Date(d));
const dayFmt = (d: Date) =>
	d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const shortFmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

/**
 * StepLineChart — a value that holds until it changes (a price, a rate, a tier), drawn step-after:
 * flat while it applies, a vertical where it changed, a hollow marker with its value at each change.
 * Placed by effective date when every point has a `date` (x proportional to time), otherwise evenly
 * by version. The y axis does not start at zero; it is padded by 40% of the range, never less than
 * 8% of the highest value. Labels thin to the width; every value stays in the tooltip.
 */
export function EcoStepLineChart({
	points,
	unit,
	axisLabel,
	xTitle,
	valueFormat,
	height,
	width,
	title,
	subtitle,
	caption,
	ariaLabel,
	emptyTitle = "No changes yet",
	emptyText = "The line starts once the first price takes effect.",
	tooltip,
	onActiveChange,
	...frame
}: EcoStepLineChartProps) {
	const fig = useRef<HTMLDivElement>(null);
	const W = useChartWidth(fig, 900, width);
	const { active, open, close, focus, tabIndexOf, onKeyDown } = useChartHover(onActiveChange);

	const fmt = valueFormat ?? defaultFormat;
	const H = height ?? 228;
	const n = points.length;
	const isEmpty = n === 0;

	const byDate = n > 0 && points.every((p) => p.date !== undefined && !isNaN(toDate(p.date)!.getTime()));

	const labelOf = (i: number) => {
		const p = points[i];
		if (p.label) return p.label;
		return byDate ? shortFmt(toDate(p.date)!) : `v${i + 1}`;
	};
	const titleOf = (i: number) => {
		const p = points[i];
		if (p.title) return p.title;
		return byDate ? `From ${dayFmt(toDate(p.date)!)}` : `Version ${i + 1}`;
	};

	const layout = (() => {
		const padL = 64;
		const padR = 16;
		const inset = 28;
		const top = 22;
		const bottom = H - 34;
		const vals = points.map((p) => p.value);
		const lo = Math.min(...vals);
		const hi = Math.max(...vals);
		const pad = Math.max((hi - lo) * 0.4, Math.abs(hi) * 0.08) || 1;
		const dLo = lo - pad;
		const dHi = hi + pad;
		const yTop = top + 18;
		const yBot = bottom - 18;
		const y = (v: number) => yBot - ((v - dLo) / (dHi - dLo)) * (yBot - yTop);
		const xa = padL + inset;
		const xb = W - padR - inset;
		let xs: number[];
		if (n === 1) xs = [(xa + xb) / 2];
		else if (byDate) {
			const ts = points.map((p) => toDate(p.date)!.getTime());
			const t0 = Math.min(...ts);
			const t1 = Math.max(...ts);
			xs = ts.map((t) => (t1 > t0 ? xa + ((t - t0) / (t1 - t0)) * (xb - xa) : (xa + xb) / 2));
		} else xs = points.map((_, i) => xa + (i / (n - 1)) * (xb - xa));
		const tickVals = byDate ? [lo, (lo + hi) / 2, hi] : [lo, hi];
		const ticks = [...new Set(tickVals)].map((v) => ({ v, y: y(v), text: fmt(v) }));
		return { padL, padR, top, bottom, xs, y, ticks };
	})();

	const narrow = W < 480;
	const keepVals = thinByDistance(layout.xs, narrow ? 46 : 52);
	const keepX = thinByDistance(layout.xs, byDate ? 64 : 28);

	const pts = points.map((p, i) => {
		const L = layout;
		const x = L.xs[i];
		const y = L.y(p.value);
		const prev = i > 0 ? points[i - 1].value : null;
		const fall = prev !== null && p.value < prev;
		const left = i === 0 ? L.padL : (L.xs[i - 1] + x) / 2;
		const right = i === n - 1 ? W - L.padR : (x + L.xs[i + 1]) / 2;
		return { x, y, vy: fall ? y + 20 : y - 12, left, right, text: fmt(p.value) };
	});

	const line = n > 1 ? stepPath(pts) : "";

	function hitLabel(i: number) {
		const p = points[i];
		const u = unit ? ` ${unit}` : "";
		const prev = i > 0 ? points[i - 1].value : null;
		let s = `${titleOf(i)}: ${fmt(p.value)}${u}`;
		if (prev === null) s += ", the first price";
		else {
			const d = p.value - prev;
			s +=
				d === 0
					? `, unchanged from ${fmt(prev)}`
					: `, ${d > 0 ? "up" : "down"} ${fmt(Math.abs(d))} from ${fmt(prev)}`;
		}
		s += ".";
		if (i === n - 1 && n > 0) s += " Current price.";
		return s;
	}

	function tipFor(i: number): ChartTooltipData {
		if (tooltip) return tooltip(i);
		const p = points[i];
		const prev = i > 0 ? points[i - 1].value : null;
		const next = i < n - 1 ? i + 1 : -1;
		let note = "Current price";
		if (next >= 0) {
			const t = titleOf(next);
			note = `Held until ${byDate ? t.replace(/^From /, "") : t.charAt(0).toLowerCase() + t.slice(1)}`;
		}
		return {
			title: titleOf(i),
			total: fmt(p.value),
			unit,
			rows: [{ label: "Change", value: prev === null ? "First price" : changeText(p.value, prev, fmt, 1) }],
			note,
		};
	}

	const tip = active === null ? null : tipFor(active);
	let anchor: ChartAnchor | null = null;
	if (active !== null) {
		const k = figScale(fig, W);
		anchor = { x: pts[active].x * k, y: pts[active].y * k, half: 8 };
	}

	const svgLabel = ariaLabel ?? title ?? "Step line chart";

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
			{...frame}
		>
			{!isEmpty && (
				<div ref={fig} className="chart__fig" onKeyDown={onKeyDown}>
					<svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={svgLabel}>
						<g aria-hidden="true">
							{axisLabel && (
								<text className="ax__lbl" x="0" y="14">
									{axisLabel}
								</text>
							)}
							{layout.ticks.map((t) => (
								<Fragment key={t.v}>
									<line className="ax" x1={r1(layout.padL)} y1={r1(t.y)} x2={r1(W - layout.padR)} y2={r1(t.y)} />
									<text className="ax__t ax__t--y" x={r1(layout.padL - 8)} y={r1(t.y + 4)}>
										{t.text}
									</text>
								</Fragment>
							))}
							{pts.map(
								(p, i) =>
									keepX.has(i) && (
										<text key={i} className="ax__t ax__t--x" x={r1(p.x)} y={r1(layout.bottom + 6)}>
											{labelOf(i)}
										</text>
									),
							)}
							<text className="ax__lbl" x="0" y={r1(H - 4)}>
								{xTitle ?? (byDate ? "Effective date" : "Version")}
							</text>
						</g>
						<g className="s1">
							{line && <path className="mk-line" d={line} />}
							{pts.map((p, i) => (
								<g key={i} className={active === i ? "on" : undefined}>
									<circle className="mk-dot mk-dot--hollow" cx={r1(p.x)} cy={r1(p.y)} r="4" />
									{keepVals.has(i) && (
										<text className="mk-val" x={r1(p.x)} y={r1(p.vy)} aria-hidden="true">
											{p.text}
										</text>
									)}
									<rect
										className="mk-hit"
										x={r1(p.left)}
										y={r1(layout.top)}
										width={r1(p.right - p.left)}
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
							))}
						</g>
					</svg>
					<EcoChartTooltip {...(tip ?? {})} open={tip !== null} anchor={anchor} onClose={close} />
				</div>
			)}
		</ChartFrame>
	);
}
