import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { has } from "../../internal/data-slot";
import { EcoChecklist } from "./EcoChecklist";
import type { EcoChecklistStep } from "./types";

export interface EcoQuestionItemProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
	number: number | string;
	/** The question; `children` override it. */
	question?: string;
	/** A number renders as "5 marks"; a string is shown as given. */
	marks?: number | string;
	/** Provenance chips: "NCERT Physics 11 · ch 7.4". */
	sources?: string[];
	/** A neutral badge after the sources, e.g. the cognitive level "Apply". */
	tag?: string;
	/** Mark scheme, one step per criterion with the marks awarded. */
	steps?: EcoChecklistStep[];
	/** Content after everything else (`#footer`). */
	footer?: ReactNode;
	/** The question as rich content; overrides `question` (the default slot). */
	children?: ReactNode;
}

/**
 * QuestionItem — a question as it appears in a paper or a marked script: number, question,
 * marks, and what hangs off it — `cite` chips for where it came from (an unattributed
 * question is one a teacher has to verify), or Checklist steps as its mark scheme.
 */
export function EcoQuestionItem({ number, question, marks, sources, tag, steps, footer, children, className, ...rest }: EcoQuestionItemProps) {
	const marksText = typeof marks === "number" ? `${marks} ${marks === 1 ? "mark" : "marks"}` : marks;
	return (
		<div className={cx("qitem", className)} {...rest}>
			<div className="qitem__top">
				<span className="qitem__no">{number}</span>
				<p className="qitem__q">{has(children) ? children : question}</p>
				{marksText ? <span className="qitem__m">{marksText}</span> : null}
			</div>
			{sources?.length || tag ? (
				<div className="qitem__f">
					{sources?.map((s) => (
						<span key={s} className="cite">
							<i className="ri-book-2-line" aria-hidden="true"></i>
							{s}
						</span>
					))}
					{tag && <span className="badge badge--neutral">{tag}</span>}
				</div>
			) : null}
			{steps?.length ? (
				<div style={{ margin: "14px 0 0 32px" }}>
					<EcoChecklist steps={steps} />
				</div>
			) : null}
			{footer}
		</div>
	);
}
