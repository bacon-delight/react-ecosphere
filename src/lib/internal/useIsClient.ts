import { useEffect, useState } from "react";

/**
 * `false` on the server and during hydration, `true` once mounted. Gate anything that needs
 * `document` (portals, measurements) on it so the server and the first client render agree.
 */
export function useIsClient(): boolean {
	const [client, setClient] = useState(false);
	useEffect(() => setClient(true), []);
	return client;
}
