import { useId } from "react";

/**
 * Stable, SSR-safe id for label/for, aria-controls and SVG gradient ids. React's own ids carry
 * `:` or `«»`, which break `url(#…)` references and selectors, so only letters, digits, `_` and
 * `-` are kept (still unique within the root).
 */
export function useEcoId(prefix = "eco"): string {
	return `${prefix}-${useId().replace(/[^\w-]/g, "")}`;
}
