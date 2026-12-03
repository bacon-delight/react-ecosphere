import { useEffect, useState, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { nextFrame } from "../../internal/overlay";
import { hasNode, isText } from "../../internal/feedback-node";
import { EcoIcon } from "../general/EcoIcon";
import type { IconName } from "../../types";
import type { EcoToastTone } from "./types";

export interface EcoToastProps extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> {
	title: string;
	/** The line under the title; `children` override it. */
	description?: string;
	/** `accent` (no modifier) is the default rule for progress. */
	tone?: EcoToastTone;
	/** Override the tone's fixed icon (normally leave it). */
	icon?: IconName;
	/**
	 * The action: a label renders the action link (calls `onAction`); any other node replaces the
	 * link (the `#action` slot).
	 */
	action?: ReactNode;
	dismissible?: boolean;
	/** Set while the toast plays its exit transition (drops `is-in`). */
	leaving?: boolean;
	dismissLabel?: string;
	/**
	 * Announce itself as a `role="status"` live region. `EcoToaster` turns this off: its list is
	 * the live region, because one inserted together with its text is often not read out.
	 */
	live?: boolean;
	/** The × was pressed. */
	onDismiss?: () => void;
	/** The action link was pressed. */
	onAction?: () => void;
	/** Replaces `description` (the default slot). */
	children?: ReactNode;
}

/** The brand book's fixed pairings. */
const ICONS: Record<EcoToastTone, IconName> = {
	success: "checkbox-circle-line",
	warning: "error-warning-line",
	danger: "close-circle-line",
	info: "information-line",
	accent: "loop-right-line",
};

/**
 * Toast — a title you can read in half a second, plus an optional line that says what it means.
 * The type carries the status through the left rule and a fixed icon; the surface stays white.
 * Title is a fact ("Rotation failed"); the description says what did not happen and what to do.
 * One action at most — a toast that needs two decisions needs to be a Dialog.
 * Usually rendered by `EcoToaster` from `useToast()`; usable on its own too.
 */
export function EcoToast({
	title,
	description,
	tone = "accent",
	icon,
	action,
	dismissible = true,
	leaving = false,
	dismissLabel = "Dismiss",
	live = true,
	onDismiss,
	onAction,
	children,
	className,
	...rest
}: EcoToastProps) {
	const [entered, setEntered] = useState(false);
	useEffect(() => {
		let live = true;
		nextFrame(() => {
			if (live) setEntered(true);
		});
		return () => {
			live = false;
		};
	}, []);

	const classes = cx("toast", { "is-in": entered && !leaving, [`toast--${tone}`]: tone !== "accent" }, className);
	const body = children ?? description;

	return (
		<div className={classes} role={live ? "status" : undefined} {...rest}>
			<EcoIcon name={icon ?? ICONS[tone]} className="toast__ico" />
			<div className="toast__b">
				<p className="toast__t">{title}</p>
				{hasNode(body) && <p className="toast__d">{body}</p>}
				{hasNode(action) && (
					<div className="toast__act">
						{isText(action) ? (
							<button className="link link--ul" type="button" onClick={() => onAction?.()}>
								{action}
							</button>
						) : (
							action
						)}
					</div>
				)}
			</div>
			{dismissible && (
				<button className="iconbtn iconbtn--sm toast__x" type="button" aria-label={dismissLabel} onClick={() => onDismiss?.()}>
					<i className="ri-close-line" aria-hidden="true"></i>
				</button>
			)}
		</div>
	);
}
