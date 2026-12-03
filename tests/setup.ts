import { afterEach } from "vitest";

/* Unmount React trees between tests (Testing Library's own cleanup, when a DOM exists). */
afterEach(async () => {
	if (typeof document === "undefined") return;
	const { cleanup } = await import("@testing-library/react");
	cleanup();
	document.body.innerHTML = "";
	document.body.removeAttribute("style");
});
