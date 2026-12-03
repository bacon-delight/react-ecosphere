import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useIsClient } from "./useIsClient";

/**
 * vue-ecosphere's `<Teleport to="body">`: renders `children` into `document.body`, on the client
 * only. On the server (and during hydration) it renders nothing, as a teleport does.
 */
export function Portal({ children }: { children: ReactNode }) {
	const client = useIsClient();
	if (!client || typeof document === "undefined") return null;
	return createPortal(children, document.body);
}
