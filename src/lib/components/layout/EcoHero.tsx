import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";

export interface EcoHeroProps extends HTMLAttributes<HTMLElement> {
	/** On-fill eyebrow, usually the date ("Saturday, 8 August"); text or a node. */
	eyebrow?: ReactNode;
	/** The figure (`hero__n`). */
	count?: number | string;
	/** Unit after the figure ("requests"). */
	unit?: string;
	/**
	 * The line under the count, before the highlighted part. Pass a node (with `highlight` and
	 * `lineEnd` unset) to write the whole line yourself.
	 */
	line?: ReactNode;
	/** The words set in white (`hi`). */
	highlight?: string;
	/** Text after the highlighted part. */
	lineEnd?: string;
	/** One or two sentences under the line; text or a node. */
	sub?: ReactNode;
	/** Figure in the side panel's head (`panel__n`). */
	panelCount?: number | string;
	/** Label in the side panel's head ("Reminders due"). */
	panelLabel?: string;
	/** Heading level of the line. */
	as?: "h1" | "h2" | "p";
	/** On-fill buttons (`hero__cta`): `onfill` and `ghostfill` only. */
	cta?: ReactNode;
	/** Panel rows (`EcoHeroPanelRow`). */
	panel?: ReactNode;
	/** The panel's footer action (`panel__foot`). */
	panelFoot?: ReactNode;
	/** More content at the end of `hero__main`. */
	children?: ReactNode;
}

/**
 * Hero — the dashboard moment: the one gradient wash per screen (with noise), a big count,
 * a line with its key words in white (`hi`), on-fill CTAs and an optional glass panel of
 * follow-ups beside it. Never put it behind data. Buttons inside take `onfill` / `ghostfill`.
 */
export function EcoHero({
	eyebrow,
	count,
	unit,
	line,
	highlight,
	lineEnd,
	sub,
	panelCount,
	panelLabel,
	as: As = "h1",
	cta,
	panel,
	panelFoot,
	className,
	children,
	...rest
}: EcoHeroProps) {
	return (
		<section className={cx("hero", "noise", className)} {...rest}>
			<div className="wash" aria-hidden="true"></div>
			<div className="wash wash--b" aria-hidden="true"></div>
			<div className="hero__main">
				{eyebrow && <p className="eyebrow eyebrow--onfill">{eyebrow}</p>}
				{(count != null || unit) && (
					<p className="hero__count">
						<span className="hero__n">{count}</span>
						{unit && <span className="hero__unit">{unit}</span>}
					</p>
				)}
				{(line || highlight || lineEnd) && (
					<As className="hero__line">
						{line}
						{highlight && (
							<>
								{" "}
								<span className="hi">{highlight}</span>
							</>
						)}
						{lineEnd && ` ${lineEnd}`}
					</As>
				)}
				{sub && <p className="hero__sub">{sub}</p>}
				{cta != null && <div className="hero__cta">{cta}</div>}
				{children}
			</div>
			{(panel != null || panelLabel || panelCount != null) && (
				<div className="panel">
					<div className="panel__head">
						{panelCount != null && <span className="panel__n">{panelCount}</span>}
						{panelLabel && <p className="eyebrow eyebrow--onfill">{panelLabel}</p>}
					</div>
					{panel}
					{panelFoot != null && <div className="panel__foot">{panelFoot}</div>}
				</div>
			)}
		</section>
	);
}
