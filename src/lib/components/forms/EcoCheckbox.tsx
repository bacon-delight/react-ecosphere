import { forwardRef, useEffect, useImperativeHandle, useRef, type LabelHTMLAttributes, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";
import { filled } from "../../internal/forms-hooks";
import { useEcoId } from "../../hooks/useEcoId";

export interface EcoCheckboxProps extends Omit<LabelHTMLAttributes<HTMLLabelElement>, "onChange" | "children"> {
	/** The thing that becomes true when checked; `children` override it. */
	label?: string;
	/** Second line (`checkbox__h`), e.g. why the box is disabled. Text or a node (`#hint`). */
	hint?: ReactNode;
	indeterminate?: boolean;
	disabled?: boolean;
	/** Sets `aria-invalid` (a group shows one `field__err` for all its boxes). */
	invalid?: boolean;
	/** Native value attribute. */
	value?: string;
	name?: string;
	/** Checked state (controlled; v-model). */
	checked?: boolean;
	/** Initial checked state when uncontrolled. */
	defaultChecked?: boolean;
	/** The checked state changed (receives the new state, not the event). */
	onChange?: (checked: boolean) => void;
	children?: ReactNode;
}

/**
 * Checkbox — a labelled on/off choice: the native `cbox` inside a `checkbox` label, so the whole
 * line toggles. Write the label as the thing that becomes true when checked. Set `indeterminate`
 * on a parent box whose children are partly checked (it is a property, not an attribute).
 * The ref goes to the `<input>`; other attributes to the `<label>`.
 */
export const EcoCheckbox = forwardRef<HTMLInputElement, EcoCheckboxProps>(function EcoCheckbox(
	{ label, hint, indeterminate, disabled, invalid, value, name, checked, defaultChecked = false, onChange, children, className, ...rest },
	ref,
) {
	const [model, setModel] = useControllableState(checked, defaultChecked, onChange);
	const box = useRef<HTMLInputElement>(null);
	useImperativeHandle(ref, () => box.current as HTMLInputElement);
	const hintId = useEcoId("cbh");
	const hasHint = filled(hint);

	useEffect(() => {
		if (box.current) box.current.indeterminate = !!indeterminate;
	});

	return (
		<label className={cx("checkbox", className)} {...rest}>
			<input
				ref={box}
				checked={model}
				onChange={(e) => setModel(e.target.checked)}
				className="cbox"
				type="checkbox"
				value={value}
				name={name}
				disabled={disabled}
				aria-invalid={invalid ? "true" : undefined}
				aria-describedby={hasHint ? hintId : undefined}
			/>
			{hasHint ? (
				<span className="checkbox__b">
					<span>{children ?? label}</span>
					<span id={hintId} className="checkbox__h">
						{hint}
					</span>
				</span>
			) : (
				<span className="checkbox__b">
					<span>{children ?? label}</span>
				</span>
			)}
		</label>
	);
});
