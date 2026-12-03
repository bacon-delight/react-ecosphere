import type { HTMLAttributes, MouseEvent, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { EcoButton } from "../actions/EcoButton";
import { EcoIcon } from "../general/EcoIcon";

export interface EcoPlanCardProps extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> {
	/** Tier name ("Foundation"). */
	eyebrow?: string;
	/** The promise ("Practice that marks itself"). */
	title: string;
	/** Price figure ("₹499"). */
	price: string;
	/** Period beside the price ("/ month"). */
	period?: string;
	/**
	 * What is included. An array of strings renders one checked `li` per entry; any other node
	 * (your own `<li>` elements) replaces the list items.
	 */
	features?: string[] | ReactNode;
	/** Button label. The `action` node overrides the button. */
	actionLabel?: string;
	/** The recommended plan (`plan--pick`, primary button). */
	picked?: boolean;
	/** Replaces the button (inside `plan__f`). */
	action?: ReactNode;
	/** The plan's button was pressed. */
	onChoose?: (event: MouseEvent<HTMLButtonElement>) => void;
}

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

/**
 * PlanCard — a price card: eyebrow (what it is filed under), a promise as the title (what is
 * being bought), the price with its period, what is included, and one action. `picked` marks the
 * recommended plan with the selection ring and makes its button the one primary in the set —
 * exactly one of each. Lead every list after the first with "Everything in <previous>".
 * Lay several out in a `cg cg--3` grid; `plan__f` keeps the buttons on one baseline.
 */
export function EcoPlanCard({
	eyebrow,
	title,
	price,
	period,
	features = [],
	actionLabel = "Choose this plan",
	picked,
	action,
	onChoose,
	className,
	...rest
}: EcoPlanCardProps) {
	return (
		<div className={cx("plan", { "plan--pick": picked }, className)} {...rest}>
			{eyebrow && <p className="eyebrow">{eyebrow}</p>}
			<h3 className="card-title" style={{ marginTop: "8px", fontSize: "17px" }}>
				{title}
			</h3>
			<div className="plan__p">
				<b>{price}</b>
				{period && <span>{period}</span>}
			</div>
			<ul className="plan__l">
				{isStrings(features)
					? features.map((f) => (
							<li key={f}>
								<EcoIcon name="check-line" />
								{f}
							</li>
						))
					: features}
			</ul>
			<div className="plan__f">
				{action ?? (
					<EcoButton variant={picked ? "primary" : "secondary"} wide onClick={(e) => onChoose?.(e as MouseEvent<HTMLButtonElement>)}>
						{actionLabel}
					</EcoButton>
				)}
			</div>
		</div>
	);
}
