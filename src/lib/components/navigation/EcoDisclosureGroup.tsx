import { useMemo, useState, type HTMLAttributes } from "react";
import { cx } from "../../internal/cx";
import { useEcoId } from "../../hooks/useEcoId";
import { DisclosureGroup } from "./disclosure";

export interface EcoDisclosureGroupProps extends HTMLAttributes<HTMLDivElement> {
	/** One open at a time. */
	exclusive?: boolean;
	/** Explicit group name (defaults to a generated id). */
	name?: string;
}

/**
 * DisclosureGroup — the bordered `discs` accordion: one frame, hairline dividers, 48px rows.
 * Each item opens on its own by default; `exclusive` keeps one open at a time (the native
 * `details[name]` behaviour) for parallel, mutually exclusive answers such as FAQs.
 * Do not nest an accordion inside an accordion.
 */
export function EcoDisclosureGroup({ exclusive = false, name, className, children, ...rest }: EcoDisclosureGroupProps) {
	const generated = useEcoId("discs");
	const [openId, setOpenId] = useState<string | null>(null);
	const groupName = exclusive ? (name ?? generated) : undefined;
	const ctx = useMemo(() => ({ name: groupName, openId, setOpenId }), [groupName, openId]);
	return (
		<DisclosureGroup.Provider value={ctx}>
			<div className={cx("discs", className)} {...rest}>
				{children}
			</div>
		</DisclosureGroup.Provider>
	);
}
