import { Fragment, useRef, useState, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { Portal } from "../../internal/Portal";
import { useModalOverlay } from "../../internal/overlay";
import { useControllableState } from "../../internal/useControllableState";
import { hasNode } from "../../internal/feedback-node";
import { valueRef } from "../../internal/feedback-value";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoSpinner } from "./EcoSpinner";
import type { EcoComposeFormat } from "./types";

/** What `onSend` receives: the draft's fields. */
export interface EcoComposeMessage {
	to: string;
	cc: string;
	bcc: string;
	subject: string;
	body: string;
}

export interface EcoComposeModalProps {
	title?: string;
	toPlaceholder?: string;
	subjectPlaceholder?: string;
	bodyPlaceholder?: string;
	sendLabel?: string;
	/** Show the schedule-send chevron beside Send (calls `onSchedule`). */
	schedulable?: boolean;
	/** Scheduled time shown in the footer (`cwhen`), e.g. "Tomorrow, 09:00". */
	when?: string;
	/** Allow sending even when To or the message is empty. */
	sendEnabled?: boolean;
	/**
	 * The send is running: Send shows a spinner (`aria-busy`, clicks ignored), the schedule
	 * chevron is held, and ×, Discard and Escape do nothing. Close the window yourself when it
	 * succeeds; clear the flag on failure so the draft stays and the user can retry.
	 */
	sendLoading?: boolean;
	/** Close on a scrim click (default false: a draft is not thrown away by a stray click). */
	dismissible?: boolean;
	/** Whether the window is open (controlled; v-model:open). */
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	/** The To field (controlled; v-model:to). */
	to?: string;
	defaultTo?: string;
	onToChange?: (to: string) => void;
	/** The Cc field (controlled; v-model:cc). */
	cc?: string;
	defaultCc?: string;
	onCcChange?: (cc: string) => void;
	/** The Bcc field (controlled; v-model:bcc). */
	bcc?: string;
	defaultBcc?: string;
	onBccChange?: (bcc: string) => void;
	/** The Subject field (controlled; v-model:subject). */
	subject?: string;
	defaultSubject?: string;
	onSubjectChange?: (subject: string) => void;
	/** The message (controlled; v-model:body). */
	body?: string;
	defaultBody?: string;
	onBodyChange?: (body: string) => void;
	/** Send was pressed with a sendable draft. */
	onSend?: (message: EcoComposeMessage) => void;
	/** The schedule chevron was pressed. */
	onSchedule?: () => void;
	/** The attach button was pressed. */
	onAttach?: () => void;
	/** Discard was pressed (the window then closes). */
	onDiscard?: () => void;
	/** A formatting-bar button was pressed. */
	onFormat?: (kind: EcoComposeFormat) => void;
	/** Closed by any route. */
	onClose?: () => void;
	/** Replaces the To input, e.g. with a recipient picker (the `#to` slot). */
	toField?: ReactNode;
	/** Record context in the `crail` side panel (the `#rail` slot; adds `has-rail`). */
	rail?: ReactNode;
}

const FORMATS: { k: EcoComposeFormat; icon: string; label: string; sep?: boolean }[] = [
	{ k: "b", icon: "ri-bold", label: "Bold" },
	{ k: "i", icon: "ri-italic", label: "Italic" },
	{ k: "u", icon: "ri-underline", label: "Underline", sep: true },
	{ k: "ul", icon: "ri-list-unordered", label: "Bulleted list" },
	{ k: "ol", icon: "ri-list-ordered", label: "Numbered list" },
	{ k: "quote", icon: "ri-quote-text", label: "Quote", sep: true },
	{ k: "link", icon: "ri-link", label: "Insert link" },
	{ k: "clear", icon: "ri-format-clear", label: "Clear formatting" },
];

