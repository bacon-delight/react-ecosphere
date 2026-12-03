import { forwardRef, type AnchorHTMLAttributes } from "react";
import type { NavTarget } from "../src/lib";

/**
 * A stand-in for a router's link component (react-router's `Link`): renders an `<a>` with an href
 * resolved from `to`, and navigates client-side (calls `navigate`) on a plain click the caller's
 * `onClick` did not prevent.
 */
export function fakeLink(navigate: (to: NavTarget) => void) {
	return forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement> & { to: NavTarget }>(function Link({ to, onClick, ...rest }, ref) {
		const path = typeof to === "string" ? to : String(to.path);
		return (
			<a
				ref={ref}
				href={`/app${path}`}
				{...rest}
				onClick={(e) => {
					onClick?.(e);
					if (!e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey) {
						e.preventDefault();
						navigate(to);
					}
				}}
			/>
		);
	});
}
