/**
 * Internal helpers shared by the overlays (Dialog, Drawer, ComposeModal, Menu, Toast, FilterChips).
 * A React port of vue-ecosphere's `components/feedback/overlay.ts`: same timings, same focus and
 * Escape rules. Not exported from the package.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

/** Matches the stylesheet's `--dur-state` (340ms): how long a closing overlay stays mounted. */
export const STATE_MS = 340;

const FOCUSABLE =
	'a[href],area[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"]),[contenteditable="true"]';

export function focusables(root: HTMLElement): HTMLElement[] {
	return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
		(el) => !el.hasAttribute("hidden") && !el.closest("[hidden]") && el.getAttribute("aria-hidden") !== "true",
	);
}

/** Run on the next frame (falls back to a timeout where rAF is missing, e.g. some test DOMs). */
export function nextFrame(cb: () => void): void {
	if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => cb());
	else setTimeout(cb, 16);
}

/* Body scroll lock, counted so nested modals unlock only when the last one closes. */
let locks = 0;
let savedOverflow = "";
function lockScroll() {
	if (typeof document === "undefined") return;
	if (locks++ === 0) {
		savedOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
	}
}
function unlockScroll() {
	if (typeof document === "undefined" || locks === 0) return;
	if (--locks === 0) document.body.style.overflow = savedOverflow;
}

/* Only the top-most modal answers Escape and traps Tab. */
const stack: symbol[] = [];

export interface ModalOverlayOptions {
	/** Called on Escape (and by the caller on scrim clicks). */
	onEscape: () => void;
	/** Selector of elements to skip when choosing the first focus target (e.g. the × button). */
	skipInitial?: string;
	lockScroll?: boolean;
}

/**
 * Mount/animate/trap lifecycle for a modal panel.
 * `rendered` keeps the DOM alive through the exit transition; `shown` drives the `is-open` class.
 * Opening remembers the focused element, traps Tab inside `panel`, focuses `[autofocus]` (or the
 * first focusable that does not match `skipInitial`, or the panel), and locks body scroll.
 * Closing restores focus and unmounts after STATE_MS.
 */
export function useModalOverlay(
	open: boolean,
	panel: RefObject<HTMLElement | null>,
	opts: ModalOverlayOptions,
): { rendered: boolean; shown: boolean } {
	const [rendered, setRendered] = useState(false);
	const [shown, setShown] = useState(false);
	const [activation, setActivation] = useState(0);
	const options = useRef(opts);
	options.current = opts;
	const s = useRef({
		id: Symbol("eco-modal"),
		active: false,
		locked: false,
		returnTo: null as HTMLElement | null,
		hideTimer: undefined as ReturnType<typeof setTimeout> | undefined,
	});

	const onKeydown = useCallback(
		(e: KeyboardEvent) => {
			if (stack[stack.length - 1] !== s.current.id) return;
			if (e.key === "Escape") {
				e.preventDefault();
				options.current.onEscape();
				return;
			}
			const root = panel.current;
			if (e.key === "Tab" && root) {
				const items = focusables(root);
				if (!items.length) {
					e.preventDefault();
					root.focus();
					return;
				}
				const first = items[0];
				const last = items[items.length - 1];
				const current = document.activeElement as HTMLElement | null;
				if (e.shiftKey && (current === first || !root.contains(current))) {
					e.preventDefault();
					last.focus();
				} else if (!e.shiftKey && (current === last || !root.contains(current))) {
					e.preventDefault();
					first.focus();
				}
			}
		},
		[panel],
	);

	const release = useCallback(() => {
		const st = s.current;
		st.active = false;
		const i = stack.indexOf(st.id);
		if (i >= 0) stack.splice(i, 1);
		document.removeEventListener("keydown", onKeydown);
		if (st.locked) unlockScroll();
		st.locked = false;
	}, [onKeydown]);

	useEffect(() => {
		if (typeof document === "undefined") return;
		const st = s.current;
		if (open) {
			if (st.active) return;
			st.active = true;
			clearTimeout(st.hideTimer);
			st.returnTo = (document.activeElement as HTMLElement | null) ?? null;
			stack.push(st.id);
			document.addEventListener("keydown", onKeydown);
			st.locked = options.current.lockScroll !== false;
			if (st.locked) lockScroll();
			setRendered(true);
			setActivation((n) => n + 1);
		} else {
			if (!st.active) return;
			release();
			setShown(false);
			const back = st.returnTo;
			if (back && typeof back.focus === "function" && document.contains(back)) back.focus({ preventScroll: true });
			st.returnTo = null;
			st.hideTimer = setTimeout(() => {
				if (!s.current.active) setRendered(false);
			}, STATE_MS);
		}
	}, [open, onKeydown, release]);

	/* After the panel has rendered for this opening: show it on the next frame and move focus in. */
	useEffect(() => {
		if (!activation) return;
		const st = s.current;
		if (!st.active) return;
		nextFrame(() => {
			if (s.current.active) setShown(true);
		});
		const el = panel.current;
		if (!el) return;
		const auto = el.querySelector<HTMLElement>("[autofocus]");
		const all = focusables(el);
		const skip = options.current.skipInitial;
		const target = auto ?? (skip ? all.find((x) => !x.matches(skip)) : undefined) ?? all[0] ?? el;
		target.focus({ preventScroll: true });
	}, [activation, panel]);

	useEffect(
		() => () => {
			const st = s.current;
			clearTimeout(st.hideTimer);
			if (st.active) release();
		},
		[release],
	);

	return { rendered, shown };
}

