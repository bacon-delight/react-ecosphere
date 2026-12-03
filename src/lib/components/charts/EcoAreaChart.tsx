import { Fragment, useRef } from "react";
import { cx } from "../../internal/cx";
import { useEcoId } from "../../hooks/useEcoId";
import { ChartFrame, type ChartFrameSlots } from "./ChartFrame";
import type { ChartFormat, ChartSlot } from "./types";
import { useChartHover, useChartWidth } from "./useChart";
import { defaultFormat, r1, slotClass, smoothPath } from "./utils";

export interface EcoAreaChartProps extends ChartFrameSlots {
	/** Period labels ("Mar"…"Oct"). */
	labels: string[];
	data: number[];
	/** Series slot; `1` is the accent. */
	seriesSlot?: ChartSlot;
	/** Highlighted label (index or text), in accent. Defaults to the latest. */
	current?: number | string;
	/** Text after each value in the tipbox: "requests". */
	unit?: string;
	valueFormat?: ChartFormat;
	/** Long period names for the hit labels ("March 2026"). */
	titles?: string[];
	/** Small multiple: no month labels, a bare title. */
	small?: boolean;
	/** Shared scale ceiling for small multiples. Default: this series' maximum. */
	max?: number;
	height?: number;
	width?: number;
	title?: string;
	subtitle?: string;
	caption?: string;
	ariaLabel?: string;
	emptyTitle?: string;
	emptyText?: string;
	/** The point under the pointer or focus, or `null` when none. */
	onActiveChange?: (index: number | null) => void;
}

/**
 * AreaChart — one series over time, drawn the way the system's cards draw it: a smoothed curve,
 * a gradient fading from 22% to nothing at the baseline, a dot on every point and a `tipbox`
 * per point on hover or focus. For a volume (requests received, storage used), never a rate.
 * No y-axis: lead with the figure in the head. `small` drops the month labels for small multiples;
 * pass a shared `max` so the multiples share a scale.
 */
export function EcoAreaChart({
	labels,
	data,
	seriesSlot = 1,
	current,
	unit,
	valueFormat,
	titles,
	small = false,
	max,
	height,
	width,
	title,
	subtitle,
	caption,
	ariaLabel,
	emptyTitle = "No data yet",
	emptyText = "The curve appears after the first period closes.",
	onActiveChange,
	...frame
}: EcoAreaChartProps) {
	const fig = useRef<HTMLDivElement>(null);
	const W = useChartWidth(fig, small ? 300 : 900, width);
	const { active, open, close, focus, tabIndexOf, onKeyDown } = useChartHover(onActiveChange);
	const gradId = useEcoId("area-grad");

	const fmt = valueFormat ?? defaultFormat;
	const n = Math.min(labels.length || data.length, data.length);
	const isEmpty = n === 0;
	const H = height ?? (small ? 150 : 250);

	const layout = (() => {
		const padX = 26;
		const top = 18;
		const base = small ? H - 18 : H - 46;
		const ceil = (max ?? Math.max(0, ...data.slice(0, n))) * 1.12 || 1;
		const step = n > 1 ? (W - padX * 2) / (n - 1) : 0;
		const x = (i: number) => (n > 1 ? padX + i * step : W / 2);
		const y = (v: number) => base - (Math.max(0, v) / ceil) * (base - top);
		return { padX, top, base, step: step || W - padX * 2, x, y };
	})();

	let currentIdx: number;
	if (typeof current === "number") currentIdx = current;
	else if (typeof current === "string") currentIdx = labels.indexOf(current);
	else currentIdx = n - 1;

	const points = Array.from({ length: n }, (_, i) => ({ x: layout.x(i), y: layout.y(data[i]) }));
	const line = smoothPath(points);
	let area = "";
	if (points.length) {
		const last = points[points.length - 1];
		const first = points[0];
		area = `${line} L${r1(last.x)} ${r1(layout.base)} L${r1(first.x)} ${r1(layout.base)} Z`;
	}

	const tips = points.map((p, i) => {
		const text = `${fmt(data[i])}${unit ? ` ${unit}` : ""}`;
		const w = Math.max(74, Math.round(text.length * 5.8 + 4));
		const bx = Math.max(layout.padX, Math.min(p.x - w / 2, W - layout.padX - w));
		const by = Math.max(2, p.y - 34);
		const t = titles?.[i] ?? labels[i] ?? "";
		return {
			text,
			w,
			bx,
			by,
			hit: { x: p.x - layout.step / 2, w: layout.step },
			label: `${t}: ${text}.`,
		};
	});

	const svgLabel = ariaLabel ?? title ?? "Area chart";

	return (
		<ChartFrame
			title={title}
			subtitle={subtitle}
			bare={small}
			caption={caption}
			empty={isEmpty}
			emptyIcon="ri-line-chart-line"
			emptyTitle={emptyTitle}
			emptyText={emptyText}
			emptyHeight={H}
			{...frame}
		>
			<div ref={fig} className="chart__fig" onKeyDown={onKeyDown}>
				<svg
					className={cx("plot", "plot--slot", slotClass(seriesSlot))}
					viewBox={`0 0 ${W} ${H}`}
					role="group"
					aria-label={svgLabel}
				>
					<defs>
						<linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
							<stop offset="0%" stopColor="currentColor" stopOpacity=".22" />
							<stop offset="100%" stopColor="currentColor" stopOpacity="0" />
						</linearGradient>
					</defs>
					<line
						className="ax"
						x1={r1(layout.padX)}
						y1={r1(layout.base)}
						x2={r1(W - layout.padX)}
						y2={r1(layout.base)}
						aria-hidden="true"
					/>
					<path className="area" style={{ fill: `url(#${gradId})` }} d={area} aria-hidden="true" />
					<path className="line" d={line} aria-hidden="true" />
					{points.map((p, i) => (
						<Fragment key={i}>
							<circle className="dot" cx={r1(p.x)} cy={r1(p.y)} r="3.8" aria-hidden="true" />
							{!small && (
								<text
									className={cx("xl", i === currentIdx ? "on" : null)}
									x={r1(p.x)}
									y={r1(layout.base + 32)}
									aria-hidden="true"
								>
									{labels[i]}
								</text>
							)}
							<g className={cx("pt", active === i ? "on" : null)}>
								<rect
									className="hit"
									x={r1(tips[i].hit.x)}
									y={r1(layout.top)}
									width={r1(tips[i].hit.w)}
									height={r1(layout.base - layout.top)}
									tabIndex={tabIndexOf(i, points.length)}
									role="img"
									aria-label={tips[i].label}
									onPointerEnter={() => open(i)}
									onPointerLeave={close}
									onFocus={() => focus(i)}
									onBlur={close}
								/>
								<rect
									className="tipbox"
									x={r1(tips[i].bx)}
									y={r1(tips[i].by)}
									width={tips[i].w}
									height="22"
									rx="6"
									aria-hidden="true"
									style={active === i ? { opacity: 1 } : undefined}
								/>
								<text
									className="tiptxt"
									x={r1(tips[i].bx + tips[i].w / 2)}
									y={r1(tips[i].by + 15)}
									aria-hidden="true"
									style={active === i ? { opacity: 1 } : undefined}
								>
									{tips[i].text}
								</text>
							</g>
						</Fragment>
					))}
				</svg>
			</div>
		</ChartFrame>
	);
}
