import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { linkTarget } from "../../internal/link";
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
	/**
	 * Horizontal only: the link component for steps with a `to` (react-router's `Link`); such a
	 * step renders it with its `to`. Without `as`, a string `to` becomes the anchor's `href`.
	 */
	as?: ElementType;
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
 * Replaces the old Stepper. In the horizontal row, a complete step with `href` or `to` links back
 * to its page, and so does an upcoming step marked `reachable`; with `as` (your router's link
 * component) a `to` step renders through it.
 */
export function EcoProgressSteps({
	steps,
	current = -1,
	label,
	horizontal = false,
	note,
	noteIcon = "information-line",
	foot,
	as,
	className,
	...rest
}: EcoProgressStepsProps) {
	/**
	 * Horizontal only: how a step links. A complete step links back with `href` or `to`; an upcoming
	 * step only when it is `reachable`. The current step never links.
	 */
	const linkOf = (s: EcoStep, state: EcoStepState): "router" | "plain" | null => {
		if (!(state === "done" || (state === "upcoming" && s.reachable))) return null;
		if (s.to != null && as) return "router";
		if (s.href || typeof s.to === "string") return "plain";
		return null;
	};

	const rows = steps.map((s, i) => {
		const state: EcoStepState = s.state ?? (current < 0 ? "upcoming" : i < current ? "done" : i === current ? "current" : "upcoming");
		const look = LOOK[state];
		const pct = s.total && s.total > 0 && s.done != null ? Math.min(100, Math.max(0, (s.done / s.total) * 100)) : null;
		return { s, i, state, look, pct, link: linkOf(s, state) };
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
								{r.link ? (
									(() => {
										const Link: ElementType = r.link === "router" ? (as as ElementType) : "a";
										const target = r.link === "router" ? linkTarget(as, undefined, r.s.to) : { href: typeof r.s.to === "string" ? r.s.to : r.s.href };
										return (
											<Link className="steps__lnk" {...target}>
												<span className="steps__mk" aria-hidden="true">
													{r.state === "done" ? <i className="ri-check-line"></i> : r.i + 1}
												</span>
												<span className="steps__t">{r.s.title}</span>
												{r.state === "done" && <span className="sr"> (complete)</span>}
											</Link>
										);
									})()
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
