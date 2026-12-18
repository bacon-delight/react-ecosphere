import { useRef, type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useFillHeight } from "../../hooks/useFillHeight";

export interface EcoCardProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
	/** Small caps label at the top of the head (text or a node). */
	eyebrow?: ReactNode;
	/** Card title (`card-title`), text or a node. */
	title?: ReactNode;
	/** Heading level of the title. */
	as?: "h2" | "h3" | "h4";
	/** Element to render. */
	tag?: ElementType;
	/** Drop the body padding (tables, timetables and charts that run to the edge). */
	flush?: boolean;
	/**
	 * Grow to the bottom of the window when the page is short, for a screen that only shows this
	 * card (a log, a list); longer content grows past it as usual.
	 */
	fill?: boolean;
	/** Inline style on `card__body`, as the artifact uses for a chart under a stat head (`paddingTop: 6`). */
	bodyStyle?: CSSProperties;
	/** More content under the eyebrow on the left of the head (a stat value). */
	head?: ReactNode;
	/** Controls on the right of the head: a link, a range picker, icon buttons. */
	actions?: ReactNode;
	/** After the body, edge to edge. */
	footer?: ReactNode;
	/** The body (`card__body`). */
	children?: ReactNode;
}

/**
 * Card — the resting surface: `--el-rest` and nothing more, and it does not lift on hover.
 * An optional head carries an eyebrow or a card title on the left and controls on the right
 * (`actions`); the body holds the content. `footer` sits after the body, edge to edge.
 */
export function EcoCard({
	eyebrow,
	title,
	as: As = "h2",
	tag: Tag = "div",
	flush,
	fill = false,
	bodyStyle,
	head,
	actions,
	footer,
	className,
	children,
	...rest
}: EcoCardProps) {
	const root = useRef<HTMLElement>(null);
	useFillHeight(root, fill ? "min" : false);
	const titleEl = title ? <As className="card-title">{title}</As> : null;
	return (
		<Tag
			// A component `tag` gets the ref only with `fill` (React 18 warns about refs on function components).
			ref={fill || typeof Tag === "string" ? root : undefined}
			className={cx("card", { "card--fill": fill }, className)}
			{...rest}
		>
			{(eyebrow || title || head != null || actions != null) && (
				<div className="card__head">
					{eyebrow || head != null ? (
						<div>
							{eyebrow && <p className="eyebrow">{eyebrow}</p>}
							{titleEl}
							{head}
						</div>
					) : (
						titleEl
					)}
					{actions}
				</div>
			)}
			<div className="card__body" style={flush ? { ...bodyStyle, padding: 0 } : bodyStyle}>
				{children}
			</div>
			{footer}
		</Tag>
	);
}
