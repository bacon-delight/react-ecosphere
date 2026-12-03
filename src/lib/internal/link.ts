import type { ElementType } from "react";
import type { NavTarget } from "../components/layout/types";

/**
 * Internal: the destination props for a link that may render through a router's link component
 * (`as`, e.g. react-router's `Link`). With `as`, pass only what was given (an undefined `href`
 * would override the one a router link computes); without it, a string `to` becomes the `href`.
 */
export function linkTarget(as: ElementType | undefined, href?: string, to?: NavTarget): Record<string, unknown> {
	if (as) return { ...(href !== undefined && { href }), ...(to !== undefined && { to }) };
	return { href: href ?? (typeof to === "string" ? to : undefined) };
}

/** Plain href: `href`, or a string `to` (used when no link component is passed). */
export function plainHref(href?: string, to?: NavTarget): string | undefined {
	return href ?? (typeof to === "string" ? to : undefined);
}
