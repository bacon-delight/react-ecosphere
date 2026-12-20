import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { Portal } from "../../internal/Portal";
import { useModalOverlay } from "../../internal/overlay";
import { useControllableState } from "../../internal/useControllableState";
import { hasNode } from "../../internal/feedback-node";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoButton } from "../actions/EcoButton";

/** What `renderFooter` receives: the dialog's own close and cancel routes. */
export interface EcoDialogFooterScope {
	/** Close the dialog (calls `onClose`). Held while `confirmLoading`. */
	close: () => void;
	/** Call `onCancel`, then close. Held while `confirmLoading`. */
	cancel: () => void;
}

export interface EcoDialogProps {
	/** The title (`dlg__t`); it labels the dialog. Text, or a node. */
	title: ReactNode;
	/** One line of what the dialog is for (`dlg__s`). For a destructive dialog: what is lost. */
	subtitle?: ReactNode;
	/** The commit button becomes `btn--danger`. */
	danger?: boolean;
	/**
	 * The dialog interrupts to ask for a decision, like a confirmation (`role="alertdialog"`).
	 * Screen readers then read the subtitle with the title as soon as it opens.
	 */
	alert?: boolean;
	/** 720px panel for a two-column form (`dlg--wide`). */
	wide?: boolean;
	/** Commit button label. Omit to render no default footer buttons. */
	confirmLabel?: string;
	cancelLabel?: string;
	confirmDisabled?: boolean;
	/**
	 * The commit is running: the commit button shows `loading` (spinner, `aria-busy`, clicks
	 * ignored), Cancel and × are disabled, and Escape and the scrim do nothing. Set `open` to
	 * false yourself when it succeeds; clear the flag on failure so the user can retry or cancel.
	 */
	confirmLoading?: boolean;
	/** Left-hand footer note (`dlg__n`), e.g. "* Required". Without it the footer uses `dlg__f--end`. */
	note?: ReactNode;
	/** Close on a scrim click (default true). */
	dismissible?: boolean;
	/**
	 * Offer the implicit ways out: the × button, Escape and the scrim (default true). Set false for
	 * a dialog that must be answered; only the footer's buttons (Cancel, `close` from `renderFooter`) close it.
	 */
	closable?: boolean;
	closeLabel?: string;
	/** Whether the dialog is open (controlled; v-model:open). */
	open?: boolean;
	/** Initial open state when uncontrolled. */
	defaultOpen?: boolean;
	/** The open state changed (Escape, ×, the scrim, Cancel). */
	onOpenChange?: (open: boolean) => void;
	/** The commit button was pressed. */
	onConfirm?: () => void;
	/** Cancel was pressed. */
	onCancel?: () => void;
	/** Closed by any route. */
	onClose?: () => void;
	/** The body (`dlg__body`). */
	children?: ReactNode;
	/** Replaces the footer's buttons (the `#footer` slot). */
	renderFooter?: (scope: EcoDialogFooterScope) => ReactNode;
}

/**
 * Dialog — the centred modal: a title with one line of what it is for, a scrolling body,
 * and a footer whose last button commits. Name the consequence on the commit button
 * ("Add destination", "Delete destination"), never "OK". A destructive dialog puts
 * `btn--danger` in that position and its subtitle says what is lost.
 * While the commit runs, set `confirmLoading`: the commit button shows its spinner and the dialog
 * stays put (Cancel, ×, Escape and the scrim do nothing) until you close it or clear the flag.
 * A dialog that must be answered (a consent gate, a required step) sets `closable` to false: no ×,
 * and Escape and the scrim do nothing, so only the footer's own buttons close it.
 */
export function EcoDialog({
	title,
	subtitle,
	danger = false,
	alert = false,
	wide = false,
	confirmLabel,
	cancelLabel = "Cancel",
	confirmDisabled = false,
	confirmLoading = false,
	note,
	dismissible = true,
	closable = true,
	closeLabel = "Close",
	open: openProp,
	defaultOpen = false,
	onOpenChange,
	onConfirm,
	onCancel,
	onClose,
	children,
	renderFooter,
}: EcoDialogProps) {
	const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
	const panel = useRef<HTMLDivElement>(null);
	const titleId = useEcoId("dlg-t");
	/* The subtitle describes the dialog, so it is read with the title rather than only when reached. */
	const subtitleId = useEcoId("dlg-s");
	const hasSubtitle = hasNode(subtitle);

	/* Every user route out (×, Escape, scrim, Cancel) is held while the commit runs. */
	const close = () => {
		if (confirmLoading) return;
		setOpen(false);
		onClose?.();
	};
	/* The implicit routes out (×, Escape, scrim) are offered only while the dialog is closable. */
	const dismiss = () => {
		if (closable) close();
	};
	const cancel = () => {
		if (confirmLoading) return;
		onCancel?.();
		close();
	};
	const confirm = () => {
		if (confirmLoading || confirmDisabled) return;
		onConfirm?.();
	};

	/* Once the body scrolls, the header takes a divider so scrolled content never reads as running under the title. */
	const [scrolled, setScrolled] = useState(false);
	useEffect(() => {
		if (open) setScrolled(false);
	}, [open]);

	const { rendered, shown } = useModalOverlay(open, panel, { onEscape: dismiss, skipInitial: ".dlg__x" });

	const hasNote = hasNode(note);
	const hasFooter = !!renderFooter || !!confirmLabel;

	return (
		<Portal>
			{rendered && (
				<>
					<div className={cx("dlgscrim", { "is-open": shown })} onClick={() => dismissible && dismiss()}></div>
					<div
						ref={panel}
						className={cx("dlg", { "is-open": shown, "dlg--wide": wide })}
						role={alert ? "alertdialog" : "dialog"}
						aria-modal="true"
						aria-labelledby={titleId}
						aria-describedby={hasSubtitle ? subtitleId : undefined}
						tabIndex={-1}
					>
						<div className={cx("dlg__h", { "is-scrolled": scrolled })}>
							<h2 id={titleId} className="dlg__t">
								{title}
							</h2>
							{hasSubtitle && (
								<p id={subtitleId} className="dlg__s">
									{subtitle}
								</p>
							)}
							{closable && (
								<button className="iconbtn iconbtn--sm dlg__x" type="button" aria-label={closeLabel} disabled={confirmLoading} onClick={close}>
									<i className="ri-close-line" aria-hidden="true"></i>
								</button>
							)}
						</div>
						{children != null && (
							<div className="dlg__body" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 0)}>
								{children}
							</div>
						)}
						{hasFooter && (
							<div className={cx("dlg__f", { "dlg__f--end": !hasNote && !renderFooter })}>
								{hasNote && <p className="dlg__n">{note}</p>}
								{renderFooter ? (
									renderFooter({ close, cancel })
								) : (
									<>
										<EcoButton variant="tertiary" size="sm" disabled={confirmLoading} onClick={cancel}>
											{cancelLabel}
										</EcoButton>
										<EcoButton variant={danger ? "danger" : "primary"} size="sm" disabled={confirmDisabled} loading={confirmLoading} onClick={confirm}>
											{confirmLabel}
										</EcoButton>
									</>
								)}
							</div>
						)}
					</div>
				</>
			)}
		</Portal>
	);
}
