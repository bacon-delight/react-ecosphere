import { useCallback, useRef, useState } from "react";

/**
 * vue-ecosphere's `defineModel` (a v-model that also works unbound), for React.
 *
 * Controlled while `value !== undefined`; otherwise the component keeps its own state, seeded
 * from `defaultValue`. The setter skips unchanged values (as Vue does), updates the internal state
 * when uncontrolled, and always reports through `onChange`.
 */
export function useControllableState<T>(
	value: T | undefined,
	defaultValue: T,
	onChange?: (value: T) => void,
): [T, (next: T | ((prev: T) => T)) => void] {
	const [inner, setInner] = useState<T>(defaultValue);
	const controlled = value !== undefined;
	const current = controlled ? (value as T) : inner;
	const latest = useRef(current);
	latest.current = current;
	const report = useRef(onChange);
	report.current = onChange;

	const set = useCallback(
		(next: T | ((prev: T) => T)) => {
			const v = typeof next === "function" ? (next as (prev: T) => T)(latest.current) : next;
			if (Object.is(v, latest.current)) return;
			latest.current = v;
			if (!controlled) setInner(v);
			report.current?.(v);
		},
		[controlled],
	);
	return [current, set];
}
