import { Fragment } from "react";
import { ChartFrame, type ChartFrameSlots } from "./ChartFrame";
import type { ChartFormat, ChartLegendItem, RadarSeries } from "./types";
import { defaultFormat, pointsAttr, polar, r1, slotClass } from "./utils";

export interface EcoRadarChartProps extends ChartFrameSlots {
	/** Five to seven measure names, clockwise from twelve o'clock. */
	axes: string[];
	/** One or two shapes. */
	series: RadarSeries[];
	/** The shared scale's top (default 100). */
	max?: number;
	/** viewBox size; the web's radius is half of it less 38. */
	size?: number;
	/** Rings on the web. */
	rings?: number;
	/** Legend figure per series. Default: the mean score, rounded. */
	legendValue?: (s: RadarSeries) => string;
	valueFormat?: ChartFormat;
	title?: string;
	subtitle?: string;
	caption?: string;
	ariaLabel?: string;
	legend?: boolean;
	emptyTitle?: string;
	emptyText?: string;
}

const mean = (s: RadarSeries) => Math.round(s.values.reduce((t, v) => t + v, 0) / Math.max(1, s.values.length));

/**
 * RadarChart — a profile across five to seven measures on one shared scale: a web of four rings
 * and a spoke per axis, each series a 2px outline over a 14% wash in its slot. At most two series;
 * every axis must point the same way (higher is better). It answers "what is this profile",
 * never "which measure is largest" — for ranking, use a bar chart. Keep the axis order fixed.
 */
export function EcoRadarChart({
	axes,
	series,
	max = 100,
	size = 260,
	rings = 4,
	legendValue,
	valueFormat,
	title,
	subtitle,
	caption,
	ariaLabel,
	legend = true,
	emptyTitle = "No scores yet",
	emptyText = "The profile appears once every measure has a score.",
	...frame
}: EcoRadarChartProps) {
	const fmt = valueFormat ?? defaultFormat;
	const c = size / 2;
	const R = size / 2 - 38;
	const n = axes.length;
	const angle = (i: number) => (i * 360) / n;
	const isEmpty = n < 3 || !series.length;

	const webs = Array.from({ length: rings }, (_, k) =>
		pointsAttr(axes.map((_, i) => polar(c, c, (R * (k + 1)) / rings, angle(i)))),
	);
	const spokes = axes.map((name, i) => {
		const end = polar(c, c, R, angle(i));
		const lab = polar(c, c, R + 18, angle(i));
		return { name, end, lab };
	});
	const shapes = series.slice(0, 2).map((s, j) => ({
		name: s.name,
		cls: slotClass(s.slot, j),
		points: pointsAttr(axes.map((_, i) => polar(c, c, (Math.max(0, Math.min(max, s.values[i] ?? 0)) / max) * R, angle(i)))),
	}));
	const legendItems: ChartLegendItem[] =
		legend && series.length >= 2
			? series.slice(0, 2).map((s, j) => ({
					label: s.name,
					cls: slotClass(s.slot, j),
					n: legendValue ? legendValue(s) : fmt(mean(s)),
				}))
			: [];
	const base = ariaLabel ?? title ?? "Radar chart";
	const parts = series.slice(0, 2).map((s) => `${s.name}: ${axes.map((a, i) => `${a} ${fmt(s.values[i] ?? 0)}`).join(", ")}`);
	const label = `${base}, out of ${fmt(max)}. ${parts.join(". ")}.`;

	return (
		<ChartFrame
			title={title}
			subtitle={subtitle}
			caption={caption}
			empty={isEmpty}
			emptyIcon="ri-radar-line"
			emptyTitle={emptyTitle}
			emptyText={emptyText}
			emptyHeight={size}
			legend={legendItems}
			{...frame}
		>
			<div className="chart__fig">
				<svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
					{webs.map((w, k) => (
						<polygon key={k} className="radar__web" points={w} />
					))}
					{spokes.map((s) => (
						<Fragment key={s.name}>
							<line className="radar__spoke" x1={r1(c)} y1={r1(c)} x2={r1(s.end.x)} y2={r1(s.end.y)} />
							<text className="radar__t" x={r1(s.lab.x)} y={r1(s.lab.y + 4)}>
								{s.name}
							</text>
						</Fragment>
					))}
					{shapes.map((s) => (
						<g key={s.name} className={s.cls}>
							<title>{s.name}</title>
							<polygon className="radar__area" points={s.points} />
							<polygon className="radar__line" points={s.points} />
						</g>
					))}
				</svg>
			</div>
		</ChartFrame>
	);
}
