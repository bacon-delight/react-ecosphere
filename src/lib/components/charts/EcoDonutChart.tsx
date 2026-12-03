import { ChartFrame, type ChartFrameSlots } from "./ChartFrame";
import type { ChartFormat, ChartLegendItem, ChartSlice } from "./types";
import { defaultFormat, donutPath, prepareSlices } from "./utils";

export interface EcoDonutChartProps extends ChartFrameSlots {
	data: ChartSlice[];
	/** The figure in the hole. Default: the sum of the slices. */
	total?: string | number;
	/** The small caps line under it: "Requests", "of 500". */
	centerLabel?: string;
	size?: number;
	sort?: boolean;
	legendValue?: "percent" | "value";
	valueFormat?: ChartFormat;
	title?: string;
	subtitle?: string;
	caption?: string;
	ariaLabel?: string;
	legend?: boolean;
	emptyTitle?: string;
	emptyText?: string;
}

const pct = (p: number) => `${Math.round(p)}%`;

/**
 * DonutChart — a pie with its middle given back: the same part-to-whole reading plus the total
 * the slices add up to (or the one ratio the ring is about) in `donut__n`, with its label in
 * `donut__l`. Six slices at most, never for comparing close values, always a legend with numbers.
 * For a single ratio against a limit, pass two slices and give the remainder `slot: "rest"`.
 */
export function EcoDonutChart({
	data,
	total,
	centerLabel,
	size = 220,
	sort = true,
	legendValue = "percent",
	valueFormat,
	title,
	subtitle,
	caption,
	ariaLabel,
	legend = true,
	emptyTitle = "No data yet",
	emptyText = "The ring appears once there is something to split.",
	...frame
}: EcoDonutChartProps) {
	const fmt = valueFormat ?? defaultFormat;
	const slices = prepareSlices(data, sort);
	const c = size / 2;
	const ro = size / 2 - 6;
	const ri = ro - Math.round(ro * 0.345);
	const sum = slices.reduce((t, s) => t + s.value, 0);
	const centre = total === undefined ? fmt(sum) : typeof total === "number" ? fmt(total) : total;

	const paths = slices.map((s) => ({
		...s,
		d: donutPath(c, c, ro, ri, s.start, s.end),
		t: `${s.label}: ${fmt(s.value)} (${pct(s.pct)})`,
	}));
	const legendItems: ChartLegendItem[] = legend
		? slices.map((s) => ({ label: s.label, cls: s.cls, n: legendValue === "value" ? fmt(s.value) : pct(s.pct) }))
		: [];
	const label = `${ariaLabel ?? title ?? "Donut chart"}: ${centre}${centerLabel ? ` ${centerLabel.toLowerCase()}` : ""}. ${paths
		.map((p) => p.t)
		.join(", ")}.`;

	return (
		<ChartFrame
			title={title}
			subtitle={subtitle}
			caption={caption}
			empty={!slices.length}
			emptyIcon="ri-donut-chart-line"
			emptyTitle={emptyTitle}
			emptyText={emptyText}
			emptyHeight={size}
			legend={legendItems}
			{...frame}
		>
			<div className="chart__fig">
				<svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
					{paths.map((p) => (
						<g key={p.label} className={p.cls}>
							<title>{p.t}</title>
							<path className="pie__s" d={p.d} />
						</g>
					))}
					<text className="donut__n" x={c.toFixed(1)} y={(c + 2).toFixed(1)} aria-hidden="true">
						{centre}
					</text>
					{centerLabel && (
						<text className="donut__l" x={c.toFixed(1)} y={(c + 20).toFixed(1)} aria-hidden="true">
							{centerLabel}
						</text>
					)}
				</svg>
			</div>
		</ChartFrame>
	);
}
