import type { ReactNode } from "react";
import { EcoAvatar } from "../display/EcoAvatar";
import { EcoIcon } from "../general/EcoIcon";
import { EcoMenu } from "../feedback/EcoMenu";
import type { EcoMenuItem } from "../feedback/types";

export interface EcoAccountMenuProps {
	/** The signed-in user's name. */
	name: string;
	/** Second line: a role or an email. */
	detail?: string;
	/** Avatar photo URL, shown in place of the initials. */
	src?: string;
	/** Avatar initials; the first letters of the first two words of `name` by default. */
	initials?: string;
	/** Menu entries, as `EcoMenu` takes them. */
	items: EcoMenuItem[];
	/** Accessible name of the button; `Account, <name>` by default. */
	label?: string;
	/** An entry was chosen: its `value`, or its `label` without one. */
	onSelect?: (value: string | number) => void;
	/** The menu's header (the `#head` slot). By default it shows the name and the detail. */
	head?: ReactNode;
}

/**
 * AccountMenu — the signed-in user's control for the `EcoAppShell` `user` prop: one compact row
 * (avatar, name over a muted detail, a chevron) that opens a menu of account actions. In the sidebar
 * foot (`topbarStyle="none"`) the menu opens upward; in the rail only the avatar shows.
 */
export function EcoAccountMenu({ name, detail, src, initials, items, label, onSelect, head }: EcoAccountMenuProps) {
	const letters =
		initials ??
		name
			.trim()
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((w) => w.charAt(0))
			.join("")
			.toUpperCase();
	const accessibleName = label ?? `Account, ${name}`;
	return (
		<EcoMenu
			items={items}
			label={accessibleName}
			style={{ display: "block", minWidth: 0 }}
			onSelect={(item) => onSelect?.(item.value ?? item.label ?? "")}
			head={
				head ?? (
					<div className="acct__head">
						<span className="acct__name">{name}</span>
						{detail && <span className="acct__detail">{detail}</span>}
					</div>
				)
			}
			renderTrigger={({ attrs }) => (
				<button {...attrs} className="acct" type="button" aria-label={accessibleName}>
					<EcoAvatar size="sm" src={src}>
						{letters}
					</EcoAvatar>
					<span className="acct__who">
						<span className="acct__name">{name}</span>
						{detail && <span className="acct__detail">{detail}</span>}
					</span>
					<EcoIcon name="expand-up-down-line" className="acct__chev" />
				</button>
			)}
		/>
	);
}
