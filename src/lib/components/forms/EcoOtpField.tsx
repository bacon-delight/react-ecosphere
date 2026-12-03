import { Fragment, forwardRef, useImperativeHandle, useRef, type ClipboardEvent, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { filled } from "../../internal/forms-hooks";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoField } from "./EcoField";

export interface EcoOtpFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "children"> {
	/** Field label. Text or a node (`#label`). */
	label?: ReactNode;
	required?: boolean;
	hint?: string;
	error?: string;
	invalid?: boolean;
	first?: boolean;
	disabled?: boolean;
	/** Number of digits: 4, 5 or 6. */
	length?: 4 | 5 | 6;
	/** Smaller boxes (`otp--sm`). */
	size?: "md" | "sm";
	/** Put a separator (`otp__sep`) after this many digits, e.g. 2 for "42 891". */
	groupAfter?: number;
	/** Accessible name of the group when there is no label. */
	groupLabel?: string;
	/** The digits typed so far (controlled; v-model). */
	value?: string;
	/** Initial digits when uncontrolled. */
	defaultValue?: string;
	/** The digits changed. */
	onChange?: (value: string) => void;
	/** Every box is filled. */
	onComplete?: (code: string) => void;
}

/** What the ref exposes: `focus()` moves to the first empty box. */
export interface EcoOtpFieldHandle {
	focus: () => void;
}

/**
 * OtpField — a one-time code, one box per digit, so a person sees how long the code is before
 * typing. Typing advances, Backspace goes back, a paste fills every box. A wrong code is wrong as
 * a whole: the group turns `is-invalid`. Say where the code went in the hint, masked.
 */
export const EcoOtpField = forwardRef<EcoOtpFieldHandle, EcoOtpFieldProps>(function EcoOtpField(
	{
		label,
		required,
		hint,
		error,
		invalid,
		first,
		disabled,
		length = 6,
		size = "md",
		groupAfter,
		groupLabel = "Verification code",
		value,
		defaultValue = "",
		onChange,
		onComplete,
		...rest
	},
	ref,
) {
	const [model, setModel] = useControllableState(value, defaultValue, onChange);
	const autoId = useEcoId("otp");
	const describedId = `${autoId}-d`;
	const labelId = `${autoId}-l`;
	const boxes = useRef<HTMLInputElement[]>([]);
	const isInvalid = invalid || !!error;
	const hasLabel = filled(label);

	const digits = Array.from({ length }, (_, i) => (/\d/.test(model[i] ?? "") ? model[i] : ""));

	function setDigits(next: string[]) {
		// Keep the value contiguous: digits after the first gap are dropped.
		const gap = next.findIndex((d) => !d);
		const code = (gap < 0 ? next : next.slice(0, gap)).join("");
		setModel(code);
		if (code.length === length) onComplete?.(code);
	}

	function focusBox(i: number) {
		const el = boxes.current[Math.max(0, Math.min(length - 1, i))];
		el?.focus();
		el?.select();
	}

	useImperativeHandle(ref, () => ({ focus: () => focusBox(model.length) }));

	function fill(from: number, text: string) {
		const incoming = text.replace(/\D/g, "").split("");
		if (!incoming.length) return;
		const next = [...digits];
		// Fill from the first empty box at or before `from`, so a code never has holes.
		const firstEmpty = next.findIndex((d) => !d);
		let i = firstEmpty < 0 ? from : Math.min(from, firstEmpty);
		for (const d of incoming) {
			if (i >= length) break;
			next[i++] = d;
		}
		setDigits(next);
		focusBox(i);
	}

	function onInput(i: number, v: string) {
		// The box re-renders from the value; only a digit changes it.
		if (!/\d/.test(v)) return;
		fill(i, v);
	}

	function onPaste(i: number, e: ClipboardEvent<HTMLInputElement>) {
		e.preventDefault();
		fill(i, e.clipboardData?.getData("text") ?? "");
	}

	function onKey(i: number, e: KeyboardEvent<HTMLInputElement>) {
		if (e.key === "Backspace") {
			e.preventDefault();
			const next = [...digits];
			if (next[i]) {
				next[i] = "";
				setDigits(next.map((d, j) => (j > i ? "" : d)));
				focusBox(i);
			} else if (i > 0) {
				next[i - 1] = "";
				setDigits(next);
				focusBox(i - 1);
			}
		} else if (e.key === "ArrowLeft") {
			e.preventDefault();
			focusBox(i - 1);
		} else if (e.key === "ArrowRight") {
			e.preventDefault();
			focusBox(Math.min(i + 1, model.length));
		} else if (/^\d$/.test(e.key) && digits[i]) {
			// Overwrite a filled box and advance.
			e.preventDefault();
			const next = [...digits];
			next[i] = e.key;
			setDigits(next);
			focusBox(i + 1);
		}
	}

	return (
		<EcoField {...rest} label={label} labelId={labelId} required={required} hint={hint} error={error} first={first} describedId={describedId}>
			<div
				className={cx("otp", { "otp--sm": size === "sm", "is-invalid": isInvalid })}
				role="group"
				aria-label={hasLabel ? undefined : groupLabel}
				aria-labelledby={hasLabel ? labelId : undefined}
				aria-describedby={error || hint ? describedId : undefined}
			>
				{digits.map((d, i) => (
					<Fragment key={i}>
						{groupAfter && i === groupAfter ? <span className="otp__sep" aria-hidden="true"></span> : null}
						<input
							ref={(el) => {
								if (el) boxes.current[i] = el;
							}}
							className={cx("otp__d", { "is-filled": !!d })}
							type="text"
							inputMode="numeric"
							autoComplete="one-time-code"
							maxLength={1}
							value={d}
							aria-label={`Digit ${i + 1}`}
							aria-invalid={isInvalid ? "true" : undefined}
							disabled={disabled}
							onChange={(e) => onInput(i, e.target.value)}
							onPaste={(e) => onPaste(i, e)}
							onKeyDown={(e) => onKey(i, e)}
							onFocus={(e) => e.target.select()}
						/>
					</Fragment>
				))}
			</div>
		</EcoField>
	);
});
