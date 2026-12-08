import { useEffect, useRef, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";
import { useWatch } from "../../internal/layout-watch";
import { useScrollable } from "../../internal/useScrollable";
import { EcoIcon } from "../general/EcoIcon";
import type { StatusTone } from "../../types";
import type { ThreadDay, ThreadItem, ThreadMessage } from "./types";

export interface EcoThreadProps extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "onClose"> {
	/** The other party's name in the header. */
	name: string;
	/** Their role and organisation (`th__h`). */
	hint?: string;
	/** Their initials; derived from `name` when omitted. */
	initials?: string;
	/** Your initials on your bubbles. */
	myInitials?: string;
	/** Messages and day dividers, oldest first. */
	messages?: ThreadItem[];
	/**
	 * Status badge in the bar under the header: a string is the badge's text (in `statusTone`);
	 * any other node replaces the badge.
	 */
	status?: ReactNode;
	statusTone?: StatusTone;
	/** Muted text at the end of the status bar ("Last reply 2h ago"). */
	last?: string;
	/** Every message in one column with a name label (narrow panes). */
	stacked?: boolean;
	/** Your bubbles in the accent tint with dark ink instead of a solid fill. */
	tint?: boolean;
	/** Hide avatars. */
	noAvatars?: boolean;
	/** A timestamp on every message, not just the last of a burst. */
	stamps?: boolean;
	/** Composer placeholder; defaults to "Message <first name>". */
	placeholder?: string;
	/**
	 * The header controls: `true` (default) shows the record-details and close buttons, `false`
	 * none, and a node replaces them.
	 */
	actions?: ReactNode;
	/** Height of the pane, e.g. "640px". Omit to size to the parent. */
	height?: string;
	/** The composer's draft (controlled; v-model:draft). */
	draft?: string;
	defaultDraft?: string;
	onDraftChange?: (draft: string) => void;
	/** Send was pressed (or Enter typed) with a non-empty draft; the draft then clears. */
	onSend?: (text: string) => void;
	/** The attach button was pressed. */
	onAttach?: () => void;
	/** The record-details button was pressed. */
	onDetails?: () => void;
	/** The close button was pressed. */
	onClose?: () => void;
	/** Replaces the message box (`chatbox`). */
	composer?: ReactNode;
	/** Replaces the rendered messages inside `chat`. */
	children?: ReactNode;
}

const initialsOf = (n: string) =>
	n
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((w) => w.charAt(0).toUpperCase())
		.join("");

const isDay = (i: ThreadItem): i is ThreadDay => "day" in i;

/**
 * Thread — a chat-style conversation in the detail pane. The other party sits on the left in
 * the sunken surface, you on the right in the accent: the side does the work, so nobody has
 * to read a label to know who spoke. Consecutive messages from one side group into a burst
 * with one timestamp and one avatar. The message box is attach, one growing textarea and a
 * round send that is enabled only when there is text.
 *
 * It renders its own `.split.is-open` wrapper, which is what makes the detail pane visible.
 */
export function EcoThread({
	name,
	hint,
	initials,
	myInitials = "Me",
	messages = [],
	status,
	statusTone = "neutral",
	last,
	stacked,
	tint,
	noAvatars,
	stamps,
	placeholder,
	actions = true,
	height,
	draft: draftProp,
	defaultDraft = "",
	onDraftChange,
	onSend,
	onAttach,
	onDetails,
	onClose,
	composer,
	className,
	style,
	children,
	...rest
}: EcoThreadProps) {
	const [draft, setDraft] = useControllableState(draftProp, defaultDraft, onDraftChange);
	const theirInitials = initials ?? initialsOf(name);
	const firstName = name.split(/\s+/)[0] ?? name;
	const ph = placeholder ?? `Message ${firstName}`;

	const scrollEl = useRef<HTMLDivElement | null>(null);
	/* While the messages scroll, the list is a tab stop, so the arrow keys can scroll it. */
	const scrollable = useScrollable(scrollEl);
	const input = useRef<HTMLTextAreaElement | null>(null);
	const growNext = useRef(false);

	// Keep the newest message in view.
	useWatch(messages.length, () => {
		if (scrollEl.current) scrollEl.current.scrollTop = scrollEl.current.scrollHeight;
	});

	const grow = () => {
		const el = input.current;
		if (!el) return;
		el.style.height = "auto";
		el.style.height = `${el.scrollHeight}px`;
	};
	useEffect(() => {
		if (!growNext.current) return;
		growNext.current = false;
		grow();
	}, [draft]);

	const send = () => {
		const text = draft.trim();
		if (!text) return;
		onSend?.(text);
		growNext.current = true;
		setDraft("");
	};

	const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
		if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
			e.preventDefault();
			send();
		}
	};

	const rows = messages.map((item, i) => {
		if (isDay(item)) return <span key={`d${i}`} className="chat__day">{item.day}</span>;
		const m = item as ThreadMessage;
		const sameSide = (o: ThreadItem | undefined) => !!o && !isDay(o) && !!o.mine === !!m.mine;
		const cls = { "bubble--me": !!m.mine, "bubble--cont": sameSide(messages[i - 1]), "bubble--last": !sameSide(messages[i + 1]) };
		return (
			<article key={m.id ?? `m${i}`} className={cx("bubble", cls)}>
				<span className="avatar avatar--sm" aria-hidden="true">
					{m.initials ?? (m.mine ? myInitials : theirInitials)}
				</span>
				<div className="bubble__b">
					<p className="bubble__t">{m.text}</p>
					<p className="bubble__meta">
						<span className="bubble__who">{m.who ?? (m.mine ? "You" : firstName)}</span>
						{m.time && <span>{m.time}</span>}
					</p>
				</div>
			</article>
		);
	});

	const statusText = typeof status === "string" || typeof status === "number";

	return (
		<div className={cx("split", "is-open", className)} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", height, ...style }} {...rest}>
			<section className="detail" aria-label="Conversation">
				<div className="detail__in">
					<div className="th__head">
						<span className="avatar" aria-hidden="true">
							{theirInitials}
						</span>
						<div className="th__b">
							<p className="th__n">
								<span>{name}</span>
							</p>
							{hint && <p className="th__h">{hint}</p>}
						</div>
						<div className="th__acts">
							{actions === true ? (
								<>
									<button className="iconbtn iconbtn--sm" type="button" data-tip="Record details" aria-label="Record details" onClick={() => onDetails?.()}>
										<EcoIcon name="user-line" />
									</button>
									<button className="iconbtn iconbtn--sm" type="button" data-tip="Close" aria-label="Close conversation" onClick={() => onClose?.()}>
										<EcoIcon name="close-line" />
									</button>
								</>
							) : (
								actions
							)}
						</div>
					</div>
					{(status || last) && (
						<div className="th__bar">
							{statusText ? (
								<span className={cx("badge", `badge--${statusTone}`)}>
									<span className="badge__dot" aria-hidden="true"></span>
									{status}
								</span>
							) : (
								status
							)}
							{last && <span className="thread__last">{last}</span>}
						</div>
					)}
					<div
						ref={scrollEl}
						className="th__scroll"
						style={{ padding: 0 }}
						tabIndex={scrollable ? 0 : undefined}
						role={scrollable ? "group" : undefined}
						aria-label={scrollable ? "Messages" : undefined}
					>
						<div className={cx("chat", { "chat--stacked": stacked, "chat--tint": tint, "chat--noav": noAvatars, "chat--stamps": stamps })}>
							{children ?? rows}
						</div>
					</div>
					{composer ?? (
						<div className="chatbox">
							<button
								className="iconbtn iconbtn--sm"
								type="button"
								data-tip="Attach a file"
								aria-label="Attach a file"
								style={{ marginBottom: "2px" }}
								onClick={() => onAttach?.()}
							>
								<EcoIcon name="attachment-2" />
							</button>
							<textarea
								ref={input}
								className="chatbox__in"
								rows={1}
								aria-label={ph}
								placeholder={ph}
								value={draft}
								onChange={(e) => {
									setDraft(e.target.value);
									grow();
								}}
								onKeyDown={onKey}
							></textarea>
							<button className="chatbox__send" type="button" aria-label="Send" disabled={!draft.trim()} onClick={send}>
								<EcoIcon name="send-plane-2-fill" />
							</button>
						</div>
					)}
				</div>
			</section>
		</div>
	);
}
