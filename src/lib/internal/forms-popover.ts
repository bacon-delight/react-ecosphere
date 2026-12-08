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

/** Scroll an element into view inside its scrolling list, if the platform supports it. */
export function scrollIntoList(el: Element | null | undefined): void {
	(el as HTMLElement | null | undefined)?.scrollIntoView?.({ block: "nearest" });
}
