import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { inert } from "../../internal/attrs";

export interface EcoSpinnerProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
	/** Ring size: `sm` (16px, inline with text), `md` (24px), `lg` (36px, a whole panel). */
	size?: "sm" | "md" | "lg";
	/**
	 * Accessible name, rendered in a visually hidden `sr` span inside the `role="status"` element.
	 * Pass `""` only when the spinner sits inside a control that is already marked busy
	 * (`aria-busy`): it then renders decoratively (`aria-hidden`, no status role).
	 */
	label?: string;
	/** Visible line under the ring that says what is happening. */
	caption?: string;
	/** Show the ring (and, when wrapping content, the mask). Default true. */
	spinning?: boolean;
	/** Content to wrap: it stays in place, dimmed under a mask, `aria-busy` and inert while spinning. */
	children?: ReactNode;
}

/**
 * Spinner — a ring that says work is in flight: a save, a refresh, a region being recomputed.
 * It is honest for a second or two; for a page or section that is loading its data for the
 * first time, use `EcoSkeleton` instead (shaped like the content, so nothing jumps).
 *
 * Alone it is a `role="status"` region named by `label` (visually hidden), with an optional
 * visible `caption` under the ring. With children it wraps them: the content stays in place,
 * dimmed under a mask with the ring centred, `aria-busy` and inert while `spinning`. Keep the
 * control that started the work outside the wrapper, or it loses focus when the region goes inert.
 * For a busy button use the button's own `loading`, not a spinner beside it.
 */
export function EcoSpinner({ size = "md", label = "Loading", caption, spinning = true, children, className, ...rest }: EcoSpinnerProps) {
	const decorative = label === "" && !caption;
	const classes = cx("spinner", `spinner--${size}`);
	const status = (
		<span className={classes} role="status">
			<span className="spinner__ring" aria-hidden="true"></span>
			{label && <span className="sr">{label}</span>}
			{caption && <span className="spinner__cap">{caption}</span>}
		</span>
	);
	if (children != null)
		return (
			<div className={cx("spinwrap", { "is-spinning": spinning }, className)} {...rest}>
				<div className="spinwrap__c" aria-busy={spinning ? "true" : undefined} {...inert(spinning)}>
					{children}
				</div>
				{spinning && <div className="spinwrap__mask">{status}</div>}
			</div>
		);
	if (!spinning) return null;
	if (decorative)
		return (
			<span className={cx(classes, className)} aria-hidden="true" {...rest}>
				<span className="spinner__ring"></span>
			</span>
		);
	return (
		<span className={cx(classes, className)} role="status" {...rest}>
			<span className="spinner__ring" aria-hidden="true"></span>
			{label && <span className="sr">{label}</span>}
			{caption && <span className="spinner__cap">{caption}</span>}
		</span>
	);
}
