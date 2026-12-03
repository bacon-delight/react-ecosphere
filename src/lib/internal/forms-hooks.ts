/**
 * Internal helpers for the forms group: Vue's `nextTick` and non-immediate `watch`, for React.
 * Not exported from the package.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * vue's `nextTick(cb)`: runs `cb` after the component's next commit, once the DOM shows the state
 * set alongside it (e.g. focus a list that the same handler opened). Forces that commit if nothing
 * else would.
 */
export function useNextTick(): (cb: () => void) => void {
	const queue = useRef<(() => void)[]>([]);
	const [tick, setTick] = useState(0);
	useEffect(() => {
		if (!queue.current.length) return;
		const run = queue.current;
		queue.current = [];
		run.forEach((cb) => cb());
	}, [tick]);
	return useCallback((cb: () => void) => {
		queue.current.push(cb);
		setTick((n) => n + 1);
	}, []);
}

/**
 * vue's `watch(source, cb)` (not immediate): calls `cb(value, previous)` after a commit in which
 * `value` differs (Object.is) from the last one seen. Safe under StrictMode's double effects.
 */
export function useOnChange<T>(value: T, cb: (value: T, previous: T) => void): void {
	const last = useRef(value);
	const latest = useRef(cb);
	latest.current = cb;
	useEffect(() => {
		if (Object.is(last.current, value)) return;
		const previous = last.current;
		last.current = value;
		latest.current(value, previous);
	}, [value]);
}

/** Whether a prop-or-slot node renders anything, the way Vue tests `label || $slots.label`. */
export function filled(node: ReactNode): boolean {
	return node !== undefined && node !== null && node !== false && node !== "" && node !== true;
}

/**
 * A control's `aria-describedby`: the field's own hint or error id, then any ids the caller passed
 * (vue-ecosphere's `describedBy` from `useFieldAttrs`). The caller's ids are merged, not replaced.
 */
export function describedBy(own: string | undefined, passed: string | undefined): string | undefined {
	const ids = [own, passed].filter((v) => typeof v === "string" && v.trim()).join(" ");
	return ids || undefined;
}
