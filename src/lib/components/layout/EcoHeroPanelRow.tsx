import { forwardRef, type ButtonHTMLAttributes, type MouseEvent, type ReactNode, type Ref } from "react";
import { cx } from "../../internal/cx";
import { EcoIcon } from "../general/EcoIcon";

export interface EcoHeroPanelRowProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "name" | "type" | "onClick"> {
	/** Row title (`prow__n`); `children` override it. */
	name: string;
	/** Second line (`prow__h`): "api.internal · 6 days". */
	hint?: string;
	/** Initials in the avatar; derived from `name` when omitted. */
	initials?: string;
	/** Render as a link. */
	href?: string;
	onClick?: (event: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void;
	children?: ReactNode;
}

/**
 * HeroPanelRow — one follow-up in the hero's glass panel (`prow`): initials, a name, a muted
 * hint line, and a chevron. The whole row is the button (or, with `href`, the link).
 */
export const EcoHeroPanelRow = forwardRef<HTMLButtonElement | HTMLAnchorElement, EcoHeroPanelRowProps>(function EcoHeroPanelRow(
	{ name, hint, initials, href, onClick, className, children, ...rest },
	ref,
) {
	const av =
		initials ??
		name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((w) => w.charAt(0).toUpperCase())
			.join("");
	const content = (
		<>
			<span className="prow__av" aria-hidden="true">
				{av}
			</span>
			<span className="prow__b">
				<span className="prow__n">{children ?? name}</span>
				{hint && <span className="prow__h">{hint}</span>}
			</span>
			<EcoIcon name="arrow-right-s-line" />
		</>
	);
	if (href)
		return (
			<a ref={ref as Ref<HTMLAnchorElement>} className={cx("prow", className)} href={href} {...(rest as object)} onClick={onClick}>
				{content}
			</a>
		);
	return (
		<button ref={ref as Ref<HTMLButtonElement>} className={cx("prow", className)} type="button" {...rest} onClick={onClick}>
			{content}
		</button>
	);
});
