import { forwardRef, type AnchorHTMLAttributes, type ElementType, type ReactNode, type Ref } from "react";
import { cx } from "../../internal/cx";
import { EcoIcon } from "../general/EcoIcon";
import { linkTarget, plainHref } from "../../internal/link";
import type { NavTarget } from "../layout/types";

export interface EcoLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "type"> {
	/** Navigate to this URL (renders an anchor). Without it the link is a button. */
	href?: string;
	/**
	 * A router destination, passed as `to` to the `as` component (react-router's `Link`).
	 * Without `as`, a string `to` becomes the anchor's `href`.
	 */
	to?: NavTarget;
	/**
	 * The link component for client-side routing, e.g. react-router's `Link` (with `to`) or
	 * Next.js's `Link` (with `href`). It receives the props the plain `<a>` gets and must render
	 * an `<a>`. Omit it for a plain anchor.
	 */
	as?: ElementType;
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
 * ("Mark all as read"). Pass `to` with your router's link component as `as` to navigate
 * client-side.
 */
export const EcoLink = forwardRef<HTMLAnchorElement | HTMLButtonElement, EcoLinkProps>(function EcoLink(
	{ href, to, as, label, underline, arrow, type = "button", disabled, className, children, ...rest },
	ref,
) {
	const classes = cx("link", { "link--ul": underline }, className);
	const content = (
		<>
			{children ?? label}
			{arrow && <EcoIcon name="arrow-right-line" className="arr" />}
		</>
	);
	if (as && !disabled && (href !== undefined || to != null)) {
		const Link: ElementType = as;
		return (
			<Link ref={ref} className={classes} {...linkTarget(as, href, to)} {...rest}>
				{content}
			</Link>
		);
	}
	const plain = plainHref(href, to);
	if (plain)
		return (
			<a ref={ref as Ref<HTMLAnchorElement>} className={classes} href={disabled ? undefined : plain} aria-disabled={disabled ? "true" : undefined} {...rest}>
				{content}
			</a>
		);
	return (
		<button ref={ref as Ref<HTMLButtonElement>} className={classes} type={type} disabled={disabled} {...(rest as object)}>
			{content}
		</button>
	);
});
