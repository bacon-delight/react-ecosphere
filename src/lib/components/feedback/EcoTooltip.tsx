import { useCallback, useEffect, useRef, useState, type FocusEvent, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { hasNode } from "../../internal/feedback-node";
import { useEcoId } from "../../hooks/useEcoId";
import type { EcoTooltipPlacement } from "./types";

export interface EcoTooltipProps extends Omit<HTMLAttributes<HTMLSpanElement>, "content" | "children"> {
	/** The tooltip text: a few words, no full stop ("Copy link"). `content` overrides it. */
	text?: string;
	/** Side of the trigger the bubble opens on; `start` / `end` follow the writing direction. */
	placement?: EcoTooltipPlacement;
	/** Renders no bubble and removes the trigger's `aria-describedby`. */
	disabled?: boolean;
	/** Richer bubble content (a shortcut, a short emphasis); replaces `text` (the `#content` slot). */
	content?: ReactNode;
	/** Exactly one focusable trigger. Its first element gets `aria-describedby` pointing at the bubble. */
	children?: ReactNode;
}

/** Hover delay, matching the `[data-tip]` transition-delay. */
const HOVER_DELAY = 400;

function keyboardFocus(el: Element) {
	try {
		return el.matches(":focus-visible");
	} catch {
		return true;
	}
}

/**
 * Tooltip — a short label for a control that has no visible text: what the icon does, or the
 * shortcut. Wrap exactly one focusable element; it gets `aria-describedby` pointing at the
 * bubble. Never put the control's only name in a tooltip (an icon button still needs its
 * `aria-label`), never put anything to click inside one, and do not also set the trigger's own
 * `tip`. Opens on hover after the same 400ms delay as `[data-tip]`, at once on keyboard focus;
 * closes on mouseleave, blur and Escape (which it consumes, so a surrounding dialog stays open).
 * The bubble is positioned against the inline wrapper, not portalled: pick a `placement` that
 * stays clear of clipping containers. Like `[data-tip]`, the bubble is not shown on touch
 * screens or below 1024px; the description still reaches assistive tech there.
 */
export function EcoTooltip({
	text,
	placement = "top",
	disabled = false,
	content,
	children,
	className,
	onMouseEnter,
	onMouseLeave,
	onPointerDown,
	onFocus,
	onBlur,
	...rest
}: EcoTooltipProps) {
	const root = useRef<HTMLSpanElement>(null);
	const bubble = useRef<HTMLSpanElement>(null);
	const tipId = useEcoId("tip");

	const [hovered, setHovered] = useState(false);
	const [focused, setFocused] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	const trigger = useRef<Element | null>(null);

	const active = !disabled && (!!text || hasNode(content));
	const open = active && (hovered || focused);

	const clearTimer = () => {
		if (timer.current !== undefined) clearTimeout(timer.current);
		timer.current = undefined;
	};

	const expanded = () => trigger.current?.getAttribute("aria-expanded") === "true";

	/* Escape closes an open tip and is consumed, so a surrounding dialog stays open. */
	useEffect(() => {
		if (!open || typeof document === "undefined") return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== "Escape") return;
			e.stopPropagation();
			clearTimer();
			setHovered(false);
			setFocused(false);
		};
		document.addEventListener("keydown", onKey, true);
		return () => document.removeEventListener("keydown", onKey, true);
	}, [open]);

	/** Add (or remove) the bubble's id in the trigger's `aria-describedby`, keeping any ids already there. */
	const setDescribedBy = useCallback(
		(el: Element, on: boolean) => {
			const ids = (el.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
			const has = ids.includes(tipId);
			if (on === has) return;
			const next = on ? [...ids, tipId] : ids.filter((id) => id !== tipId);
			if (next.length) el.setAttribute("aria-describedby", next.join(" "));
			else el.removeAttribute("aria-describedby");
		},
		[tipId],
	);

	/* After every render (Vue: onMounted, onUpdated and the `active` watch): wire the trigger. */
	useEffect(() => {
		const first = root.current?.firstElementChild ?? null;
		const el = first && first !== bubble.current ? first : null;
		if (trigger.current && trigger.current !== el) setDescribedBy(trigger.current, false);
		trigger.current = el;
		if (el) setDescribedBy(el, active);
	});

	useEffect(() => () => clearTimer(), []);

	return (
		<span
			ref={root}
			className={cx("tip", { "is-open": open }, className)}
			{...rest}
			onMouseEnter={(e) => {
				clearTimer();
				if (!hovered && !expanded())
					timer.current = setTimeout(() => {
						timer.current = undefined;
						setHovered(true);
					}, HOVER_DELAY);
				onMouseEnter?.(e);
			}}
			onMouseLeave={(e) => {
				clearTimer();
				setHovered(false);
				onMouseLeave?.(e);
			}}
			onPointerDown={(e) => {
				/* Pressing the trigger hides the tip, as `[data-tip]:active` does. */
				clearTimer();
				setHovered(false);
				setFocused(false);
				onPointerDown?.(e);
			}}
			onFocus={(e: FocusEvent<HTMLSpanElement>) => {
				if (e.target instanceof Element && keyboardFocus(e.target) && !expanded()) setFocused(true);
				onFocus?.(e);
			}}
			onBlur={(e: FocusEvent<HTMLSpanElement>) => {
				const next = e.relatedTarget;
				if (!(next instanceof Node && root.current?.contains(next))) setFocused(false);
				onBlur?.(e);
			}}
		>
			{children}
			{active && (
				<span id={tipId} ref={bubble} className={cx("tip__b", `tip__b--${placement}`)} role="tooltip">
					{content ?? text}
				</span>
			)}
		</span>
	);
}