/**
 * Keep a panel inside the viewport: if it would stick out of either side, nudge it back by that
 * much, so an open menu never makes a narrow page scroll sideways. Sets the `translate` property,
 * which leaves the panel's own open transition (a `transform`) alone.
 */
export function fitToViewport(panel: HTMLElement | null | undefined, margin = 8): void {
	if (!panel || typeof document === "undefined") return;
	panel.style.removeProperty("translate");
	const r = panel.getBoundingClientRect();
	const vw = document.documentElement.clientWidth;
	if (!r.width || !vw) return;
	let dx = 0;
	if (r.right > vw - margin) dx = vw - margin - r.right;
	if (r.left + dx < margin) dx = margin - r.left;
	if (Math.round(dx)) panel.style.setProperty("translate", `${Math.round(dx)}px 0`);
}

/** The open panels a popover root can hold. */
const OPEN_PANELS = ".menu.is-open,.menu[data-open],.notif.is-open";

/** Before paint in the browser, as Vue's `nextTick` is; a plain effect on the server. */
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Fit the open panel inside `root` to the viewport each time `open` changes to something truthy,
 * and again while the window resizes. `open` may be a flag or the key of the panel that is open.
 * It also runs for a panel that is open when it mounts.
 */
export function useViewportFit(open: unknown, root: RefObject<HTMLElement | null>): void {
	useIsoLayoutEffect(() => {
		if (!open || typeof window === "undefined") return;
		const fit = () => root.current?.querySelectorAll<HTMLElement>(OPEN_PANELS).forEach((panel) => fitToViewport(panel));
		fit();
		window.addEventListener("resize", fit);
		return () => window.removeEventListener("resize", fit);
	}, [open, root]);
}

/** Close a popover when a pointer goes down outside `root`. Active only while `open` is true. */
export function useOutsideClick(open: boolean, root: RefObject<HTMLElement | null>, onOutside: () => void): void {
	const cb = useRef(onOutside);
	cb.current = onOutside;
	useEffect(() => {
		if (!open || typeof document === "undefined") return;
		const handler = (e: Event) => {
			const el = root.current;
			if (el && e.target instanceof Node && !el.contains(e.target)) cb.current();
		};
		const t = setTimeout(() => document.addEventListener("pointerdown", handler, true), 0);
		return () => {
			clearTimeout(t);
			document.removeEventListener("pointerdown", handler, true);
		};
	}, [open, root]);
}

/** Arrow / Home / End movement between the enabled items of a list. Returns true when handled. */
export function moveFocus(items: HTMLElement[], key: string): boolean {
	if (!items.length) return false;
	const i = items.indexOf(document.activeElement as HTMLElement);
	let n = -1;
	if (key === "ArrowDown") n = i < 0 ? 0 : (i + 1) % items.length;
	else if (key === "ArrowUp") n = i < 0 ? items.length - 1 : (i - 1 + items.length) % items.length;
	else if (key === "Home") n = 0;
	else if (key === "End") n = items.length - 1;
	if (n < 0) return false;
	items[n].focus();
	return true;
}
