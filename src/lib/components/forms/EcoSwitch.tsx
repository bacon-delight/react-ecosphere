import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { describedBy, filled } from "../../internal/forms-hooks";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";

export interface EcoSwitchProps
	extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "checked" | "defaultChecked" | "onChange" | "children"> {
	/** Visible label beside the track: the thing that is true while it is on. `children` override it. */
	label?: string;
	/** Second line under the label (`switch__h`), wired with `aria-describedby`; say why it is disabled here. Text or a node (`#hint`). */
	hint?: ReactNode;
	disabled?: boolean;
	/** A save in flight: `aria-busy`, a small indicator in the thumb, and the switch ignores input. */
	loading?: boolean;
	/** `sm` for dense rows and table cells. */
	size?: "md" | "sm";
	/** Native name attribute; the form posts `on` (or `value`) while it is on. */
	name?: string;
	/** Input id; generated when omitted. */
	id?: string;
	/** On state (controlled; v-model). */
	checked?: boolean;
	/** Initial on state when uncontrolled. */
	defaultChecked?: boolean;
	/** The on state changed (receives the new state, not the event). */
	onChange?: (checked: boolean) => void;
	children?: ReactNode;
}

/**
 * Switch — an on/off setting that takes effect the moment it flips ("Email me when a request is
 * assigned"). When the choice only applies on Save, use a Checkbox instead. Write the label as
 * the thing that is true while the switch is on, never "Enable …", and do not add an On/Off word
 * beside it: the track already says so. A native `input type="checkbox" role="switch"`, so it
 * posts with a form and Space toggles it; the whole line is the label. Set `loading` while the
 * change saves: the switch is `aria-busy` and ignores input until it clears. Extra attributes
 * (aria-label for a switch without a visible label, value, listeners) and the ref go to the
 * `<input>`; `className` and `style` to the `<label>`.
 */
export const EcoSwitch = forwardRef<HTMLInputElement, EcoSwitchProps>(function EcoSwitch(
	{ label, hint, disabled, loading, size = "md", name, id, checked, defaultChecked = false, onChange, children, className, style, onClick, "aria-describedby": ariaDescribedby, ...rest },
	ref,
) {
	const [model, setModel] = useControllableState(checked, defaultChecked, onChange);
	const autoId = useEcoId("sw");
	const inputId = id ?? autoId;
	const hintId = `${autoId}-h`;
	const busy = !!loading && !disabled;
	const hasHint = filled(hint);
	const content = children ?? label;

	return (
		<label className={cx("switch", { "switch--sm": size === "sm", "is-busy": busy, "is-disabled": disabled }, className)} style={style}>
			<span className="switch__ctl">
				<input
					{...rest}
					ref={ref}
					id={inputId}
					checked={model}
					onChange={(e) => {
						/* Space and label clicks both arrive as a click on the input. While busy the model
						   stays put and React restores the controlled `checked`; preventDefault on a
						   controlled checkbox would leave the box ticked (React restores before the
						   browser's cancel step). */
						if (!busy) setModel(e.target.checked);
					}}
					className="switch__in"
					type="checkbox"
					role="switch"
					name={name}
					disabled={disabled}
					aria-checked={model ? "true" : "false"}
					aria-busy={busy ? "true" : undefined}
					aria-describedby={describedBy(hasHint ? hintId : undefined, ariaDescribedby)}
					onClick={onClick}
				/>
				<span className="switch__track" aria-hidden="true">
					<span className="switch__thumb"></span>
				</span>
			</span>
			{hasHint ? (
				<span className="switch__b">
					<span>{content}</span>
					<span id={hintId} className="switch__h">
						{hint}
					</span>
				</span>
			) : filled(content) ? (
				<span className="switch__b">
					<span>{content}</span>
				</span>
			) : null}
		</label>
	);
});
