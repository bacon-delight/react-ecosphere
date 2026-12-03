import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useIsClient } from "../../internal/useIsClient";
import { EcoToast } from "./EcoToast";
import { toastStore, useToast } from "./useToast";
import type { EcoToastItem } from "./types";

export interface EcoToasterProps {
	/** Portal target: a CSS selector (default `body`). Nothing renders while it matches nothing. */
	to?: string;
}

const NONE: readonly EcoToastItem[] = [];
const serverSnapshot = () => NONE;

/**
 * Toaster — the fixed bottom-left `toasts` stack that shows what `useToast()` pushes,
 * newest at the bottom. Mount it once near the root of the app.
 */
export function EcoToaster({ to = "body" }: EcoToasterProps) {
	const toasts = useSyncExternalStore(toastStore.subscribe, toastStore.get, serverSnapshot);
	const { dismiss } = useToast();
	const client = useIsClient();
	if (!client || typeof document === "undefined") return null;
	const target = document.querySelector(to);
	if (!target) return null;

	/* `.toasts` is a column-reverse flex: the first child sits at the bottom, so newest first. */
	const ordered = [...toasts].reverse();
	const act = (id: number, fn?: () => void) => {
		fn?.();
		dismiss(id);
	};

	return createPortal(
		<div className="toasts">
			{ordered.map((t) => (
				<EcoToast
					key={t.id}
					title={t.title}
					description={t.description}
					tone={t.tone}
					icon={t.icon}
					action={t.action}
					dismissible={t.dismissible}
					leaving={t.leaving}
					onDismiss={() => dismiss(t.id)}
					onAction={() => act(t.id, t.onAction)}
				/>
			))}
		</div>,
		target,
	);
}
