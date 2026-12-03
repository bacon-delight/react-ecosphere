import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { filled } from "../../internal/forms-hooks";

/**
 * EcoField's own props. (`EcoFieldProps` is vue-ecosphere's name for the props every field-style
 * control shares, kept with that meaning in `types.ts`.)
 */
export interface EcoFieldComponentProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
	/** Label text, or a node (vue-ecosphere's `#label` slot). */
	label?: ReactNode;
	required?: boolean;
	/** One line of help; text or a node (`#hint`). */
	hint?: ReactNode;
	/** Replaces the hint while set; text or a node (`#error`). */
	error?: ReactNode;
	/** First field in its container (`field--first`). */
	first?: boolean;
	/** Id of the control the label names: renders a `<label for>`. Without it the label is a `<span>`. */
	htmlFor?: string;
	/** Id for the label element (for `aria-labelledby`). */
	labelId?: string;
	/** Id given to the hint or error (for the control's `aria-describedby`). */
	describedId?: string;
	/** Replaces the hint / error line (`#foot`). */
	foot?: ReactNode;
	/** Rendered after the help line, inside the field (`#after`). */
	after?: ReactNode;
	/** The control. */
	children?: ReactNode;
}

/**
 * Field — the label, the control and one line of help. A `field__hint` says the format;
 * a `field__err` replaces it when the value is wrong. Never stack the two.
 * Every form control in this group renders inside one; use it directly to label your own control.
 */
export function EcoField({ label, required = false, hint, error, first = false, htmlFor, labelId, describedId, foot, after, children, className, ...rest }: EcoFieldComponentProps) {
	const mark = required ? (
		<i className="req" aria-hidden="true">
			*
		</i>
	) : null;
	return (
		<div className={cx("field", { "field--first": first }, className)} {...rest}>
			{filled(label) && htmlFor ? (
				<label id={labelId} className="field__l" htmlFor={htmlFor}>
					{label}
					{mark}
				</label>
			) : filled(label) ? (
				<span id={labelId} className="field__l">
					{label}
					{mark}
				</span>
			) : null}
			{children}
			{foot !== undefined ? (
				foot
			) : filled(error) ? (
				<p id={describedId} className="field__err">
					<i className="ri-error-warning-line" aria-hidden="true"></i>
					{error}
				</p>
			) : filled(hint) ? (
				<p id={describedId} className="field__hint">
					{hint}
				</p>
			) : null}
			{after}
		</div>
	);
}
