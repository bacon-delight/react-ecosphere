import { forwardRef, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";

export interface EcoComposerProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "children" | "placeholder"> {
	placeholder?: string;
	/** Accessible name of the textarea. */
	label?: string;
	sendLabel?: string;
	attachLabel?: string;
	scheduleLabel?: string;
	/** Show the attach button. */
	attachable?: boolean;
	/** Show the schedule chevron (`split-btn__c`). */
	schedulable?: boolean;
	/** The schedule menu is open (`aria-expanded`). */
	scheduleOpen?: boolean;
	/** Scheduled send time, e.g. "Sends tomorrow at 09:00". */
	when?: string;
	disabled?: boolean;
	/** Empty the box after `onSend`. */
	clearOnSend?: boolean;
	/** Above the textarea, e.g. the message being replied to (`#top`). */
	top?: ReactNode;
	/** Extra tools at the start of the toolbar (`#tools`). */
	tools?: ReactNode;
	/** After the send button, e.g. the schedule menu (`#schedule`). */
	schedule?: ReactNode;
	/** The draft (controlled; v-model). */
	value?: string;
	/** Initial draft when uncontrolled. */
	defaultValue?: string;
	/** The draft changed (receives the value, not the event). */
	onChange?: (value: string) => void;
	/** Send (or Ctrl/⌘+Enter) with a non-empty draft. */
	onSend?: (text: string) => void;
	/** The attach button was pressed. */
	onAttach?: () => void;
	/** The schedule chevron was pressed; open your menu. */
	onSchedule?: () => void;
}

/**
 * Composer — the reply box: a `comp__in` textarea over a toolbar with attach and a split send.
 * Send stays disabled until there is something to send; Ctrl/⌘+Enter sends. The chevron beside
 * Send asks to schedule it (`onSchedule`), and `when` shows the scheduled time in `cwhen`.
 * The ref goes to the `<textarea>`.
 */
export const EcoComposer = forwardRef<HTMLTextAreaElement, EcoComposerProps>(function EcoComposer(
	{
		placeholder = "Write your reply",
		label = "Your reply",
		sendLabel = "Send",
		attachLabel = "Attach a file",
		scheduleLabel = "Schedule send",
		attachable = true,
		schedulable = true,
		scheduleOpen,
		when,
		disabled,
		clearOnSend = true,
		top,
		tools,
		schedule,
		value,
		defaultValue = "",
		onChange,
		onSend,
		onAttach,
		onSchedule,
		className,
		...rest
	},
	ref,
) {
	const [model, setModel] = useControllableState(value, defaultValue, onChange);
	const empty = !model.trim();

	function send() {
		if (empty || disabled) return;
		onSend?.(model);
		if (clearOnSend) setModel("");
	}

	function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
		if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
			e.preventDefault();
			send();
		}
	}

	return (
		<div className={cx("comp", className)} {...rest}>
			{top}
			<textarea
				ref={ref}
				value={model}
				onChange={(e) => setModel(e.target.value)}
				className="comp__in"
				aria-label={label}
				placeholder={placeholder}
				disabled={disabled}
				onKeyDown={onKey}
			></textarea>
			<div className="comp__bar">
				{tools}
				{attachable && (
					<button className="iconbtn iconbtn--sm" type="button" data-tip={attachLabel} aria-label={attachLabel} disabled={disabled} onClick={() => onAttach?.()}>
						<i className="ri-attachment-2" aria-hidden="true"></i>
					</button>
				)}
				<div className="cwhen" hidden={!when}>
					{when}
				</div>
				<div className="split-btn">
					<button className="btn btn--primary btn--sm" type="button" disabled={disabled || empty} onClick={send}>
						<i className="ri-send-plane-line" aria-hidden="true"></i>
						{sendLabel}
					</button>
					{schedulable && (
						<button
							className="split-btn__c"
							type="button"
							data-tip={scheduleLabel}
							aria-label={scheduleLabel}
							aria-haspopup="menu"
							aria-expanded={scheduleOpen ? "true" : "false"}
							disabled={disabled || empty}
							onClick={() => onSchedule?.()}
						>
							<i className="ri-arrow-down-s-line" aria-hidden="true"></i>
						</button>
					)}
				</div>
				{schedule}
			</div>
		</div>
	);
});