/**
 * ComposeModal — the centred new-message window for long-form composition: To (with Cc and
 * Bcc on demand), Subject, the message, a formatting bar, and a footer with Send (and an
 * optional schedule split), attach and discard. Put record context in `rail`.
 * Use Dialog for short decisions and Drawer for a record read beside the list.
 * While the message goes out, set `sendLoading`: Send shows its spinner and the window stays
 * open (×, Discard and Escape do nothing) until you close it or clear the flag.
 */
export function EcoComposeModal({
	title = "New message",
	toPlaceholder = "Search your directory, or type an address",
	subjectPlaceholder = "What is this about?",
	bodyPlaceholder = "Write your message",
	sendLabel = "Send",
	schedulable = true,
	when,
	sendEnabled = false,
	sendLoading = false,
	dismissible = false,
	open: openProp,
	defaultOpen = false,
	onOpenChange,
	to: toProp,
	defaultTo = "",
	onToChange,
	cc: ccProp,
	defaultCc = "",
	onCcChange,
	bcc: bccProp,
	defaultBcc = "",
	onBccChange,
	subject: subjectProp,
	defaultSubject = "",
	onSubjectChange,
	body: bodyProp,
	defaultBody = "",
	onBodyChange,
	onSend,
	onSchedule,
	onAttach,
	onDiscard,
	onFormat,
	onClose,
	toField,
	rail,
}: EcoComposeModalProps) {
	const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
	const [to, setTo] = useControllableState(toProp, defaultTo, onToChange);
	const [cc, setCc] = useControllableState(ccProp, defaultCc, onCcChange);
	const [bcc, setBcc] = useControllableState(bccProp, defaultBcc, onBccChange);
	const [subject, setSubject] = useControllableState(subjectProp, defaultSubject, onSubjectChange);
	const [body, setBody] = useControllableState(bodyProp, defaultBody, onBodyChange);

	const panel = useRef<HTMLDivElement>(null);
	const titleId = useEcoId("cmodal-t");
	const [showCc, setShowCc] = useState(false);
	const [showBcc, setShowBcc] = useState(false);
	const [showFmt, setShowFmt] = useState(false);

	const canSend = sendEnabled || (to.trim() !== "" && (body.trim() !== "" || subject.trim() !== ""));

	/* Every user route out (×, Discard, Escape, scrim) is held while the send runs. */
	const close = () => {
		if (sendLoading) return;
		setOpen(false);
		onClose?.();
	};
	const send = () => {
		if (!canSend || sendLoading) return;
		onSend?.({ to, cc, bcc, subject, body });
	};
	const schedule = () => {
		if (!sendLoading) onSchedule?.();
	};
	const discard = () => {
		if (sendLoading) return;
		onDiscard?.();
		close();
	};

	const { rendered, shown } = useModalOverlay(open, panel, { onEscape: close, skipInitial: ".cmodal__x" });
	const hasRail = hasNode(rail);

	return (
		<Portal>
			{rendered && (
				<>
					<div className={cx("cscrim", { "is-open": shown })} onClick={() => dismissible && close()}></div>
					<div
						ref={panel}
						className={cx("cmodal", { "is-open": shown, "has-rail": hasRail })}
						role="dialog"
						aria-modal="true"
						aria-labelledby={titleId}
						tabIndex={-1}
					>
						<div className="cbody">
							<div className="cmodal__h">
								<h2 id={titleId} className="cmodal__t">
									{title}
								</h2>
								<button className="iconbtn iconbtn--sm cmodal__x" type="button" aria-label="Close compose" disabled={sendLoading} onClick={close}>
									<i className="ri-close-line" aria-hidden="true"></i>
								</button>
							</div>

							<div className="cfield">
								<span className="cfield__l">To</span>
								<div className="cfield__slot">
									{toField ?? (
										<input
											ref={valueRef(to)}
											className="cfield__in"
											type="text"
											autoComplete="off"
											placeholder={toPlaceholder}
											aria-label="To"
											onChange={(e) => setTo(e.target.value)}
										/>
									)}
								</div>
								<div className="cfield__a">
									<button className="cc" type="button" aria-pressed={showCc ? "true" : "false"} onClick={() => setShowCc(!showCc)}>
										Cc
									</button>
									<button className="cc" type="button" aria-pressed={showBcc ? "true" : "false"} onClick={() => setShowBcc(!showBcc)}>
										Bcc
									</button>
								</div>
							</div>
							<div className="cfield" hidden={!showCc}>
								<span className="cfield__l">Cc</span>
								<input ref={valueRef(cc)} className="cfield__in" type="text" autoComplete="off" aria-label="Cc" onChange={(e) => setCc(e.target.value)} />
							</div>
							<div className="cfield" hidden={!showBcc}>
								<span className="cfield__l">Bcc</span>
								<input ref={valueRef(bcc)} className="cfield__in" type="text" autoComplete="off" aria-label="Bcc" onChange={(e) => setBcc(e.target.value)} />
							</div>
							<div className="cfield cfield--subj">
								<span className="cfield__l">Subject</span>
								<input
									ref={valueRef(subject)}
									className="cfield__in"
									type="text"
									autoComplete="off"
									placeholder={subjectPlaceholder}
									aria-label="Subject"
									onChange={(e) => setSubject(e.target.value)}
								/>
							</div>

							<div className="cwrite">
								<textarea ref={valueRef(body)} className="cwrite__in" aria-label="Message" placeholder={bodyPlaceholder} onChange={(e) => setBody(e.target.value)}></textarea>
							</div>

							<div className="fmt" hidden={!showFmt} role="toolbar" aria-label="Formatting">
								{FORMATS.map((f) => (
									<Fragment key={f.k}>
										<button className="iconbtn" type="button" aria-label={f.label} title={f.label} onClick={() => onFormat?.(f.k)}>
											<i className={f.icon} aria-hidden="true"></i>
										</button>
										{f.sep && <span className="fmt__sep" aria-hidden="true"></span>}
									</Fragment>
								))}
							</div>

							<div className="cfoot">
								<div className="split-btn">
									<button
										className={cx("btn btn--primary btn--sm", { "is-loading": sendLoading && canSend })}
										type="button"
										disabled={!canSend}
										aria-busy={sendLoading ? "true" : undefined}
										aria-disabled={sendLoading && canSend ? "true" : undefined}
										onClick={send}
									>
										{sendLoading ? <EcoSpinner label="" /> : <i className="ri-send-plane-line" aria-hidden="true"></i>}
										<span>{sendLabel}</span>
									</button>
									{schedulable && (
										<button
											className="split-btn__c"
											type="button"
											aria-label="Schedule send"
											aria-haspopup="menu"
											aria-expanded="false"
											disabled={!canSend}
											aria-disabled={sendLoading && canSend ? "true" : undefined}
											onClick={schedule}
										>
											<i className="ri-arrow-down-s-line" aria-hidden="true"></i>
										</button>
									)}
								</div>
								<button
									className="iconbtn iconbtn--sm"
									type="button"
									aria-label="Formatting options"
									title="Formatting"
									aria-pressed={showFmt ? "true" : "false"}
									onClick={() => setShowFmt(!showFmt)}
								>
									<i className="ri-font-size" aria-hidden="true"></i>
								</button>
								<button className="iconbtn iconbtn--sm" type="button" aria-label="Attach a file" title="Attach a file" onClick={() => onAttach?.()}>
									<i className="ri-attachment-2" aria-hidden="true"></i>
								</button>
								<div className="cwhen" hidden={!when}>
									{when}
								</div>
								<div className="cfoot__sp"></div>
								<button className="iconbtn iconbtn--sm" type="button" aria-label="Discard request" title="Discard request" disabled={sendLoading} onClick={discard}>
									<i className="ri-delete-bin-line" aria-hidden="true"></i>
								</button>
							</div>
						</div>

						{hasRail && (
							<aside className="crail" aria-label="About this record">
								<div className="crail__scroll">
									<div className="crail__in">{rail}</div>
								</div>
							</aside>
						)}
					</div>
				</>
			)}
		</Portal>
	);
}
