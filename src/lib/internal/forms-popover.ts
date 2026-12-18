/**
 * Internal: outside-click and focus-return behaviour shared by the forms popovers (Select,
 * SelectButton, CycleSelect, DatePicker, TimePicker, PhoneField), which also keeps the open panel
 * inside the viewport. A React port of vue-ecosphere's `components/forms/usePopover.ts`. Not
 * exported from the package.
 */
import { useCallback, useEffect, useRef, type RefObject } from "react";
import { useNextTick } from "./forms-hooks";
import { useViewportFit } from "./overlay";

const FOCUSABLE = "input,button,select,textarea,a[href],[tabindex]";

/**
 * `root` wraps both the trigger and the panel; `trigger` gets focus back on close.
 * While `open`, a mousedown outside `root` closes the popover (returning focus to the trigger unless
 * the press lands on something that takes focus itself).
 */
export function usePopover(
	open: boolean,
	setOpen: (open: boolean) => void,
	root: RefObject<HTMLElement | null>,
	trigger: RefObject<HTMLElement | null>,
): { close: (returnFocus?: boolean) => void } {
	const nextTick = useNextTick();
	const isOpen = useRef(open);
	isOpen.current = open;
	const set = useRef(setOpen);
	set.current = setOpen;

	const close = useCallback(
		(returnFocus = true) => {
			if (!isOpen.current) return;
			isOpen.current = false;
			set.current(false);
			if (returnFocus) nextTick(() => trigger.current?.focus());
		},
		[nextTick, trigger],
	);

	useEffect(() => {
		if (!open || typeof document === "undefined") return;
		const onPointerDown = (e: MouseEvent) => {
			const target = e.target as Element | null;
			if (!root.current || !target || root.current.contains(target)) return;
			close(!target.closest?.(FOCUSABLE));
		};
		document.addEventListener("mousedown", onPointerDown, true);
		return () => document.removeEventListener("mousedown", onPointerDown, true);
	}, [open, root, close]);
	useViewportFit(open, root);

	return { close };
}

/**
 * Scroll an option into view inside its own list. Only the list moves: `scrollIntoView` would also
 * scroll every area around it, a table or a dialog body, under the open menu.
 */
export function scrollIntoList(el: Element | null | undefined): void {
	const item = el as HTMLElement | null | undefined;
	// The nearest scrolling ancestor inside the panel (a time picker nests its options in groups).
	let list = item?.parentElement;
	while (list && !/auto|scroll/.test(getComputedStyle(list).overflowY)) {
		if (list.classList.contains("menu")) return;
		list = list.parentElement;
	}
	if (!item || !list) return;
	const l = list.getBoundingClientRect();
	const i = item.getBoundingClientRect();
	if (i.top < l.top) list.scrollTop -= l.top - i.top;
	else if (i.bottom > l.bottom) list.scrollTop += i.bottom - l.bottom;
}
