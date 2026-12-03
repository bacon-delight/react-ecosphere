import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import type { EcoBreakdownPart, EcoChecklistStep } from "./types";

export interface EcoChecklistProps extends HTMLAttributes<HTMLDivElement> {
	/** One step per criterion or prerequisite. */
	steps?: EcoChecklistStep[];
	/** The breakdown under a total. */
	parts?: EcoBreakdownPart[];
	/** Further rows after the steps and parts. */
	children?: ReactNode;
}

/**
 * Checklist — two thin rows that carry an audit trail: `step` for what was satisfied
 * (a tick disc when met, a cross under `step--miss` when not — never colour alone), and
 * `bp` for how a total was reached: a named part, its arithmetic and its contribution.
 */
export function EcoChecklist({ steps, parts, children, className, ...rest }: EcoChecklistProps) {
	return (
		<div className={className} {...rest}>
			{steps?.map((s, i) => (
				<div key={`s${i}`} className={cx("step", { "step--miss": s.met === false })}>
					<span className="step__i" aria-hidden="true">
						<i className={s.met === false ? "ri-close-line" : "ri-check-line"} aria-hidden="true"></i>
					</span>
					<span className="step__n">{s.label}</span>
					{s.score && (
						<span className="num" style={{ fontWeight: 500 }}>
							{s.score}
						</span>
					)}
				</div>
			))}
			{parts?.map((p, i) => (
				<div key={`p${i}`} className="bp">
					<span className="bp__n">{p.label}</span>
					{p.formula && <span className="num">{p.formula}</span>}
					{p.tag && <span className="badge badge--neutral">{p.tag}</span>}
					<span className="num" style={{ width: 44, textAlign: "right", fontWeight: 500 }}>
						{p.value}
					</span>
				</div>
			))}
			{children}
		</div>
	);
}
