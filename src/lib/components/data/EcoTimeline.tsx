import { Fragment, type HTMLAttributes, type OlHTMLAttributes } from "react";
import { cx } from "../../internal/cx";
import { DataBadge } from "../../internal/data-slot";
import type { EcoTimelineGroup, EcoTrailStage } from "./types";

export interface EcoTimelineProps extends Omit<OlHTMLAttributes<HTMLOListElement>, "children"> {
	variant?: "group" | "trail";
	/** Dated groups (variant "group"). Each renders its own `tl` block. */
	groups?: EcoTimelineGroup[];
	/** Stages in order, source first (variant "trail"). */
	stages?: EcoTrailStage[];
	/** Trail: names what is traced ("Evidence for the price of …"). */
	label?: string;
	/** Trail: heading level of each stage name. */
	level?: 2 | 3 | 4 | 5;
}

/**
 * Timeline — a dated group with a tile, a heading pair, and nested entries under a running
 * rule: versions of a release, stages of a case, roles at an employer. `variant="trail"`
 * turns it into an evidence trail: the stages a value passed through, source first, each
 * with a heading, a status badge, its evidence and a link to that stage's source.
 *
 * `className`, `style` and other attributes land on the trail's `<ol>`, or on the plain `<div>`
 * around the groups (a fragment of `tl` blocks would have nowhere to put them).
 */
export function EcoTimeline({ variant = "group", groups, stages, label, level = 3, className, ...rest }: EcoTimelineProps) {
	if (variant === "trail") {
		const Heading = `h${level}` as "h3";
		return (
			<ol className={cx("tl tl--trail", className)} aria-label={label} {...rest}>
				{stages?.map((s, i) => (
					<li key={i} className="tl__sub">
						<span className="tl__dot" aria-hidden="true"></span>
						<div className="tl__top">
							<Heading className="tl__st">{s.title}</Heading>
							{s.status && <DataBadge badge={s.status} dot={s.status.dot !== false} />}
						</div>
						{s.meta?.length ? (
							<p className="tl__sh">
								{s.meta.map((m, j) => (
									<Fragment key={j}>
										{j > 0 && <i aria-hidden="true"></i>}
										{m}
									</Fragment>
								))}
							</p>
						) : null}
						{s.body?.map((d, j) => (
							<p key={`d${j}`} className="tl__d">
								{d}
							</p>
						))}
						{s.values?.length ? (
							<dl className="kv">
								{s.values.map((v, j) => (
									<Fragment key={`v${j}`}>
										<dt>{v.term}</dt>
										<dd>{v.detail}</dd>
									</Fragment>
								))}
							</dl>
						) : null}
						{s.link && (
							<a className="link" href={s.link.href}>
								{s.link.label}
								<i className="ri-arrow-right-up-line" aria-hidden="true"></i>
							</a>
						)}
					</li>
				))}
			</ol>
		);
	}
	return (
		<div className={className} {...(rest as HTMLAttributes<HTMLDivElement>)}>
			{groups?.map((g, gi) => (
				<div key={gi} className="tl">
					{g.when && <p className="tl__when">{g.when}</p>}
					<div className="tl__item">
						{g.tile && (
							<span className="tl__tile" aria-hidden="true">
								{g.tile}
							</span>
						)}
						<div className="tl__b">
							<p className="tl__co">{g.title}</p>
							{g.heading && <p className="tl__h">{g.heading}</p>}
							{g.entries?.length ? (
								<div className="tl__subs">
									{g.entries.map((e, ei) => (
										<div key={ei} className="tl__sub">
											<span className="tl__dot" aria-hidden="true"></span>
											<p className="tl__st">{e.title}</p>
											{e.span || e.meta?.length ? (
												<p className="tl__sh">
													{e.span}
													{e.meta?.map((m, mi) => (
														<Fragment key={mi}>
															{(e.span || mi > 0) && <i aria-hidden="true"></i>}
															{m}
														</Fragment>
													))}
												</p>
											) : null}
											{e.description && <p className="tl__d">{e.description}</p>}
										</div>
									))}
								</div>
							) : null}
						</div>
					</div>
				</div>
			))}
		</div>
	);
}
