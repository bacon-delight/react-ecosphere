/**
 * One Vue ↔ React parity case: the same component, rendered by vue-ecosphere and react-ecosphere
 * with equivalent inputs, must produce the same markup (after normalization: attribute order,
 * class order, style formatting, comments, whitespace and generated ids are ignored).
 * Identical markup + one shared stylesheet = an identical component.
 */
export interface ParityCase {
	/** Shown in the test name. */
	name: string;
	/** Export name, the same in both packages (e.g. "EcoButton"). */
	component: string;
	/** Props with the same name and value in both packages. */
	props?: Record<string, unknown>;
	/** Vue-only props, e.g. `{ modelValue: "a" }` for v-model. */
	vue?: Record<string, unknown>;
	/** React-only props, e.g. `{ value: "a" }`, or render props for scoped slots. */
	react?: Record<string, unknown>;
	/** Default-slot text (Vue) and `children` (React). */
	children?: string;
	/** Named-slot text: Vue `#<name>`, React prop `<name>`. Use vueSlots / react for anything else. */
	slots?: Record<string, string>;
	/** Vue slots as functions (build VNodes with `h`), for structure plain text can't express. */
	vueSlots?: Record<string, (scope?: never) => unknown>;
	/** React children as a node (JSX), for structure plain text can't express. */
	reactChildren?: unknown;
	/**
	 * "server" (default): both render to a string in Node, which also proves SSR safety.
	 * "client": both mount in jsdom and `document.body` is compared, for portals and effects.
	 */
	mode?: "server" | "client";
	/** Client mode: how long to wait after mounting before comparing (default 60ms). */
	waitMs?: number;
	/** Client mode: a selector to click once mounted (in both packages), before waiting. */
	click?: string;
	/** Client mode: drop `value` attributes from inputs before comparing (React writes them for controlled inputs; Vue's v-model doesn't). */
	stripValueAttrs?: boolean;
}
