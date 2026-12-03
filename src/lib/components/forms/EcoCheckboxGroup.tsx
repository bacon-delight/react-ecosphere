import type { FieldsetHTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { filled } from "../../internal/forms-hooks";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoCheckbox } from "./EcoCheckbox";
import type { EcoOption } from "../../types";

export interface EcoCheckboxGroupProps<V extends string | number = string | number>
	extends Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, "onChange" | "defaultValue" | "children" | "name" | "disabled"> {
	options: EcoOption<V>[];
	/** Legend (`field__l`). Text or a node (`#label`). */
	label?: ReactNode;
	required?: boolean;
	hint?: string;
	/** One message for the whole group. */
	error?: string;
	invalid?: boolean;
	/** Lay the options out in a row (`checkgroup--row`). */
	row?: boolean;
	disabled?: boolean;
	name?: string;
	/** The checked values (controlled; v-model). */
	value?: V[];
	/** Initial checked values when uncontrolled. */
	defaultValue?: V[];
	/** The checked values changed. */
	onChange?: (value: V[]) => void;
}

const NONE: never[] = [];

/**
 * CheckboxGroup — related checkboxes under one legend (`fieldset.checkgroup`). `row` lays short
 * options side by side. An error shows once, under the group, and marks every box invalid.
 */
export function EcoCheckboxGroup<V extends string | number>({
	options,
	label,
	required,
	hint,
	error,
	invalid,
	row,
	disabled,
	name,
	value,
	defaultValue = NONE,
	onChange,
	className,
	...rest
}: EcoCheckboxGroupProps<V>) {
	const [model, setModel] = useControllableState<V[]>(value, defaultValue, onChange);
	const describedId = useEcoId("cg");
	const isInvalid = invalid || !!error;

	function toggle(v: V, on: boolean) {
		const others = model.filter((x) => x !== v);
		setModel(on ? [...others, v] : others);
	}

	return (
		<fieldset className={cx("checkgroup", { "checkgroup--row": row }, className)} aria-describedby={error || hint ? describedId : undefined} {...rest}>
			{filled(label) && (
				<legend className="field__l">
					{label}
					{required && (
						<i className="req" aria-hidden="true">
							*
						</i>
					)}
				</legend>
			)}
			<div className="checkgroup__list">
				{options.map((o) => (
					<EcoCheckbox
						key={String(o.value)}
						checked={model.includes(o.value)}
						label={o.label}
						hint={o.hint}
						value={String(o.value)}
						name={name}
						disabled={disabled || o.disabled}
						invalid={isInvalid}
						onChange={(on) => toggle(o.value, on)}
					/>
				))}
			</div>
			{error ? (
				<p id={describedId} className="field__err">
					<i className="ri-error-warning-line" aria-hidden="true"></i>
					{error}
				</p>
			) : hint ? (
				<p id={describedId} className="field__hint">
					{hint}
				</p>
			) : null}
		</fieldset>
	);
}
