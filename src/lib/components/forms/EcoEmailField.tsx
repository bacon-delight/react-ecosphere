import { forwardRef, useState, type FocusEvent } from "react";
import { useControllableState } from "../../internal/useControllableState";
import { EcoTextField, type EcoTextFieldProps } from "./EcoTextField";

export interface EcoEmailFieldProps extends Omit<EcoTextFieldProps, "type" | "icon" | "iconEnd" | "reveal" | "showLabel" | "hideLabel"> {
	/** Check the address on blur and show what is missing. */
	validate?: boolean;
	/** The address was checked on blur. */
	onValidate?: (valid: boolean) => void;
}

/** The reason an address is not valid, or undefined. */
function problem(v: string): string | undefined {
	const s = v.trim();
	if (!s) return undefined;
	const at = s.indexOf("@");
	if (at < 0) return "That address is missing an @, like name@company.com.";
	if (at === 0) return "That address is missing the name before the @.";
	const domain = s.slice(at + 1);
	if (!domain) return "That address is missing a domain after the @.";
	if (/\s/.test(s) || s.indexOf("@", at + 1) >= 0) return "An address has one @ and no spaces.";
	if (!/\.[^.]{2,}$/.test(domain)) return "That address is missing a domain, like .com.";
	return undefined;
}

/**
 * EmailField — the mail glyph inside the box (`ifield`) and `type="email"` for the right keyboard.
 * It validates on blur, not on every keystroke, and says what is missing rather than "invalid email".
 * An `error` you pass always wins over the built-in check. The ref goes to the `<input>`.
 */
export const EcoEmailField = forwardRef<HTMLInputElement, EcoEmailFieldProps>(function EcoEmailField(
	{ validate = true, onValidate, error, value, defaultValue = "", onChange, onBlur, onInput, ...rest },
	ref,
) {
	const [model, setModel] = useControllableState(value, defaultValue, onChange);
	const [checked, setChecked] = useState<string | undefined>();

	function handleBlur(e: FocusEvent<HTMLInputElement>) {
		onBlur?.(e);
		if (!validate) return;
		const found = problem(e.currentTarget.value);
		setChecked(found);
		onValidate?.(!found);
	}

	function handleInput(e: Parameters<NonNullable<EcoTextFieldProps["onInput"]>>[0]) {
		onInput?.(e);
		// Clear a shown error as soon as the address becomes valid; never add one while typing.
		if (checked && !problem(e.currentTarget.value)) setChecked(undefined);
	}

	return (
		<EcoTextField
			inputMode="email"
			autoComplete="email"
			{...rest}
			ref={ref}
			type="email"
			icon="mail-line"
			value={model}
			onChange={setModel}
			error={error ?? checked}
			onBlur={handleBlur}
			onInput={handleInput}
		/>
	);
});
