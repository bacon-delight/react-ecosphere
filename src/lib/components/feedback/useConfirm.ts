import type { EcoConfirm, EcoConfirmOptions } from "./types";

/** One queued question. Internal: the host reads it, callers only see the promise. */
export interface ConfirmRequest extends EcoConfirmOptions {
	id: number;
	resolve: (ok: boolean) => void;
}

interface ConfirmState {
	/* One shared queue for the app; the first mounted `EcoConfirmHost` shows its head. */
	queue: readonly ConfirmRequest[];
	/* Mounted hosts in mount order. Only the first renders, so a second host never doubles a dialog. */
	hosts: readonly symbol[];
}

/* Replaced (never mutated) on change, so `useSyncExternalStore` sees each change. */
let state: ConfirmState = { queue: [], hosts: [] };
const listeners = new Set<() => void>();
let seq = 0;
let warned = false;

function set(next: Partial<ConfirmState>) {
	state = { ...state, ...next };
	for (const l of [...listeners]) l();
}

/** Internal: the store `EcoConfirmHost` reads with `useSyncExternalStore`. */
export const confirmStore = {
	subscribe(listener: () => void): () => void {
		listeners.add(listener);
		return () => {
			listeners.delete(listener);
		};
	},
	get(): ConfirmState {
		return state;
	},
};

/** Resolve a request and take it off the queue (host only). */
export function settleConfirm(req: ConfirmRequest, ok: boolean): void {
	if (state.queue.includes(req)) set({ queue: state.queue.filter((r) => r !== req) });
	req.resolve(ok);
}

export function addConfirmHost(id: symbol): void {
	set({ hosts: [...state.hosts, id] });
}

/** When the last host goes, nothing can answer what is still queued: those resolve `false`. */
export function removeConfirmHost(id: symbol): void {
	set({ hosts: state.hosts.filter((h) => h !== id) });
	if (!state.hosts.length && state.queue.length) {
		const pending = state.queue;
		set({ queue: [] });
		for (const req of pending) req.resolve(false);
	}
}

const confirm: EcoConfirm = (options) => {
	// On the server there is no one to ask.
	if (typeof document === "undefined") return Promise.resolve(false);
	if (!state.hosts.length) {
		if (!warned) {
			warned = true;
			console.error(
				"[react-ecosphere] useConfirm() has nowhere to show its dialog. Mount <EcoConfirmHost /> once near the app root.",
			);
		}
		return Promise.resolve(false);
	}
	return new Promise<boolean>((resolve) => {
		set({ queue: [...state.queue, { ...options, id: ++seq, resolve }] });
	});
};

/**
 * Ask for a confirmation from anywhere; mount one `<EcoConfirmHost />` near the app root to show it.
 * Questions queue and show one at a time. Not a hook in the React sense: it returns the same
 * function every time and can be called outside components.
 *
 * ```ts
 * const confirm = useConfirm();
 * const ok = await confirm({
 *   title: "Delete this report?",
 *   text: "It disappears for everyone. This cannot be undone.",
 *   confirmLabel: "Delete report",
 *   cancelLabel: "Keep it",
 *   danger: true,
 *   onConfirm: () => api.deleteReport(id), // commit shows loading; throw to keep the dialog open
 * });
 * ```
 *
 * Resolves `true` once confirmed (after `onConfirm` succeeds), `false` on Cancel, ×, Escape or the
 * scrim. Without a mounted host it logs one console error and resolves `false`; on the server it
 * resolves `false`.
 */
export function useConfirm(): EcoConfirm {
	return confirm;
}
