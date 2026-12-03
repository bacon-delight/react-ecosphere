import { Fragment, type HTMLAttributes } from "react";
import { cx } from "../../internal/cx";
import { useEcoId } from "../../hooks/useEcoId";
import type { EcoFinding, EcoFindingTone } from "./types";

export interface EcoFindingsProps extends Omit<HTMLAttributes<HTMLUListElement>, "children"> {
	items: EcoFinding[];
	/** Accessible name of the list. Default "Findings", unless a passed `aria-labelledby` names it. */
	label?: string;
	compact?: boolean;
}

const TONES: Record<EcoFindingTone, { icon: string; word: string }> = {
	danger: { icon: "ri-error-warning-line", word: "Problem: " },
	warning: { icon: "ri-alert-line", word: "Check: " },
	success: { icon: "ri-checkbox-circle-line", word: "Good: " },
	neutral: { icon: "ri-information-line", word: "Note: " },
};

/** Split "**West** sales fell **18%**" into plain and bold runs. */
function runs(text: string) {
	return text.split(/\*\*(.+?)\*\*/g).map((t, i) => ({ t, b: i % 2 === 1 }));
}

/**
 * Findings — a short list of observations set beside a chart or a summary figure: a toned
 * icon, one plain statement and an optional link to the rows behind it. Each tone has its own
 * icon shape and `sr` word, so it never rests on colour alone. Order problems first; keep it
 * to five or fewer. `compact` drops the discs for use inside a card or under a KPI figure.
 */
export function EcoFindings({ items, label, compact, className, ...rest }: EcoFindingsProps) {
	const base = useEcoId("finding");
	const ariaLabel = label ?? (rest["aria-labelledby"] ? undefined : "Findings");
	return (
		<ul className={cx("findings", { "findings--compact": compact }, className)} aria-label={ariaLabel} {...rest}>
			{items.map((f, i) => {
				const tone = f.tone ?? "neutral";
				const id = `${base}-${i}`;
				const t = TONES[tone];
				return (
					<li key={id} className={cx("findings__row", { [`findings__row--${tone}`]: tone !== "neutral" })}>
						<i className={cx("findings__ico", t.icon)} aria-hidden="true"></i>
						<div className="findings__b">
							<p className="findings__t" id={f.link ? id : undefined}>
								<span className="sr">{t.word}</span>
								{runs(f.text).map((x, j) => (x.b ? <b key={j}>{x.t}</b> : <Fragment key={j}>{x.t}</Fragment>))}
							</p>
							{f.link && (
								<a className="link findings__a" href={f.link.href} aria-describedby={id}>
									{f.link.label}
									<i className="ri-arrow-right-line arr" aria-hidden="true"></i>
								</a>
							)}
						</div>
					</li>
				);
			})}
		</ul>
	);
}
