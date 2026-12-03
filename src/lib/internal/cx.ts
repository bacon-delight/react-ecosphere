/** A class list the way Vue's `:class` takes one: strings, arrays, and objects keyed by truthiness. */
export type ClassValue = string | number | false | null | undefined | Record<string, unknown> | ClassValue[];

/** Joins class names in order, skipping falsy entries. `cx("btn", { "btn--sm": sm }, className)`. */
export function cx(...values: ClassValue[]): string {
	const out: string[] = [];
	const add = (v: ClassValue) => {
		if (!v && v !== 0) return;
		if (Array.isArray(v)) v.forEach(add);
		else if (typeof v === "object") {
			for (const [k, on] of Object.entries(v)) if (on) out.push(k);
		} else out.push(String(v));
	};
	values.forEach(add);
	return out.join(" ");
}
