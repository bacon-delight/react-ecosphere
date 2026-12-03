import { forwardRef, useState, type CSSProperties, type InputHTMLAttributes, type KeyboardEvent } from "react";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoField } from "./EcoField";
import type { EcoFieldProps } from "./types";

export interface EcoNumberFieldProps
	extends EcoFieldProps,
		Omit<InputHTMLAttributes<HTMLInputElement>, keyof EcoFieldProps | "type" | "value" | "defaultValue" | "onChange" | "children" | "min" | "max" | "step"> {
	placeholder?: string;
	min?: number;
	max?: number;
	step?: number;
	/** Show the up/down `stepper__b` buttons. */
	stepper?: boolean;
	/** Unit inside the box (`input__unit`), e.g. "sec". */
	unit?: string;
	increaseLabel?: string;
	decreaseLabel?: string;
	/** The number, or `null` while empty (controlled; v-model). */
	value?: number | null;
	/** Initial number when uncontrolled. */
	defaultValue?: number | null;
	/** The number changed: `null` when the field is emptied; nothing while the text is not a number. */
	onChange?: (value: number | null) => void;
}

function parse(s: string): number | null {
	const t = s.trim().replace(/,/g, "");
	if (t === "" || !/^-?\d*\.?\d+$/.test(t)) return null;
	return Number(t);
}

/**
 * NumberField — a figure you can edit (`input--num`, tabular figures), with optional steppers
 * and a unit inside the box. A text input with `inputMode="numeric"`, never `type="number"`.
 * Use the steppers only where a person nudges the value; they disable at the end of the range.
 * Say the range in the hint so the limit is known before the field refuses it.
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
		...rest
	},
	ref,
) {
	const [model, setModel] = useControllableState<number | null>(value, defaultValue, onChange);
	const autoId = useEcoId("nf");
	const inputId = id ?? autoId;
	const describedId = `${autoId}-d`;
	const isInvalid = invalid || !!error;

	const [text, setText] = useState(model == null ? "" : String(model));
	/* watch(model): an outside change rewrites the text, unless it already says that number. */
	const [seen, setSeen] = useState(model);
	if (!Object.is(seen, model)) {
		setSeen(model);
		if (parse(text) !== model) setText(model == null ? "" : String(model));
	}

	const decimals = (String(step).split(".")[1] ?? "").length;
	const round = (n: number) => Number(n.toFixed(decimals));

	function onInput(next: string) {
		setText(next);
		const n = parse(next);
		if (n != null || next.trim() === "") setModel(n);
	}

	function nudge(dir: 1 | -1) {
		if (disabled) return;
		const base = model ?? min ?? 0;
		let next = round(base + dir * step);
		if (min != null) next = Math.max(min, next);
		if (max != null) next = Math.min(max, next);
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
	const pad: CSSProperties | undefined = unit ? { paddingRight: stepper ? "86px" : "56px" } : undefined;

	const input = (
		<input
			{...rest}
			ref={ref}
			id={inputId}
			className="input input--num"
			type="text"
			inputMode="numeric"
			autoComplete="off"
			value={text}
			placeholder={placeholder}
			disabled={disabled}
			style={pad}
			aria-invalid={isInvalid ? "true" : undefined}
			aria-describedby={error || hint ? describedId : undefined}
			onChange={(e) => onInput(e.target.value)}
			onKeyDown={onKey}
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
								className="stepper__b stepper__b--up"
								type="button"
								aria-label={increaseLabel}
								aria-controls={inputId}
								disabled={disabled || atMax}
								onClick={() => nudge(1)}
							>
								<i className="ri-arrow-up-s-line" aria-hidden="true"></i>
							</button>
							<button
								className="stepper__b stepper__b--dn"
								type="button"
								aria-label={decreaseLabel}
								aria-controls={inputId}
								disabled={disabled || atMin}
								onClick={() => nudge(-1)}
							>
								<i className="ri-arrow-down-s-line" aria-hidden="true"></i>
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
