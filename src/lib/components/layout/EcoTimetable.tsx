import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { EcoIcon } from "../general/EcoIcon";
import type { TimetableDay, TimetableEvent, TimetableNow, TimetableRow, TimetableSlot } from "./types";

export interface EcoTimetableProps extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "onSelect"> {
	days: TimetableDay[];
	/** The periods and breaks, top to bottom; each is one 56px row. */
	rows: TimetableRow[];
	events?: TimetableEvent[];
	slots?: TimetableSlot[];
	/** Draw the now-line. */
	now?: TimetableNow | null;
	/** Subject names for the legend under the grid, in `subj1`…`subj6` order. */
	subjects?: string[];
	/** Wrap the grid in a flush card (`card` › `card__body`), the legend sitting under the card. */
	card?: boolean;
	/** A lesson was pressed. */
	onSelect?: (event: TimetableEvent) => void;
	/** An empty slot was pressed. */
	onSlot?: (slot: TimetableSlot) => void;
}

const ROW = 56;

function minutes(t: string): number {
	const [h, m] = t.split(":").map((n) => Number.parseInt(n, 10));
	return (h || 0) * 60 + (m || 0);
}

/**
 * Timetable — a week as a fixed time gutter plus one absolutely-positioned column per day.
 * Rows are 56px per period and an event is placed by its start and end time, so a double
 * period is one element and a lesson that starts mid-period lands where it starts.
 *
 * Colour is the subject, not the state (`subj1`…`subj6`). A clash is not a colour: it is a
 * glyph in the corner — warning for a soft clash, danger (`crit`) for one that cannot ship.
 * `slots` are empty periods as dashed targets; break rows become a band across every day;
 * the now-line is a 1px danger rule that never eats a click. Set `card` to wrap the grid in the
 * artifact's flush card, with the legend under the card (or put it in a flush `EcoCard` yourself).
 * `className`, `style` and other attributes land on `.ttwrap`.
 */
export function EcoTimetable({ days, rows, events = [], slots = [], now = null, subjects = [], card = false, onSelect, onSlot, className, ...rest }: EcoTimetableProps) {
	const spans = rows.map((r) => ({ start: minutes(r.start), end: minutes(r.end) }));

	/** Pixel offset of a time inside the grid; `end` resolves a boundary to the row it closes. */
	const y = (t: string, end = false): number => {
		const v = minutes(t);
		if (!spans.length) return 0;
		if (v <= spans[0].start) return 0;
		for (let i = 0; i < spans.length; i++) {
			const { start, end: stop } = spans[i];
			const inside = end ? v > start && v <= stop : v >= start && v < stop;
			if (inside) return i * ROW + ((v - start) / Math.max(stop - start, 1)) * ROW;
			// A gap between rows: snap to the next row's top.
			const nxt = spans[i + 1];
			if (nxt && v >= stop && v < nxt.start) return (i + 1) * ROW;
		}
		return spans.length * ROW;
	};

	/** Events and slots sit 2px inside their rows (top + 2, height − 4). */
	const box = (start: string, end: string) => {
		const top = y(start);
		const bottom = y(end, true);
		return { top: `${Math.round(top + 2)}px`, height: `${Math.max(Math.round(bottom - top - 4), 16)}px` };
	};

	const breaks = rows.flatMap((r, i) => (r.break ? [{ key: i, top: `${i * ROW + 2}px`, label: typeof r.break === "string" ? r.break : "Break" }] : []));
	const gridCols = { gridTemplateColumns: `repeat(${days.length},minmax(0,1fr))` };
	const nowTop = now ? `${Math.round(y(now.time))}px` : "";

	const grid = (
		<div className={cx("ttwrap", className)} {...rest}>
			<div className="tt">
				<div className="tt__corner"></div>
				<div className="tt__days" style={gridCols}>
					{days.map((d, i) => (
						<div key={i} className={cx("tt__day", { "is-today": d.today })}>
							{d.date != null && <span className="tt__dnum">{d.date}</span>}
							<span className="tt__dlab">{d.label}</span>
						</div>
					))}
				</div>
				<div className="tt__times">
					{rows.map((r, i) => (
						<div key={i} className="tt__time">
							{r.label ?? r.start}
						</div>
					))}
				</div>
				<div className="tt__cols" style={gridCols}>
					{days.map((day, d) => (
						<div key={d} className={cx("tt__col", { "is-today": day.today })}>
							{now && now.day === d && (
								<div className="tt__now" style={{ top: nowTop }}>
									<span className="tt__nowdot"></span>
									<span className="tt__nowlab">{now.time}</span>
								</div>
							)}
							{rows.map((_, i) => (
								<div key={`hr${i}`} className="tt__hr"></div>
							))}
							{breaks.map((b) => (
								<div key={`b${b.key}`} className="ttbreak" style={{ top: b.top }}>
									{b.label}
								</div>
							))}
							{events
								.filter((e) => e.day === d)
								.map((e, i) => (
									<button
										key={e.id ?? `e${i}`}
										className={cx("evt", e.subject ? `subj${e.subject}` : "", { "is-warn": e.warn || e.crit, "evt--crit": e.crit, "is-now": e.now })}
										type="button"
										style={box(e.start, e.end)}
										onClick={() => onSelect?.(e)}
									>
										<span className="evt__t">{e.title}</span>
										{e.hint && <span className="evt__h">{e.hint}</span>}
										{(e.warn || e.crit) && (
											<span className="evt__w">
												<EcoIcon name="alert-line" />
												<span className="sr">{e.crit ? "Clash" : "Possible clash"}</span>
											</span>
										)}
									</button>
								))}
							{slots
								.filter((s) => s.day === d)
								.map((s, i) => (
									<button key={`s${i}`} className="slot" type="button" style={box(s.start, s.end)} onClick={() => onSlot?.(s)}>
										{s.label ?? "+ Free"}
									</button>
								))}
						</div>
					))}
				</div>
			</div>
		</div>
	);

	const shell: ReactNode = card ? (
		<div className="card">
			<div className="card__body" style={{ padding: 0 }}>
				{grid}
			</div>
		</div>
	) : (
		grid
	);

	return (
		<>
			{shell}
			{subjects.length > 0 && (
				<div className="legend legend--row">
					{subjects.map((s, i) => (
						<div key={s} className="legend__row">
							<span className="legend__sw" style={{ color: `var(--sc-${i + 1})` }}></span>
							<span className="legend__label">{s}</span>
						</div>
					))}
				</div>
			)}
		</>
	);
}
