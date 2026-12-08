import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useNextTick } from "../../internal/forms-hooks";
import { usePopover } from "../../internal/forms-popover";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoField } from "./EcoField";

export interface EcoDatePickerProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "children" | "id" | "placeholder"> {
	/** Field label. Text or a node (`#label`). */
	label?: ReactNode;
	required?: boolean;
	hint?: string;
	error?: string;
	invalid?: boolean;
	first?: boolean;
	disabled?: boolean;
	/** Id of the input; generated when omitted. */
	id?: string;
	placeholder?: string;
	/** Earliest pickable date, ISO. */
	min?: string;
	/** Latest pickable date, ISO. */
	max?: string;
	/** Locale for the month name and day labels. */
	locale?: string;
	/** Override today (ISO), e.g. for a fixed demo. */
	today?: string;
	todayLabel?: string;
	applyLabel?: string;
	/** The date as ISO `YYYY-MM-DD`, or `""` (controlled; v-model). */
	value?: string;
	/** Initial date when uncontrolled. */
	defaultValue?: string;
	/** The date changed (ISO, or `""` when cleared). */
	onChange?: (value: string) => void;
	/** Whether the calendar is open (controlled; v-model:open). */
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
}

// ── date helpers (local calendar dates, no time zone drift) ──
const pad = (n: number) => String(n).padStart(2, "0");
const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function fromISO(s?: string | null): Date | null {
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? "");
	if (!m) return null;
	const d = new Date(+m[1], +m[2] - 1, +m[3]);
	return d.getMonth() === +m[2] - 1 ? d : null;
}
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const display = (iso: string) => {
	const d = fromISO(iso);
	return d ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` : "";
};
function parseTyped(s: string): string | null {
	const m = /^\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\s*$/.exec(s);
	if (!m) return null;
	const d = new Date(+m[3], +m[2] - 1, +m[1]);
	return d.getMonth() === +m[2] - 1 && d.getDate() === +m[1] ? toISO(d) : null;
}

/**
 * DatePicker — a date field with a calendar glyph, and the `cal` month grid that opens from it in
 * the popover layer. The typed field stays editable: typing is faster for a known date, the grid
 * for "a Tuesday near the end of the month". Write the format as the hint (`DD/MM/YYYY`).
 * `is-today` rings today, `is-sel` fills the chosen day; days outside `min`/`max` are disabled.
 * `value` is an ISO date string, `YYYY-MM-DD`. The ref goes to the `<input>`.
 */
export const EcoDatePicker = forwardRef<HTMLInputElement, EcoDatePickerProps>(function EcoDatePicker(
	{
		label,
		required,
		hint,
		error,
		invalid,
		first,
		disabled,
		id,
		placeholder,
		min,
		max,
		locale = "en-GB",
		today,
		todayLabel = "Today",
		applyLabel = "Apply",
		value,
		defaultValue = "",
		onChange,
		open: openProp,
		defaultOpen = false,
		onOpenChange,
		...rest
	},
	ref,
) {
	const [model, setModel] = useControllableState(value, defaultValue, onChange);
	const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);

	const autoId = useEcoId("dp");
	const inputId = id ?? autoId;
	const describedId = `${autoId}-d`;
	const dialogId = `${autoId}-cal`;

	const root = useRef<HTMLDivElement>(null);
	const input = useRef<HTMLInputElement>(null);
	const grid = useRef<HTMLDivElement>(null);
	useImperativeHandle(ref, () => input.current as HTMLInputElement);
	const { close } = usePopover(open, setOpen, root, input);
	const nextTick = useNextTick();

	const outOfRange = (iso: string) => (!!min && iso < min) || (!!max && iso > max);
	const todayISO = today ?? toISO(new Date());

	// ── state ──
	const [text, setText] = useState(() => display(model));
	const [typedBad, setTypedBad] = useState(false);
	/* watch(model): the field shows the new date, and is no longer wrongly typed. */
	const [seenModel, setSeenModel] = useState(model);
	if (seenModel !== model) {
		setSeenModel(model);
		setText(display(model));
		setTypedBad(false);
	}

	const [pending, setPending] = useState("");
	const [focused, setFocused] = useState("");
	const [view, setView] = useState<{ y: number; m: number }>({ y: 2000, m: 0 });

	const monthLabel = useMemo(() => new Date(view.y, view.m, 1).toLocaleDateString(locale, { month: "long", year: "numeric" }), [view, locale]);
	const weekdays = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(locale, { weekday: "narrow" })), [locale]);
	const days = useMemo(() => {
		const first = new Date(view.y, view.m, 1);
		const start = addDays(first, -((first.getDay() + 6) % 7));
		return Array.from({ length: 42 }, (_, i) => {
			const d = addDays(start, i);
			const iso = toISO(d);
			return {
				iso,
				n: d.getDate(),
				out: d.getMonth() !== view.m,
				label: d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }),
				disabled: (!!min && iso < min) || (!!max && iso > max),
			};
		});
	}, [view, locale, min, max]);

	function setViewTo(iso: string) {
		const d = fromISO(iso);
		if (d) setView({ y: d.getFullYear(), m: d.getMonth() });
	}

	function focusDay() {
		nextTick(() => grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus());
	}

	/** Set the panel up on the chosen date (or today), inside `min`/`max`. */
	function prepare() {
		const p = model && fromISO(model) ? model : "";
		let start = p || todayISO;
		if (min && start < min) start = min;
		if (max && start > max) start = max;
		setPending(p);
		setFocused(start);
		setViewTo(start);
	}

	function show() {
		if (disabled || open) return;
		prepare();
		setOpen(true);
		focusDay();
	}

	/*
	 * Opened from outside (a controlled `open`) rather than through `show`: set the panel up the same
	 * way, so it never shows its placeholder month or moves from an empty focused date (Vue: an
	 * immediate watch on `open`). Closing clears the focused date.
	 */
	const [seenOpen, setSeenOpen] = useState<boolean | null>(null);
	const [focusReq, setFocusReq] = useState(0);
	if (seenOpen !== open) {
		setSeenOpen(open);
		if (!open) {
			if (focused) setFocused("");
		} else if (!focused) {
			prepare();
			setFocusReq((n) => n + 1);
		}
	}
	useEffect(() => {
		if (focusReq) grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus();
	}, [focusReq]);

	function pick(iso: string) {
		if (outOfRange(iso)) return;
		setPending(iso);
		setFocused(iso);
		if (fromISO(iso)?.getMonth() !== view.m) setViewTo(iso);
	}

	function shiftMonth(n: number) {
		const d = new Date(view.y, view.m + n, 1);
		setView({ y: d.getFullYear(), m: d.getMonth() });
		const f = fromISO(focused);
		if (!f) return;
		const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
		setFocused(toISO(new Date(d.getFullYear(), d.getMonth(), Math.min(f.getDate(), last))));
	}

	function goToday() {
		pick(todayISO);
		setViewTo(todayISO);
		focusDay();
	}

	function apply() {
		if (pending) setModel(pending);
		close();
	}

	function moveTo(iso: string) {
		if (min && iso < min) iso = min;
		if (max && iso > max) iso = max;
		setFocused(iso);
		const d = fromISO(iso);
		if (d && (d.getMonth() !== view.m || d.getFullYear() !== view.y)) setViewTo(iso);
		focusDay();
	}

	function onGridKey(e: KeyboardEvent<HTMLDivElement>) {
		const f = fromISO(focused);
		if (!f) return;
		const wd = (f.getDay() + 6) % 7;
		const map: Record<string, () => Date> = {
			ArrowLeft: () => addDays(f, -1),
			ArrowRight: () => addDays(f, 1),
			ArrowUp: () => addDays(f, -7),
			ArrowDown: () => addDays(f, 7),
			Home: () => addDays(f, -wd),
			End: () => addDays(f, 6 - wd),
			PageUp: () => new Date(f.getFullYear() - (e.shiftKey ? 1 : 0), f.getMonth() - (e.shiftKey ? 0 : 1), f.getDate()),
			PageDown: () => new Date(f.getFullYear() + (e.shiftKey ? 1 : 0), f.getMonth() + (e.shiftKey ? 0 : 1), f.getDate()),
		};
		if (map[e.key]) {
			e.preventDefault();
			moveTo(toISO(map[e.key]()));
		}
	}

	function onPanelKey(e: KeyboardEvent<HTMLDivElement>) {
		if (e.key === "Escape") {
			e.preventDefault();
			close();
		}
	}

	function commitTyped() {
		/* Read the field itself: the native `change` event can arrive before React's onChange. */
		const t = (input.current?.value ?? text).trim();
		if (!t) {
			setTypedBad(false);
			if (model) setModel("");
			return;
		}
		const iso = parseTyped(t);
		const bad = !iso || outOfRange(iso);
		setTypedBad(bad);
		if (iso && !bad && iso !== model) setModel(iso);
	}

	/* The native `change` event (commit on blur), which React's onChange does not expose. */
	const commit = useRef(commitTyped);
	commit.current = commitTyped;
	useEffect(() => {
		const el = input.current;
		if (!el) return;
		const onCommit = () => commit.current();
		el.addEventListener("change", onCommit);
		return () => el.removeEventListener("change", onCommit);
	}, []);

	function onInputKey(e: KeyboardEvent<HTMLInputElement>) {
		if (e.key === "ArrowDown" && !open) {
			e.preventDefault();
			show();
		} else if (e.key === "Escape" && open) {
			e.preventDefault();
			close();
		} else if (e.key === "Enter") {
			commitTyped();
		}
	}

	const isInvalid = invalid || !!error || typedBad;

	return (
		<EcoField {...rest} label={label} required={required} hint={hint} error={error} first={first} htmlFor={inputId} describedId={describedId}>
			<div
				ref={root}
				style={{ position: "relative" }}
				onBlur={(e) => {
					const to = e.relatedTarget as Node | null;
					if (open && to && root.current && !root.current.contains(to)) close(false);
				}}
			>
				<span className="ifield">
					<i className="ifield__ico ri-calendar-line" aria-hidden="true"></i>
					<input
						id={inputId}
						ref={input}
						value={text}
						onChange={(e) => setText(e.target.value)}
						className="input"
						type="text"
						inputMode="numeric"
						autoComplete="off"
						placeholder={placeholder}
						disabled={disabled}
						role="combobox"
						aria-haspopup="dialog"
						aria-expanded={open ? "true" : "false"}
						aria-controls={dialogId}
						aria-invalid={isInvalid ? "true" : undefined}
						aria-describedby={error || hint ? describedId : undefined}
						onClick={show}
						onKeyDown={onInputKey}
					/>
				</span>
				<div id={dialogId} className={cx("menu", { "is-open": open })} role="dialog" aria-label="Choose a date" onKeyDown={onPanelKey}>
					{open && (
						<div className="cal">
							<div className="cal__head">
								<button className="iconbtn iconbtn--sm" type="button" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
									<i className="ri-arrow-left-s-line" aria-hidden="true"></i>
								</button>
								<span className="cal__m" aria-live="polite">
									{monthLabel}
								</span>
								<button className="iconbtn iconbtn--sm" type="button" aria-label="Next month" onClick={() => shiftMonth(1)}>
									<i className="ri-arrow-right-s-line" aria-hidden="true"></i>
								</button>
							</div>
							<div ref={grid} className="cal__grid" onKeyDown={onGridKey}>
								{weekdays.map((w, i) => (
									<span key={"w" + i} className="cal__dow" aria-hidden="true">
										{w}
									</span>
								))}
								{days.map((d) => (
									<button
										key={d.iso}
										className={cx("cal__d", { "is-out": d.out, "is-today": d.iso === todayISO, "is-sel": d.iso === pending })}
										type="button"
										tabIndex={d.iso === focused ? 0 : -1}
										aria-label={d.label}
										aria-current={d.iso === todayISO ? "date" : undefined}
										aria-pressed={d.iso === pending ? "true" : undefined}
										disabled={d.disabled}
										onClick={() => pick(d.iso)}
									>
										{d.n}
									</button>
								))}
							</div>
							<div className="cal__foot">
								<button className="link link--ul" type="button" disabled={outOfRange(todayISO)} onClick={goToday}>
									{todayLabel}
								</button>
								<button className="btn btn--primary btn--sm" type="button" disabled={!pending} onClick={apply}>
									{applyLabel}
								</button>
							</div>
						</div>
					)}
				</div>
			</div>
		</EcoField>
	);
});
