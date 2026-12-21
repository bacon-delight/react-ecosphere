/**
 * Internal helpers shared by the overlays (Dialog, Drawer, ComposeModal, Menu, Notifications, Toast,
 * FilterChips) and the forms popovers.
 * A React port of vue-ecosphere's `components/feedback/overlay.ts`: same timings, same focus and
 * Escape rules. Not exported from the package.
 */
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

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
				// A control inside the modal (an open select or menu) already used this Escape to close itself.
				if (e.defaultPrevented) return;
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
 * much, so an open menu never makes a narrow page scroll sideways. In an app shell the left limit
 * is the page area's edge, not the window's: the sidebar lies over whatever reaches under it. Sets
 * the `translate` property, which leaves the panel's own open transition (a `transform`) alone.
 */
export function fitToViewport(panel: HTMLElement | null | undefined, margin = 8): void {
	if (!panel || typeof document === "undefined") return;
	panel.style.removeProperty("translate");
	const r = panel.getBoundingClientRect();
	const vw = document.documentElement.clientWidth;
	if (!r.width || !vw) return;
	const page = panel.closest<HTMLElement>(".main > .work");
	const min = Math.max(0, page ? page.getBoundingClientRect().left : 0) + margin;
	let dx = 0;
	if (r.right > vw - margin) dx = vw - margin - r.right;
	if (r.left + dx < min) dx = min - r.left;
	if (Math.round(dx)) panel.style.setProperty("translate", `${Math.round(dx)}px 0`);
}

/**
 * The box a `position: fixed` child of `parent` is placed against, in viewport coordinates: the
 * padding box of an ancestor that holds fixed descendants (a transformed dialog, a card with layout
 * containment), or `null` for the viewport. It is measured, with a fixed box that fills it, not read
 * from the ancestors' styles: browsers differ on which properties make such an ancestor (a
 * `container-type` one is in some and not in others), and a wrong guess moves the panel by that
 * ancestor's place on the page.
 */
function fixedBox(parent: HTMLElement): DOMRect | null {
	const probe = document.createElement("div");
	probe.style.cssText =
		"position:fixed;inset:0;width:auto;height:auto;margin:0;border:0;padding:0;transform:none;visibility:hidden;pointer-events:none";
	parent.appendChild(probe);
	const box = probe.getBoundingClientRect();
	probe.remove();
	// No box where nothing is laid out (a test DOM): the viewport's coordinates are used.
	return box.width || box.height ? box : null;
}

const FLOAT_PROPS = ["position", "top", "bottom", "left", "width", "min-width"];

/**
 * Float an open menu panel above every scroll area that holds it (a table, a dialog body): it is
 * laid out once where its stylesheet puts it, then fixed at that left edge and width, under its
 * trigger, or over it when there is more room above. A panel that fits neither way keeps the side
 * with more room and shortens its scrolling list to fit. Its DOM stays where it is, so focus,
 * outside clicks and a modal's focus trap work as before.
 */
export function floatPanel(panel: HTMLElement | null | undefined, margin = 8): void {
	if (!panel || typeof document === "undefined") return;
	const st = panel.style;
	FLOAT_PROPS.forEach((p) => st.removeProperty(p));
	st.removeProperty("translate");
	const list = panel.querySelector<HTMLElement>(".menu__list,.menu__scroll");
	list?.style.removeProperty("max-height");

	const anchor = (panel.offsetParent as HTMLElement | null) ?? panel.parentElement;
	if (!anchor) return;
	const r = panel.getBoundingClientRect();
	const a = anchor.getBoundingClientRect();
	const vh = document.documentElement.clientHeight;
	if (!r.width || !r.height || !vh) return;

	// Which side the stylesheet opens it on, and how far from the trigger (`top: calc(100% + 8px)`).
	const cs = getComputedStyle(panel);
	const usedTop = parseFloat(cs.top);
	const downward = !(usedTop < 0);
	const sideGap = downward ? usedTop - anchor.clientHeight : parseFloat(cs.bottom) - anchor.clientHeight;
	const gap = sideGap >= 0 && sideGap <= 24 ? sideGap : 8;

	const below = vh - margin - (a.bottom + gap);
	const above = a.top - gap - margin;
	const fits = (room: number) => r.height <= room;
	const down = downward ? fits(below) || below >= above : !(fits(above) || above >= below);
	const room = down ? below : above;
	if (list && r.height > room) {
		const lh = list.getBoundingClientRect().height;
		if (lh) list.style.maxHeight = `${Math.max(96, Math.floor(lh - (r.height - room)))}px`;
	}

	// Coordinates of the box `position: fixed` resolves against: the viewport, or an ancestor that
	// holds fixed descendants, such as an open dialog.
	const box = panel.parentElement ? fixedBox(panel.parentElement) : null;
	const ox = box ? box.left : 0;
	const oy = box ? box.top : 0;
	const bottomEdge = box ? box.bottom : vh;
	st.position = "fixed";
	st.left = `${Math.round(r.left - ox)}px`;
	st.width = `${Math.round(r.width)}px`;
	// Percentages (a select menu's `min-width: max(100%, 180px)`) would now resolve against the window.
	st.minWidth = st.width;
	if (down) {
		st.top = `${Math.round(a.bottom + gap - oy)}px`;
		st.bottom = "auto";
	} else {
		st.top = "auto";
		st.bottom = `${Math.round(bottomEdge - (a.top - gap))}px`;
	}
}

/** The open panels a popover root can hold. */
const OPEN_PANELS = ".menu.is-open,.menu[data-open],.notif.is-open";

/**
 * Fit the open panel inside `root` to the viewport each time `open` changes to something truthy,
 * and again while the window resizes or anything scrolls. A menu panel floats over the scroll
 * areas that hold it (`floatPanel`); every panel is then kept inside the viewport's width.
 * `open` may be a flag or the key of the panel that is open.
 */
export function useViewportFit(open: unknown, root: RefObject<HTMLElement | null>): void {
	useEffect(() => {
		if (!open || typeof window === "undefined") return;
		let alive = true;
		const fit = () =>
			root.current?.querySelectorAll<HTMLElement>(OPEN_PANELS).forEach((panel) => {
				if (panel.classList.contains("menu")) floatPanel(panel);
				fitToViewport(panel);
			});
		let frame = 0;
		const onScroll = (e: Event) => {
			// Scrolling the menu's own list moves nothing else.
			const t = e.target;
			if (t instanceof Node && root.current?.querySelector(OPEN_PANELS)?.contains(t)) return;
			if (frame) return;
			frame = 1;
			nextFrame(() => {
				frame = 0;
				if (alive) fit();
			});
		};
		window.addEventListener("resize", fit);
		document.addEventListener("scroll", onScroll, true);
		fit();
		return () => {
			alive = false;
			window.removeEventListener("resize", fit);
			document.removeEventListener("scroll", onScroll, true);
		};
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
