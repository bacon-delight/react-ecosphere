import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useNextTick } from "../../internal/forms-hooks";
import { scrollIntoList, usePopover } from "../../internal/forms-popover";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoField } from "./EcoField";

export interface EcoTimePickerProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "children" | "id" | "placeholder"> {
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
	/** Minutes between options. */
	step?: number;
	/** First option, `HH:mm`. */
	start?: string;
	/** Last option, `HH:mm`. */
	end?: string;
	/** Show "09:30 AM" rather than "09:30". */
	hour12?: boolean;
	/** The time as 24-hour `HH:mm`, or `""` (controlled; v-model). */
	value?: string;
	/** Initial time when uncontrolled. */
	defaultValue?: string;
	/** The time changed (`HH:mm`, or `""` when cleared). */
	onChange?: (value: string) => void;
	/** Whether the list is open (controlled; v-model:open). */
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
}

const pad = (n: number) => String(n).padStart(2, "0");
const toMin = (hhmm: string) => {
	const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
	return m ? +m[1] * 60 + +m[2] : NaN;
};
const toHHMM = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
function parseTyped(s: string): string | null {
	const m = /^\s*(\d{1,2})(?:[:.](\d{2}))?\s*([ap]\.?m?\.?)?\s*$/i.exec(s);
	if (!m) return null;
	let h = +m[1];
	const min = m[2] ? +m[2] : 0;
	const ap = m[3]?.[0]?.toLowerCase();
	if (min > 59) return null;
	if (ap) {
		if (h < 1 || h > 12) return null;
		h = (h % 12) + (ap === "p" ? 12 : 0);
	} else if (h > 23) return null;
	return toHHMM(h * 60 + min);
}

/**
 * TimePicker — a time field with a clock glyph, and the `timelist` of times that opens from it,
 * banded by `timelist__sec` (Morning, Afternoon, Evening). Offer the times people actually pick
 * (`step`, `start`, `end`) and keep the field typed for anything the list does not hold.
 * Say the timezone in the hint. `value` is 24-hour `HH:mm`. The ref goes to the `<input>`.
 */
export const EcoTimePicker = forwardRef<HTMLInputElement, EcoTimePickerProps>(function EcoTimePicker(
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
		step = 30,
		start = "08:00",
		end = "18:00",
		hour12 = true,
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

	const autoId = useEcoId("tp");
	const inputId = id ?? autoId;
	const describedId = `${autoId}-d`;
	const panelId = `${autoId}-list`;

	const root = useRef<HTMLDivElement>(null);
	const input = useRef<HTMLInputElement>(null);
	const list = useRef<HTMLDivElement>(null);
	useImperativeHandle(ref, () => input.current as HTMLInputElement);
	const { close } = usePopover(open, setOpen, root, input);
	const nextTick = useNextTick();

	function format(hhmm: string) {
		const t = toMin(hhmm);
		if (Number.isNaN(t)) return "";
		if (!hour12) return hhmm;
		const h = Math.floor(t / 60);
		return `${pad(h % 12 || 12)}:${pad(t % 60)} ${h < 12 ? "AM" : "PM"}`;
	}

	const sections = useMemo(() => {
		const out: { title: string; times: string[] }[] = [];
		const a = toMin(start);
		const b = toMin(end);
		if (Number.isNaN(a) || Number.isNaN(b) || step <= 0) return out;
		for (let t = a; t <= b; t += step) {
			const title = t < 720 ? "Morning" : t < 1020 ? "Afternoon" : "Evening";
			if (out[out.length - 1]?.title !== title) out.push({ title, times: [] });
			out[out.length - 1].times.push(toHHMM(t));
		}
		return out;
	}, [start, end, step]);
	/** The list is one tab stop: the chosen time, or the first one. The arrow keys move between them. */
	const all = sections.flatMap((s) => s.times);
	const tabStop = model && all.includes(model) ? model : all[0];

	const [text, setText] = useState(() => format(model));
	const [typedBad, setTypedBad] = useState(false);
	/* watch(model) and watch(hour12): the field shows the time in the current format. */
	const [seen, setSeen] = useState({ model, hour12 });
	if (seen.model !== model || seen.hour12 !== hour12) {
		setSeen({ model, hour12 });
		setText(format(model));
		if (seen.model !== model) setTypedBad(false);
	}

	const options = () => Array.from(list.current?.querySelectorAll<HTMLButtonElement>(".timeopt") ?? []);

	function show() {
		if (disabled || open) return;
		setOpen(true);
		nextTick(() => {
			const all = options();
			const el = all.find((b) => b.classList.contains("on")) ?? all[0];
			scrollIntoList(el);
			el?.focus();
		});
	}

	function choose(t: string) {
		setModel(t);
		close();
	}

	function onListKey(e: KeyboardEvent<HTMLDivElement>) {
		const all = options();
		const i = all.indexOf(document.activeElement as HTMLButtonElement);
		const n = all.length;
		let next = -1;
		if (e.key === "ArrowDown") next = Math.min(n - 1, i + 1);
		else if (e.key === "ArrowUp") next = Math.max(0, i - 1);
		else if (e.key === "Home") next = 0;
		else if (e.key === "End") next = n - 1;
		else if (e.key === "Escape") {
			e.preventDefault();
			close();
			return;
		} else if (e.key === "Tab") {
			close(false);
			return;
		}
		if (next >= 0) {
			e.preventDefault();
			all[next]?.focus();
			scrollIntoList(all[next]);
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
		const v = parseTyped(t);
		setTypedBad(!v);
		if (v) {
			if (v !== model) setModel(v);
			else setText(format(v));
		}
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
					<i className="ifield__ico ri-time-line" aria-hidden="true"></i>
					<input
						id={inputId}
						ref={input}
						value={text}
						onChange={(e) => setText(e.target.value)}
						className="input"
						type="text"
						autoComplete="off"
						placeholder={placeholder}
						disabled={disabled}
						role="combobox"
						aria-haspopup="dialog"
						aria-expanded={open ? "true" : "false"}
						aria-controls={panelId}
						aria-invalid={isInvalid ? "true" : undefined}
						aria-describedby={error || hint ? describedId : undefined}
						onClick={show}
						onKeyDown={onInputKey}
					/>
				</span>
				<div className={cx("menu menu--narrow", { "is-open": open })} role="dialog" aria-label="Choose a time">
					<div id={panelId} ref={list} className="timelist" role="listbox" aria-label="Times" onKeyDown={onListKey}>
						{sections.map((s, si) => (
							<div key={s.title} role="group" aria-labelledby={`${panelId}-s${si}`}>
								<p id={`${panelId}-s${si}`} className="timelist__sec">
									{s.title}
								</p>
								{s.times.map((t) => (
									<button
										key={t}
										className={cx("timeopt", { on: t === model })}
										type="button"
										role="option"
										aria-selected={t === model ? "true" : "false"}
										tabIndex={open && t === tabStop ? 0 : -1}
										onClick={() => choose(t)}
									>
										{format(t) || t}
										{t === model && <i className="ri-check-line" aria-hidden="true"></i>}
									</button>
								))}
							</div>
						))}
					</div>
				</div>
			</div>
		</EcoField>
	);
});
