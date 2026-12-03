import { forwardRef, type ButtonHTMLAttributes, type MouseEvent, type ReactNode, type Ref } from "react";
import { cx } from "../../internal/cx";
import { EcoIcon } from "../general/EcoIcon";
import { EcoSpinner } from "../feedback/EcoSpinner";
import type { IconName } from "../../types";

export interface EcoButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "onClick"> {
	variant?: "primary" | "secondary" | "tertiary" | "danger" | "onfill" | "ghostfill";
	size?: "md" | "sm";
	/** Fill the container width. */
	wide?: boolean;
	/** Leading RemixIcon name. */
	icon?: IconName;
	/** Trailing arrow-style icon (rendered with the `arr` nudge). */
	iconEnd?: IconName;
	/** Text label; `children` override it. */
	label?: string;
	type?: "button" | "submit" | "reset";
	disabled?: boolean;
	/**
	 * The action is running: a spinner replaces the leading icon, `aria-busy` and
	 * `aria-disabled` are set, and clicks (and form submits) are ignored. The button keeps its
	 * variant colour (`is-loading`) and its focus. An `href` button renders as a button meanwhile.
	 */
	loading?: boolean;
	/** Render as a link. */
	href?: string;
	onClick?: (event: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void;
	children?: ReactNode;
}

/**
 * Button — one `primary` (or `danger`) per region; everything else secondary,
 * tertiary or an icon button. `onfill` / `ghostfill` sit on the hero wash only.
 * Name the consequence on a destructive button: "Delete request", never "OK".
 * While its action runs, set `loading`: the leading icon becomes a spinner, the label stays
 * (so the width barely moves), the variant keeps its colour and clicks are ignored.
 */
export const EcoButton = forwardRef<HTMLButtonElement | HTMLAnchorElement, EcoButtonProps>(function EcoButton(
	{ variant = "secondary", size = "md", wide, icon, iconEnd, label, type = "button", disabled, loading, href, className, onClick, children, ...rest },
	ref,
) {
	const classes = cx("btn", `btn--${variant}`, { "btn--sm": size === "sm", "btn--wide": wide, "is-loading": loading && !disabled }, className);
	const content = children ?? label;
	if (href && !disabled && !loading)
		return (
			<a ref={ref as Ref<HTMLAnchorElement>} className={classes} href={href} {...(rest as object)} onClick={onClick}>
				{icon && <EcoIcon name={icon} />}
				{content}
				{iconEnd && <EcoIcon name={iconEnd} className="arr" />}
			</a>
		);
	return (
		<button
			ref={ref as Ref<HTMLButtonElement>}
			className={classes}
			type={type}
			disabled={disabled}
			aria-busy={loading ? "true" : undefined}
			aria-disabled={loading && !disabled ? "true" : undefined}
			{...rest}
			onClick={(e) => {
				/* A busy button never reaches the caller's handler, and never submits its form. */
				if (loading) {
					e.preventDefault();
					e.stopPropagation();
					return;
				}
				onClick?.(e);
			}}
		>
			{loading ? <EcoSpinner label="" /> : icon ? <EcoIcon name={icon} /> : null}
			{content}
			{iconEnd && <EcoIcon name={iconEnd} className="arr" />}
		</button>
	);
});
