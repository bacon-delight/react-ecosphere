import { useRef, type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useFillHeight } from "../../hooks/useFillHeight";

export interface EcoCardProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
	/** Small caps label at the top of the head (text or a node). */
	eyebrow?: ReactNode;
	/** Card title (`card-title`), text or a node. */
	title?: ReactNode;
	/** Muted one-line description under the title (`card__sub`), text or a node. */
	subtitle?: ReactNode;
	/** Heading level of the title. */
	as?: "h2" | "h3" | "h4";
	/** Element to render. */
	tag?: ElementType;
	/** Drop the body padding (`card__body--flush`) for tables, timetables and charts that run to the edge. A table, data table or task list straight inside drops its own frame and shares the card's. */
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
	/** After the body, in `card__foot`: inset like the body, children in a row (a button or link). */
	footer?: ReactNode;
	/** Run the `footer` edge to edge, with no padding, for a bar that brings its own (`EcoPagination form="bar"`). */
	flushFooter?: boolean;
	/** The body (`card__body`). */
	children?: ReactNode;
}

/**
 * Card — the resting surface: `--el-rest` and nothing more, and it does not lift on hover.
 * An optional head carries an eyebrow, a card title and a muted one-line subtitle on the left and
 * controls on the right (`actions`); the body holds the content. `footer` sits after the body in
 * `card__foot`, inset like the body (a button or link there is padded, laid out in a row).
 * `flushFooter` drops that padding for a bar that brings its own (a pager bar). Keep the eyebrow to a short label: a sentence about the card is its subtitle.
 */
export function EcoCard({
	eyebrow,
	title,
	subtitle,
	as: As = "h2",
	tag: Tag = "div",
	flush,
	fill = false,
	bodyStyle,
	head,
	actions,
	footer,
	flushFooter = false,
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
			{(eyebrow || title || subtitle || head != null || actions != null) && (
				<div className="card__head">
					{eyebrow || subtitle || head != null ? (
						<div>
							{eyebrow && <p className="eyebrow">{eyebrow}</p>}
							{titleEl}
							{subtitle && <p className="card__sub">{subtitle}</p>}
							{head}
						</div>
					) : (
						titleEl
					)}
					{actions}
				</div>
			)}
			<div className={cx("card__body", { "card__body--flush": flush })} style={bodyStyle}>
				{children}
			</div>
			{footer != null && footer !== false && <div className={cx("card__foot", { "card__foot--flush": flushFooter })}>{footer}</div>}
		</Tag>
	);
}
