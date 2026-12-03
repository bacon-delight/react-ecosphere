import { STATE_MS } from "../../internal/overlay";
import type { EcoToastItem, EcoToastOptions } from "./types";

/** Default auto-dismiss delay in ms. */
export const TOAST_DURATION = 6000;

/* One shared queue for the app; `EcoToaster` renders it. Replaced (never mutated) on change. */
let queue: readonly EcoToastItem[] = [];
const listeners = new Set<() => void>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();
let seq = 0;

function set(next: readonly EcoToastItem[]) {
	queue = next;
	for (const l of [...listeners]) l();
}

/** Internal: the store `EcoToaster` reads with `useSyncExternalStore`. */
export const toastStore = {
	subscribe(listener: () => void): () => void {
		listeners.add(listener);
		return () => {
			listeners.delete(listener);
		};
	},
	get(): readonly EcoToastItem[] {
		return queue;
	},
};

function remove(id: number) {
	if (queue.some((t) => t.id === id)) set(queue.filter((t) => t.id !== id));
}

function dismiss(id: number) {
	clearTimeout(timers.get(id));
	timers.delete(id);
	const t = queue.find((x) => x.id === id);
	if (!t || t.leaving) return;
	set(queue.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
	setTimeout(() => remove(id), STATE_MS);
}

function push(options: EcoToastOptions): number {
	const id = ++seq;
	set([...queue, { dismissible: true, tone: "accent", ...options, id, leaving: false }]);
	const ms = options.duration ?? TOAST_DURATION;
	if (ms > 0)
		timers.set(
			id,
			setTimeout(() => dismiss(id), ms),
		);
	return id;
}

function clear() {
	for (const t of [...queue]) dismiss(t.id);
}

type Shortcut = (title: string, options?: Omit<EcoToastOptions, "title" | "tone">) => number;
const tone =
	(t: EcoToastOptions["tone"]): Shortcut =>
	(title, options) =>
		push({ ...options, title, tone: t });

const api = {
	/** The queue, oldest first: read when accessed (`toast.toasts`), not a subscription. */
	get toasts(): readonly Readonly<EcoToastItem>[] {
		return queue;
	},
	push,
	dismiss,
	clear,
	success: tone("success"),
	warning: tone("warning"),
	danger: tone("danger"),
	info: tone("info"),
	/** The accent rule, for progress that is neither good nor bad news. */
	accent: tone("accent"),
};

/**
 * Push toasts from anywhere (components, event handlers, plain modules); mount one
 * `<EcoToaster />` near the app root to show them. Not a hook in the React sense: it holds no
 * state of its own and can be called outside components. `toasts` is the queue at the moment you
 * read it; `<EcoToaster />` is what re-renders on change.
 *
 * ```ts
 * const toast = useToast();
 * toast.success("Destination added", { description: "Primary cluster is receiving traffic." });
 * ```
 */
export function useToast(): typeof api {
	return api;
}
