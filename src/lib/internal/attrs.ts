import { version } from "react";

const MAJOR = Number.parseInt(version, 10);

/**
 * `inert` for React 18 and 19 alike: renders `inert=""` when on, nothing when off. React 19 knows
 * `inert` as a boolean; React 18 passes it through as a string. Spread it: `{...inert(busy)}`.
 */
export function inert(on: boolean | undefined): object {
	if (!on) return {};
	return MAJOR >= 19 ? { inert: true } : { inert: "" };
}
