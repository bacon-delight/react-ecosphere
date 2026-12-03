import { forwardRef, useState, type InputHTMLAttributes } from "react";
import { cx } from "../../internal/cx";
import { describedBy } from "../../internal/forms-hooks";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoIcon } from "../general/EcoIcon";
import { EcoField } from "./EcoField";
import type { IconName } from "../../types";
import type { EcoFieldProps } from "./types";

export interface EcoTextFieldProps
	extends EcoFieldProps,
		Omit<InputHTMLAttributes<HTMLInputElement>, keyof EcoFieldProps | "type" | "value" | "defaultValue" | "onChange" | "children"> {
	type?: "text" | "email" | "password" | "tel" | "url" | "search" | "number";
	placeholder?: string;
	/** Leading glyph inside the box (`ifield` + `ifield__ico`). */
	icon?: IconName;
	/** Trailing glyph inside the box (`ifield--end`). Ignored while `reveal` shows its button. */
	iconEnd?: IconName;
	/** With `type="password"`: a show/hide button at the end of the box (`aria-pressed` while shown). */
	reveal?: boolean;
	/** Accessible name of the reveal button while the password is hidden. */
	showLabel?: string;
	/** Accessible name of the reveal button while the password is shown. */
	hideLabel?: string;
	/** The input's value (controlled; v-model). */
	value?: string;
	/** Initial value when uncontrolled. */
	defaultValue?: string;
	/** The value changed (receives the value, not the event). */
	onChange?: (value: string) => void;
}

/**
 * TextField — a labelled `input` with an optional required mark and one line of help.
 * Put a glyph inside the box with `icon` (or `iconEnd`); the glyph is inert and never a button.
 * For a password, add `reveal`: an eye button at the end of the box shows and hides what was
 * typed (it takes the end of the box over `iconEnd`). Extra attributes (name, autoComplete,
 * inputMode, readOnly, listeners) go to the `<input>`, and so does the ref; `className` and
 * `style` go to the field.
 */
export const EcoTextField = forwardRef<HTMLInputElement, EcoTextFieldProps>(function EcoTextField(
	{
		label,
		required,
		hint,
		error,
		invalid,
		first,
		disabled,
		id,
		type = "text",
		placeholder,
		icon,
		iconEnd,
		reveal = false,
		showLabel = "Show password",
		hideLabel = "Hide password",
		value,
		defaultValue = "",
		onChange,
		className,
		style,
		"aria-describedby": ariaDescribedby,
		...rest
	},
	ref,
) {
	const [model, setModel] = useControllableState(value, defaultValue, onChange);
	const autoId = useEcoId("tf");
	const inputId = id ?? autoId;
	const describedId = `${autoId}-d`;
	const isInvalid = invalid || !!error;

	const canReveal = reveal && type === "password";
	const [shown, setShown] = useState(false);
	const inputType = canReveal && shown ? "text" : type;

	const glyph = icon ?? (canReveal ? undefined : iconEnd);
	const glyphAtEnd = !icon && !!glyph;

	const input = (
		<input
			{...rest}
			ref={ref}
			id={inputId}
			className="input"
			type={inputType}
			value={model}
			onChange={(e) => setModel(e.target.value)}
			placeholder={placeholder}
			disabled={disabled}
			aria-invalid={isInvalid ? "true" : undefined}
			aria-describedby={describedBy(error || hint ? describedId : undefined, ariaDescribedby)}
		/>
	);

	return (
		<EcoField className={className} style={style} label={label} required={required} hint={hint} error={error} first={first} htmlFor={inputId} describedId={describedId}>
			{glyph || canReveal ? (
				<span className={cx("ifield", { "ifield--end": glyphAtEnd, "ifield--reveal": canReveal })}>
					{glyph && <EcoIcon name={glyph} className="ifield__ico" />}
					{input}
					{canReveal && (
						<button
							className="iconbtn iconbtn--sm ifield__btn"
							type="button"
							aria-label={shown ? hideLabel : showLabel}
							aria-pressed={shown ? "true" : "false"}
							aria-controls={inputId}
							disabled={disabled}
							onClick={() => setShown((s) => !s)}
						>
							<EcoIcon name={shown ? "eye-off-line" : "eye-line"} />
						</button>
					)}
				</span>
			) : (
				input
			)}
		</EcoField>
	);
});
