import { forwardRef, type TextareaHTMLAttributes } from "react";
import { cx } from "../../internal/cx";
import { describedBy } from "../../internal/forms-hooks";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoField } from "./EcoField";
import type { EcoFieldProps } from "./types";

export interface EcoTextareaProps
	extends EcoFieldProps,
		Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, keyof EcoFieldProps | "value" | "defaultValue" | "onChange" | "children" | "maxLength"> {
	placeholder?: string;
	size?: "sm" | "md" | "lg";
	/** Character limit: shows the `charcount`. Not enforced natively, so the over-limit state can show. */
	maxLength?: number;
	/** The text (controlled; v-model). */
	value?: string;
	/** Initial text when uncontrolled. */
	defaultValue?: string;
	/** The text changed (receives the value, not the event). */
	onChange?: (value: string) => void;
}

/**
 * Textarea — the multi-line field in three heights: `sm` for a sentence, `md` for a paragraph,
 * `lg` for a handover note. Show a counter only where a real limit exists (`maxLength`);
 * it turns `is-over` past the limit and the fix goes in the error beside it.
 */
export const EcoTextarea = forwardRef<HTMLTextAreaElement, EcoTextareaProps>(function EcoTextarea(
	{ label, required, hint, error, invalid, first, disabled, id, placeholder, size = "md", maxLength, value, defaultValue = "", onChange, className, style, "aria-describedby": ariaDescribedby, ...rest },
	ref,
) {
	const [model, setModel] = useControllableState(value, defaultValue, onChange);
	const autoId = useEcoId("ta");
	const inputId = id ?? autoId;
	const describedId = `${autoId}-d`;
	const count = model.length;
	const over = maxLength != null && count > maxLength;
	const isInvalid = invalid || !!error;

	const foot =
		maxLength != null ? (
			<div className="field__foot">
				{error ? (
					<span id={describedId} className="field__err" style={{ marginTop: 0 }}>
						<i className="ri-error-warning-line" aria-hidden="true"></i>
						{error}
					</span>
				) : hint ? (
					<span id={describedId} className="field__hint" style={{ marginTop: 0 }}>
						{hint}
					</span>
				) : (
					<span></span>
				)}
				<span className={cx("charcount", { "is-over": over })}>
					{count}/{maxLength}
				</span>
			</div>
		) : undefined;

	return (
		<EcoField className={className} style={style} label={label} required={required} hint={hint} error={error} first={first} htmlFor={inputId} describedId={describedId} foot={foot}>
			<textarea
				{...rest}
				ref={ref}
				id={inputId}
				value={model}
				onChange={(e) => setModel(e.target.value)}
				className={cx("textarea", { "textarea--sm": size === "sm", "textarea--lg": size === "lg" })}
				placeholder={placeholder}
				disabled={disabled}
				aria-invalid={isInvalid ? "true" : undefined}
				aria-describedby={describedBy(error || hint ? describedId : undefined, ariaDescribedby)}
			></textarea>
		</EcoField>
	);
});
