import { forwardRef, useState, type CSSProperties, type InputHTMLAttributes, type KeyboardEvent } from "react";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { describedBy } from "../../internal/forms-hooks";
import { EcoField } from "./EcoField";
import type { EcoFieldProps } from "./types";

export interface EcoNumberFieldProps
	extends EcoFieldProps,
		Omit<InputHTMLAttributes<HTMLInputElement>, keyof EcoFieldProps | "type" | "value" | "defaultValue" | "onChange" | "children" | "min" | "max" | "step"> {
	placeholder?: string;
	min?: number;
	max?: number;
	step?: number;
	/** Show the decrease and increase `stepper__b` buttons, side by side. */
	stepper?: boolean;
	/** Unit inside the box (`input__unit`), e.g. "sec". */
	unit?: string;
	increaseLabel?: string;
	decreaseLabel?: string;
	/** The number, or `null` while empty (controlled; v-model). */
	value?: number | null;
	/** Initial number when uncontrolled. */
	defaultValue?: number | null;
	/** The number changed: `null` when the field is emptied or its text is not a number. */
	onChange?: (value: number | null) => void;
}

function clean(s: string) {
	return s.trim().replace(/,/g, "");
}
function parse(s: string): number | null {
	const t = clean(s);
	if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
	return Number(t);
}

/**
 * NumberField — a figure you can edit (`input--num`, tabular figures), with optional steppers
 * and a unit inside the box. A text input with `inputMode="numeric"` (`"decimal"` when `step` is
 * fractional; pass `inputMode` to choose), never `type="number"`. While the box holds text that is
 * not a number the value is `null` and the input is `aria-invalid`, so a form never saves a value
 * the box does not show. Use the steppers only where a person nudges the value; they disable at
 * the end of the range. A typed figure outside `min`/`max` is pulled back to the nearest bound when
 * the field is left. Say the range in the hint so the limit is known before the field refuses it.
 */
export const EcoNumberField = forwardRef<HTMLInputElement, EcoNumberFieldProps>(function EcoNumberField(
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
		step = 1,
		stepper = false,
		unit,
		increaseLabel = "Increase",
		decreaseLabel = "Decrease",
		value,
		defaultValue = null,
		onChange,
		className,
		style,
		onKeyDown,
		onBlur,
		inputMode: inputModeProp,
		"aria-describedby": ariaDescribedby,
		...rest
	},
	ref,
) {
	const [model, setModel] = useControllableState<number | null>(value, defaultValue, onChange);
	const autoId = useEcoId("nf");
	const inputId = id ?? autoId;
	const describedId = `${autoId}-d`;

	const [text, setText] = useState(model == null ? "" : String(model));
	/* watch(model): an outside change rewrites the text, unless it already says that number. */
	const [seen, setSeen] = useState(model);
	if (!Object.is(seen, model)) {
		setSeen(model);
		if (parse(text) !== model) setText(model == null ? "" : String(model));
	}

	/* Text that is not a number and is not on its way to one ("-", "." while typing). */
	const unparsable = (() => {
		const t = clean(text);
		return t !== "" && !/^-?\.?$/.test(t) && parse(t) == null;
	})();
	const isInvalid = invalid || !!error || unparsable;

	const decimals = (String(step).split(".")[1] ?? "").length;
	/** Touch keypad: the numeric pad has no decimal point, so a fractional step needs `decimal`. */
	const inputMode = inputModeProp ?? (decimals > 0 ? "decimal" : "numeric");
	const round = (n: number) => Number(n.toFixed(decimals));

	function onInput(next: string) {
		setText(next);
		// Unparsable text clears the value rather than leaving the last valid number behind it.
		setModel(parse(next));
	}

	function clamp(n: number) {
		if (min != null) n = Math.max(min, n);
		if (max != null) n = Math.min(max, n);
		return n;
	}

	function nudge(dir: 1 | -1) {
		if (disabled) return;
		const base = model ?? min ?? 0;
		const next = clamp(round(base + dir * step));
		setModel(next);
		setText(String(next));
	}

	// Typing is left alone mid-entry ("1" on the way to "12" may sit below min); the bound applies
	// once the person leaves the field, the way the steppers already respect it.
	function leave() {
		if (model == null) return;
		const next = clamp(model);
		if (next === model) return;
		setModel(next);
		setText(String(next));
	}

	function onKey(e: KeyboardEvent<HTMLInputElement>) {
		onKeyDown?.(e);
		if (e.key === "ArrowUp") {
			e.preventDefault();
			nudge(1);
		} else if (e.key === "ArrowDown") {
			e.preventDefault();
			nudge(-1);
		}
	}

	const atMax = max != null && model != null && model >= max;
	const atMin = min != null && model != null && model <= min;
	const wrapped = stepper || !!unit;
	const pad: CSSProperties | undefined = unit ? { paddingRight: stepper ? "108px" : "56px" } : undefined;

	const input = (
		<input
			{...rest}
			ref={ref}
			id={inputId}
			className="input input--num"
			type="text"
			inputMode={inputMode}
			autoComplete="off"
			value={text}
			placeholder={placeholder}
			disabled={disabled}
			style={pad}
			aria-invalid={isInvalid ? "true" : undefined}
			aria-describedby={describedBy(error || hint ? describedId : undefined, ariaDescribedby)}
			onChange={(e) => onInput(e.target.value)}
			onKeyDown={onKey}
			onBlur={(e) => {
				onBlur?.(e);
				leave();
			}}
		/>
	);

	return (
		<EcoField className={className} style={style} label={label} required={required} hint={hint} error={error} first={first} htmlFor={inputId} describedId={describedId}>
			{wrapped ? (
				<span className="stepper">
					{input}
					{unit && (
						<span className="input__unit" style={stepper ? undefined : { right: "14px" }}>
							{unit}
						</span>
					)}
					{stepper && (
						<>
							<button
								className="stepper__b stepper__b--dn"
								type="button"
								aria-label={decreaseLabel}
								aria-controls={inputId}
								disabled={disabled || atMin}
								onClick={() => nudge(-1)}
							>
								<i className="ri-subtract-line" aria-hidden="true"></i>
							</button>
							<button
								className="stepper__b stepper__b--up"
								type="button"
								aria-label={increaseLabel}
								aria-controls={inputId}
								disabled={disabled || atMax}
								onClick={() => nudge(1)}
							>
								<i className="ri-add-line" aria-hidden="true"></i>
							</button>
						</>
					)}
				</span>
			) : (
				input
			)}
		</EcoField>
	);
});
