import { ChartFrame, type ChartFrameSlots } from "./ChartFrame";
import type { ChartFormat, ChartLegendItem, ChartSlice } from "./types";
import { defaultFormat, piePath, prepareSlices } from "./utils";

export interface EcoPieChartProps extends ChartFrameSlots {
	data: ChartSlice[];
	/** viewBox size; the radius is half of it less 6. */
	size?: number;
	/** Largest first (default). Turn off when the categories carry an order. */
	sort?: boolean;
	/** What the legend prints beside each label. */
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
 * PieChart — part-to-whole at a glance: up to six slices, each a categorical slot, separated by a
 * 2px gap in the surface. Slices run clockwise from twelve o'clock, largest first. Past six, the
 * tail is grouped into "Other". Always ships the legend with numbers beside it: a pie without
 * numbers asks the reader to estimate angles. For "which is bigger", use a bar chart.
 */
export function EcoPieChart({
	data,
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
	emptyText = "Slices appear once there is something to split.",
	...frame
}: EcoPieChartProps) {
	const fmt = valueFormat ?? defaultFormat;
	const slices = prepareSlices(data, sort);
	const c = size / 2;
	const r = size / 2 - 6;

	const paths = slices.map((s) => ({
		...s,
		d: piePath(c, c, r, s.start, s.end),
		t: `${s.label}: ${fmt(s.value)} (${pct(s.pct)})`,
	}));
	const legendItems: ChartLegendItem[] = legend
		? slices.map((s) => ({ label: s.label, cls: s.cls, n: legendValue === "value" ? fmt(s.value) : pct(s.pct) }))
		: [];
	const label = `${ariaLabel ?? title ?? "Pie chart"}: ${paths.map((p) => p.t).join(", ")}.`;

	return (
		<ChartFrame
			title={title}
			subtitle={subtitle}
			caption={caption}
			empty={!slices.length}
			emptyIcon="ri-pie-chart-line"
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
				</svg>
			</div>
		</ChartFrame>
	);
}
