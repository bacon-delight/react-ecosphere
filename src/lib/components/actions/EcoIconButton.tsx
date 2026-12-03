import { forwardRef, type ButtonHTMLAttributes, type MouseEvent } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";
import { EcoIcon } from "../general/EcoIcon";
import { EcoSpinner } from "../feedback/EcoSpinner";
import type { IconName } from "../../types";

export interface EcoIconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "children" | "onClick"> {
	/** Accessible name, rendered as `aria-label`. Required: the button has no visible text. */
	label: string;
	/** RemixIcon name. Defaults to `star-line` / `star-fill` for a star toggle. */
	icon?: IconName;
	/** Icon while pressed (the filled glyph). */
	iconPressed?: IconName;
	/** `aria-label` while pressed, e.g. "Remove star" against "Add star". */
	labelPressed?: string;
	size?: "md" | "sm";
	/** Outlined (`iconbtn--out`). */
	outlined?: boolean;
	/** Star toggle (`iconbtn--star`); implies a pressed state. */
	star?: boolean;
	/** Unread dot (`iconbtn__dot`). */
	dot?: boolean;
	/** Hover tooltip text (`data-tip`). */
	tip?: string;
	type?: "button" | "submit" | "reset";
	disabled?: boolean;
	/**
	 * The action is running: the glyph becomes a spinner, `aria-busy` and `aria-disabled` are set,
	 * and clicks (including a toggle) are ignored. The button keeps its focus.
	 */
	loading?: boolean;
	/** Pressed state (controlled). Leave `pressed` and `defaultPressed` unset for a plain action button. */
	pressed?: boolean;
	/** Initial pressed state when uncontrolled; setting it makes the button a toggle. */
	defaultPressed?: boolean;
	/** The pressed state changed (v-model:pressed). */
	onPressedChange?: (pressed: boolean) => void;
	onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
}

/**
 * IconButton — an icon-only button: default, small, outlined, with an unread dot, or a star toggle.
 * Every icon-only button needs an `aria-label` (the required `label`); `tip` adds the hover tooltip,
 * which is not a substitute for it. A toggled-on icon takes the filled glyph (`ri-star-fill`), and
 * `is-on` carries the colour change only. While its action runs, set `loading`: the glyph becomes
 * a spinner and clicks are ignored; the `label` still names the action.
 */
export const EcoIconButton = forwardRef<HTMLButtonElement, EcoIconButtonProps>(function EcoIconButton(
	{ label, icon, iconPressed, labelPressed, size = "md", outlined, star, dot, tip, type = "button", disabled, loading, pressed: pressedProp, defaultPressed, onPressedChange, onClick, className, ...rest },
	ref,
) {
	const [pressed, setPressed] = useControllableState<boolean | undefined>(pressedProp, defaultPressed, onPressedChange as (v: boolean | undefined) => void);
	const isToggle = !!star || pressed !== undefined;
	const isOn = isToggle && !!pressed;
	const glyph = isOn ? (iconPressed ?? (star ? "star-fill" : (icon ?? "star-fill"))) : (icon ?? "star-line");
	const ariaLabel = isOn && labelPressed ? labelPressed : label;
	const classes = cx("iconbtn", { "iconbtn--sm": size === "sm", "iconbtn--out": outlined, "iconbtn--star": star, "is-on": isOn, "is-loading": loading && !disabled }, className);
	return (
		<button
			ref={ref}
			className={classes}
			type={type}
			disabled={disabled}
			data-tip={tip}
			aria-pressed={isToggle ? (isOn ? "true" : "false") : undefined}
			aria-label={ariaLabel}
			aria-busy={loading ? "true" : undefined}
			aria-disabled={loading && !disabled ? "true" : undefined}
			{...rest}
			onClick={(e) => {
				if (loading) {
					e.preventDefault();
					e.stopPropagation();
					return;
				}
				if (isToggle) setPressed(!pressed);
				onClick?.(e);
			}}
		>
			{loading ? <EcoSpinner label="" /> : <EcoIcon name={glyph} />}
			{dot && <span className="iconbtn__dot" aria-hidden="true"></span>}
		</button>
	);
});
