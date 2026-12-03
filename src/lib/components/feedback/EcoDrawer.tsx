import { useRef, type CSSProperties, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { Portal } from "../../internal/Portal";
import { useModalOverlay } from "../../internal/overlay";
import { useControllableState } from "../../internal/useControllableState";
import { hasNode } from "../../internal/feedback-node";
import { useEcoId } from "../../hooks/useEcoId";

/** What a function child of `EcoDrawer` receives. */
export interface EcoDrawerScope {
	/** Close the drawer (calls `onClose`). */
	close: () => void;
}

export interface EcoDrawerProps {
	/** The title (`drawer__t`); it labels the dialog. Text, or a node. */
	title: ReactNode;
	/** Short figure beside the title (`note`), e.g. "6 people". */
	note?: ReactNode;
	/** Close on a scrim click (default true). */
	dismissible?: boolean;
	closeLabel?: string;
	/**
	 * Panel width: a number of px or any CSS length (`"40rem"`). Set through `--drawer-w`, so it
	 * never exceeds the viewport and screens below 1024px still get the full-width drawer.
	 * Default `min(64vw, 900px)`.
	 */
	width?: number | string;
	/** Whether the drawer is open (controlled; v-model:open). */
	open?: boolean;
	/** Initial open state when uncontrolled. */
	defaultOpen?: boolean;
	/** The open state changed (Escape, ×, the scrim). */
	onOpenChange?: (open: boolean) => void;
	/** Closed by any route. */
	onClose?: () => void;
	/** Extra head controls before the × button (the `#actions` slot). */
	actions?: ReactNode;
	/** The body (`drawer__body`), or a function of `{ close }`. */
	children?: ReactNode | ((scope: EcoDrawerScope) => ReactNode);
}

/**
 * Drawer — a right-side panel for a record or a queue you read beside the list rather than
 * instead of it ("Reminders due"). Modal: Escape and the scrim close it, focus stays inside
 * while it is open and returns to the control that opened it. Leave `width` unset unless the
 * content has a natural width (a short form is narrower, a record with a wide table wider);
 * below 1024px the drawer spans the screen whatever `width` says.
 */
export function EcoDrawer({
	title,
	note,
	dismissible = true,
	closeLabel = "Close",
	width,
	open: openProp,
	defaultOpen = false,
	onOpenChange,
	onClose,
	actions,
	children,
}: EcoDrawerProps) {
	const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
	const panel = useRef<HTMLElement>(null);
	const titleId = useEcoId("drawer-t");

	const panelStyle =
		width === undefined || width === null || width === ""
			? undefined
			: ({ "--drawer-w": typeof width === "number" ? `${width}px` : width } as CSSProperties);

	const close = () => {
		setOpen(false);
		onClose?.();
	};

	const { rendered, shown } = useModalOverlay(open, panel, { onEscape: close, skipInitial: ".drawer__head .iconbtn" });

	return (
		<Portal>
			{rendered && (
				<>
					<div className={cx("scrim scrim--drawer", { "is-open": shown })} onClick={() => dismissible && close()}></div>
					<aside
						ref={panel}
						className={cx("drawer", { "is-open": shown })}
						style={panelStyle}
						role="dialog"
						aria-modal="true"
						aria-labelledby={titleId}
						tabIndex={-1}
					>
						<div className="drawer__head">
							<h2 id={titleId} className="drawer__t">
								{title}
							</h2>
							{hasNode(note) && <span className="note">{note}</span>}
							<span style={{ flex: 1 }}></span>
							{actions}
							<button className="iconbtn" type="button" aria-label={closeLabel} onClick={close}>
								<i className="ri-close-line" aria-hidden="true"></i>
							</button>
						</div>
						<div className="drawer__body">{typeof children === "function" ? children({ close }) : children}</div>
					</aside>
				</>
			)}
		</Portal>
	);
}
