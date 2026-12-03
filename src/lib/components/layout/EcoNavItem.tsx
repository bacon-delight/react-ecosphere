import { forwardRef, type AnchorHTMLAttributes, type ElementType, type MouseEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { EcoIcon } from "../general/EcoIcon";
import type { IconName } from "../../types";
import type { NavTarget } from "./types";

export interface EcoNavItemProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children"> {
	/** RemixIcon name without `ri-`. */
	icon?: IconName;
	/** Label; `children` override it. Also the rail tooltip. */
	label: string;
	href?: string;
	/**
	 * A router destination, passed as `to` to the `as` component (react-router's `Link`).
	 * Without `as`, a string `to` becomes the anchor's `href`.
	 */
	to?: NavTarget;
	/**
	 * The link component for client-side routing, e.g. react-router's `Link` (with `to`) or
	 * Next.js's `Link` (with `href`). It receives the same props the plain `<a>` gets
	 * (`className`, `href` or `to`, `data-label`, `aria-current`, `onClick`, the ref) and must
	 * render an `<a>`. Omit it for a plain anchor.
	 */
	as?: ElementType;
	/** Marks the current page (`is-active`, `aria-current="page"`). With a router, pass its match. */
	active?: boolean;
	/** Count after the label (`nav-item__n`). */
	count?: number | string;
	onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
	children?: ReactNode;
}

/**
 * NavItem — one sidebar destination: an icon, its label, an optional count. The active item
 * takes a 2px accent bar, never a filled pill. `data-label` becomes the hover tooltip when
 * the sidebar is collapsed to the rail.
 *
 * Routing: React has no built-in router, so the item renders a plain `<a>` by default (`href`,
 * or a string `to`, or `#` with the click's default prevented). For client-side navigation pass
 * your router's link component as `as` — `<EcoNavItem as={Link} to="/requests" …>` with
 * react-router, `<EcoNavItem as={Link} href="/requests" …>` with Next.js — and compute `active`
 * from the router (vue-ecosphere's `exact` has no React form: the router decides the match).
 */
export const EcoNavItem = forwardRef<HTMLAnchorElement, EcoNavItemProps>(function EcoNavItem(
	{ icon, label, href, to, as, active, count, className, onClick, children, ...rest },
	ref,
) {
	const Link: ElementType = as ?? "a";
	/* With a link component, pass only the destination it was given (an undefined `href` would
	   override the one a router link computes). */
	const target = as ? { ...(href !== undefined && { href }), ...(to !== undefined && { to }) } : { href: href ?? (typeof to === "string" ? to : "#") };
	return (
		<Link
			ref={ref}
			className={cx("nav-item", { "is-active": active }, className)}
			{...target}
			data-label={label}
			aria-current={active ? "page" : undefined}
			{...rest}
			onClick={(e: MouseEvent<HTMLAnchorElement>) => {
				onClick?.(e);
				if (!href && !to) e.preventDefault();
			}}
		>
			{icon && <EcoIcon name={icon} />}
			<span className="nav-item__label">{children ?? label}</span>
			{count != null && count !== "" && <span className="nav-item__n">{count}</span>}
		</Link>
	);
});
