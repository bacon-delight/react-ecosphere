import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { hasNode, isText } from "../../internal/feedback-node";
import { EcoIcon } from "../general/EcoIcon";
import type { IconName } from "../../types";
import type { EcoNoticeTone } from "./types";

export interface EcoNoticeProps extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> {
	/** The fact, set in bold ("You have used all 20 requests on your plan today."). */
	title?: string;
	/** What it means; `children` override it. */
	text?: string;
	/** Status colour of the stripe, icon and action link. `warning` is the original look. */
	tone?: EcoNoticeTone;
	/** Leading icon; defaults to the tone's (`information-line`, `checkbox-circle-line`, `close-circle-line`). */
	icon?: IconName;
	/**
	 * The action: a label renders the action link (calls `onAction`); any other node replaces the
	 * link (the `#action` slot).
	 */
	action?: ReactNode;
	/** Adds a small × button that calls `onDismiss`; the parent removes the notice. */
	dismissible?: boolean;
	/** Accessible name of the × button. */
	dismissLabel?: string;
	/** The action link was pressed. */
	onAction?: () => void;
	/** The × was pressed. */
	onDismiss?: () => void;
	/** Replaces `text` (the default slot). */
	children?: ReactNode;
}

/** Default glyph per tone; `warning` keeps the original `information-line`. */
const ICONS: Record<EcoNoticeTone, IconName> = {
	warning: "information-line",
	info: "information-line",
	success: "checkbox-circle-line",
	danger: "close-circle-line",
};

/**
 * Notice — an inline plan or limit notice: an icon, a bold fact then what it means, and at most
 * one action link. The row aligns to the top so the icon sits with the first line; the action
 * centres itself. Vertical spacing is the parent's job (no outer margin). `tone` colours the
 * stripe, icon and action: `warning` (the default) for limits, `info` for neutral news,
 * `success` for something done, `danger` for something that failed or cannot be undone. Let the
 * words carry the meaning too; never rely on the colour alone. `dismissible` adds a × that only
 * calls `onDismiss`: the parent removes the notice and remembers that it did.
 */
export function EcoNotice({
	title,
	text,
	tone = "warning",
	icon,
	action,
	dismissible = false,
	dismissLabel = "Dismiss",
	onAction,
	onDismiss,
	children,
	className,
	...rest
}: EcoNoticeProps) {
	const iconName = icon ?? ICONS[tone] ?? ICONS.warning;
	const hasBody = !!text || children != null;
	return (
		<div className={cx("notice", { [`notice--${tone}`]: tone !== "warning" }, className)} role="status" {...rest}>
			<EcoIcon name={iconName} className="notice__i" />
			<p className="notice__b">
				{title && <b>{title}</b>}
				{title && hasBody ? " " : ""}
				{children ?? text}
			</p>
			{hasNode(action) && (
				<span className="notice__a">
					{isText(action) ? (
						<button className="link link--ul" type="button" onClick={() => onAction?.()}>
							{action}
						</button>
					) : (
						action
					)}
				</span>
			)}
			{dismissible && (
				<button className="iconbtn iconbtn--sm notice__x" type="button" aria-label={dismissLabel} onClick={() => onDismiss?.()}>
					<i className="ri-close-line" aria-hidden="true"></i>
				</button>
			)}
		</div>
	);
}
