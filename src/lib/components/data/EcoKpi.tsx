import type { HTMLAttributes } from "react";
import { cx } from "../../internal/cx";
import type { IconName } from "../../types";

export interface EcoKpiProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
	label: string;
	icon?: IconName;
	/** Formatted value ("$4.82M"); the tile does not abbreviate. */
	value?: string | number;
	/** Delta words, e.g. "Up 6.1%" or "Unchanged". */
	delta?: string;
	trend?: "up" | "down" | "flat";
	/** What the delta is measured against, e.g. "vs April". */
	vs?: string;
	judgement?: "good" | "bad";
	/** Helper text at the foot of the tile. */
	hint?: string;
	loading?: boolean;
	/** Make the label a heading of this level. */
	level?: 2 | 3 | 4;
}

/**
 * Kpi — one headline figure on its own card (`card kpi`); lay several out in a `kpis` grid.
 * The delta is an arrow and a word ("Up 6.1%") with what it is measured against; it is
 * neutral unless the direction is a judgement (`judgement="good" | "bad"`). With nothing to
 * compare, leave the delta out and say why in the helper. `loading` keeps label and icon.
 */
export function EcoKpi({ label, icon, value, delta, trend = "up", vs, judgement, hint, loading, level, className, ...rest }: EcoKpiProps) {
	const arrow = trend === "down" ? "ri-arrow-down-line" : trend === "flat" ? "ri-arrow-right-line" : "ri-arrow-up-line";
	const iconCls = icon ? (icon.startsWith("ri-") ? icon : `ri-${icon}`) : "";
	const Label = (level ? `h${level}` : "p") as "p";
	return (
		<article className={cx("card kpi", className)} aria-busy={loading ? "true" : undefined} {...rest}>
			<div className="kpi__top">
				<Label className="kpi__l">{label}</Label>
				{icon && <i className={cx("kpi__ico", iconCls)} aria-hidden="true"></i>}
			</div>
			{loading ? (
				<>
					<span className="skel kpi__sk kpi__sk--v"></span>
					<span className="skel kpi__sk kpi__sk--d"></span>
					<span className="skel kpi__sk kpi__sk--h"></span>
					<span className="sr">Loading</span>
				</>
			) : (
				<>
					<p className="kpi__v">{value}</p>
					{delta && (
						<p className={cx("kpi__d", judgement && `kpi__d--${judgement}`)}>
							<i className={arrow} aria-hidden="true"></i>
							{delta}
							{vs && <span className="kpi__vs">{vs}</span>}
						</p>
					)}
					{hint && <p className="kpi__h">{hint}</p>}
				</>
			)}
		</article>
	);
}
