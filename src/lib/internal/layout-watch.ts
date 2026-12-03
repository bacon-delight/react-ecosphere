import { useEffect, useRef } from "react";

/**
 * Vue's `watch(source, cb)` for React: runs `cb(value, previous)` in an effect after a render in
 * which `value` changed (by `Object.is`), never on mount. Used where vue-ecosphere reacts to a
 * change only (AppShell's drawer, Thread's scroll, Disclosure's group, Pagination's jump field).
 */
export function useWatch<T>(value: T, cb: (value: T, previous: T) => void): void {
	const prev = useRef(value);
	const fn = useRef(cb);
	fn.current = cb;
	useEffect(() => {
		if (Object.is(prev.current, value)) return;
		const old = prev.current;
		prev.current = value;
		fn.current(value, old);
	}, [value]);
}
