/**
 * Vue's `v-model` on a text field, for React: the field's `value` *property* follows the model and
 * `onChange` reports edits, but no `value` attribute is written (React's controlled inputs write
 * one, Vue's do not), so the DOM stays identical to vue-ecosphere's.
 *
 * Use as a callback ref: `<input ref={valueRef(text)} onChange={(e) => setText(e.target.value)} />`.
 * It runs on every commit and only assigns when the value differs, so the caret stays put while
 * typing.
 */
export function valueRef(value: string) {
	return (el: HTMLInputElement | HTMLTextAreaElement | null): void => {
		if (el && el.value !== value) el.value = value;
	};
}
