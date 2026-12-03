import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import type { EcoStep, EcoStepState } from "./types";

export interface EcoProgressStepsProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
	steps: EcoStep[];
	/** Index of the current step. Omit (or -1) when nothing has started: every step is upcoming. */
	current?: number;
	/** Accessible name of the list ("Catalogue import progress"). */
	label?: string;
	/** Horizontal numbered row for a form (`steps--h`, wrapped in `nav`). */
	horizontal?: boolean;
	/** Explanation above the list (`steps__note`) when the markers cannot say it: text or a node. */
	note?: ReactNode;
	noteIcon?: string;
	/** Footnote under the list (`steps__foot`): text or a node. */
	foot?: ReactNode;
}

interface StateLook {
	mod?: string;
	icon?: string;
	badge: string;
	tone: string;
	bar?: string;
	isCurrent: boolean;
}

const LOOK: Record<EcoStepState, StateLook> = {
	done: { mod: "steps__item--done", icon: "ri-check-line", badge: "Complete", tone: "badge--neutral", isCurrent: false },
	current: { icon: "ri-loader-4-line", badge: "In progress", tone: "badge--accent", isCurrent: true },
	upcoming: { badge: "Upcoming", tone: "badge--neutral", isCurrent: false },
	error: { mod: "steps__item--stopped", icon: "ri-close-line", badge: "Stopped here", tone: "badge--danger", bar: "bar--bad", isCurrent: true },
	retry: { mod: "steps__item--retry", icon: "ri-restart-line", badge: "Waiting to retry", tone: "badge--warning", bar: "bar--warn", isCurrent: true },
	stale: { mod: "steps__item--stale", icon: "ri-time-line", badge: "Last reported", tone: "badge--neutral", isCurrent: true },
	unknown: { mod: "steps__item--unknown", icon: "ri-question-line", badge: "Not recorded", tone: "badge--quiet", isCurrent: false },
};

/**
 * ProgressSteps — the ordered steps of a long-running job, each with a state marker and badge;
 * only the current step carries its description and live counts. `horizontal` lays the list
 * out as a compact numbered row for a multi-step form. It does not poll or infer anything:
 * derive each state from what the job recorded, and never show a percentage it did not measure.
 * Replaces the old Stepper.
 */
export function EcoProgressSteps({
	steps,
	current = -1,
	label,
	horizontal = false,
	note,
	noteIcon = "information-line",
	foot,
	className,
	...rest
}: EcoProgressStepsProps) {
	const rows = steps.map((s, i) => {
		const state: EcoStepState = s.state ?? (current < 0 ? "upcoming" : i < current ? "done" : i === current ? "current" : "upcoming");
		const look = LOOK[state];
		const pct = s.total && s.total > 0 && s.done != null ? Math.min(100, Math.max(0, (s.done / s.total) * 100)) : null;
		return { s, i, state, look, pct };
	});

	if (horizontal)
		return (
			<nav className={cx("steps", "steps--h", className)} aria-label={label} {...rest}>
				<ol className="steps__list">
					{rows.map((r) => {
						const done = (
							<>
								<span className="steps__mk" aria-hidden="true">
									<i className="ri-check-line"></i>
								</span>
								<span className="steps__t">{r.s.title}</span>
								<span className="sr"> (complete)</span>
							</>
						);
						return (
							<li
								key={r.i}
								className={cx("steps__item", { "steps__item--done": r.state === "done" })}
								aria-current={r.look.isCurrent ? "step" : undefined}
							>
								{r.state === "done" && r.s.href ? (
									<a className="steps__lnk" href={r.s.href}>
										{done}
									</a>
								) : r.state === "done" ? (
									done
								) : (
									<>
										<span className="steps__mk" aria-hidden="true">
											{r.i + 1}
										</span>
										<span className="steps__t">{r.s.title}</span>
									</>
								)}
							</li>
						);
					})}
				</ol>
			</nav>
		);

	return (
		<div className={cx("steps", className)} {...rest}>
			{note && (
				<p className="steps__note">
					<i className={noteIcon.startsWith("ri-") ? noteIcon : `ri-${noteIcon}`} aria-hidden="true"></i>
					<span>{note}</span>
				</p>
			)}
			<ol className="steps__list" aria-label={label}>
				{rows.map((r) => (
					<li key={r.i} className={cx("steps__item", r.look.mod)} aria-current={r.look.isCurrent ? "step" : undefined}>
						<span className="steps__mk" aria-hidden="true">
							{r.look.icon && <i className={r.look.icon}></i>}
						</span>
						<div className="steps__b">
							<div className="steps__top">
								<p className="steps__t">{r.s.title}</p>
								<span className={cx("badge", r.look.tone)}>{r.s.badge ?? r.look.badge}</span>
							</div>
							{r.look.isCurrent && (
								<>
									{r.s.description && <p className="steps__d">{r.s.description}</p>}
									<div className="steps__live" aria-live="polite">
										{r.s.count && <p className="steps__n">{r.s.count}</p>}
										{r.pct != null && (
											<span className={cx("bar", r.look.bar)} aria-hidden="true">
												<span style={{ width: `${r.pct}%` }}></span>
											</span>
										)}
										{(r.s.details ?? []).map((x, xi) => (
											<p key={xi} className="steps__x">
												{x}
											</p>
										))}
									</div>
								</>
							)}
						</div>
					</li>
				))}
			</ol>
			{foot && <p className="steps__foot">{foot}</p>}
		</div>
	);
}
