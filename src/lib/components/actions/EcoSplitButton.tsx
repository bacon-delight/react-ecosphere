import type { HTMLAttributes, MouseEvent, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";
import { EcoIcon } from "../general/EcoIcon";
import type { IconName } from "../../types";

export interface EcoSplitButtonProps extends Omit<HTMLAttributes<HTMLDivElement>, "onClick" | "children"> {
	/** Main action label; `children` override it. */
	label?: string;
	/** Leading RemixIcon on the main action. */
	icon?: IconName;
	/** Accessible name (and tooltip) of the caret, e.g. "Schedule send". */
	menuLabel: string;
	/** `id` of the menu the caret controls (`aria-controls`). */
	menuId?: string;
	disabled?: boolean;
	/** Whether the menu is open (controlled; v-model:open). Drives `aria-expanded` and the chevron. */
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	/** The main action was pressed. */
	onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
	/** The caret was pressed; open your menu. */
	onMenu?: (event: MouseEvent<HTMLButtonElement>) => void;
	children?: ReactNode;
}

/**
 * SplitButton — a primary action with a caret that opens related choices ("Send" / "Schedule
 * send"). The main half calls `onClick`; the caret calls `onMenu` and toggles `open`, which
 * drives `aria-expanded` and rotates the chevron. Pair it with an `EcoMenu` for the choices.
 */
export function EcoSplitButton({ label, icon, menuLabel, menuId, disabled, open: openProp, defaultOpen = false, onOpenChange, onClick, onMenu, children, className, ...rest }: EcoSplitButtonProps) {
	const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
	return (
		<div className={cx("split-btn", className)} {...rest}>
			<button className="btn btn--primary btn--sm" type="button" disabled={disabled} onClick={onClick}>
				{icon && <EcoIcon name={icon} />}
				<span>{children ?? label}</span>
			</button>
			<button
				className="split-btn__c"
				type="button"
				data-tip-l=""
				data-tip={menuLabel}
				aria-label={menuLabel}
				aria-haspopup="menu"
				aria-expanded={open ? "true" : "false"}
				aria-controls={menuId}
				disabled={disabled}
				onClick={(e) => {
					setOpen(!open);
					onMenu?.(e);
				}}
			>
				<EcoIcon name="arrow-down-s-line" />
			</button>
		</div>
	);
}
