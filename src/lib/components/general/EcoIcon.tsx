import type { HTMLAttributes } from "react";
import { cx } from "../../internal/cx";
import type { IconName } from "../../types";

export interface EcoIconProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
	/** RemixIcon name without `ri-`, e.g. `"add-line"`. A full `"ri-add-line"` also works. */
	name: IconName;
	/** Accessible name. Omit for a decorative icon (`aria-hidden`). */
	label?: string;
}

/**
 * A RemixIcon glyph (the icon font ships with the stylesheet).
 * Decorative by default; pass `label` to make it meaningful to assistive tech.
 */
export function EcoIcon({ name, label, className, ...rest }: EcoIconProps) {
	const cls = cx(name.startsWith("ri-") ? name : `ri-${name}`, className);
	if (label) return <i className={cls} role="img" aria-label={label} {...rest}></i>;
	return <i className={cls} aria-hidden="true" {...rest}></i>;
}
