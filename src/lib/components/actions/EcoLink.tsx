import { forwardRef, type AnchorHTMLAttributes, type ReactNode, type Ref } from "react";
import { cx } from "../../internal/cx";
import { EcoIcon } from "../general/EcoIcon";

export interface EcoLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "type"> {
	/** Navigate to this URL (renders an anchor). Without it the link is a button. */
	href?: string;
	/** Text label; `children` override it. */
	label?: string;
	/** Underlined (`link--ul`). */
	underline?: boolean;
	/** Trailing arrow (`arr ri-arrow-right-line`). */
	arrow?: boolean;
	type?: "button" | "submit" | "reset";
	disabled?: boolean;
	children?: ReactNode;
}

/**
 * Link — an inline text link: plain, underlined (`link--ul`), or with a trailing arrow that
 * nudges on hover. Renders an `<a>` with `href`, otherwise a `<button>` for an in-page action
 * ("Mark all as read").
 */
export const EcoLink = forwardRef<HTMLAnchorElement | HTMLButtonElement, EcoLinkProps>(function EcoLink(
	{ href, label, underline, arrow, type = "button", disabled, className, children, ...rest },
	ref,
) {
	const classes = cx("link", { "link--ul": underline }, className);
	const content = (
		<>
			{children ?? label}
			{arrow && <EcoIcon name="arrow-right-line" className="arr" />}
		</>
	);
	if (href)
		return (
			<a ref={ref as Ref<HTMLAnchorElement>} className={classes} href={disabled ? undefined : href} aria-disabled={disabled ? "true" : undefined} {...rest}>
				{content}
			</a>
		);
	return (
		<button ref={ref as Ref<HTMLButtonElement>} className={classes} type={type} disabled={disabled} {...(rest as object)}>
			{content}
		</button>
	);
});
