import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, useState, type ReactElement } from "react";
import {
	EcoCheckbox,
	EcoCheckboxGroup,
	EcoChoicePills,
	EcoComposer,
	EcoCycleSelect,
	EcoDatePicker,
	EcoEmailField,
	EcoFileUpload,
	EcoNumberField,
	EcoOtpField,
	EcoPhoneField,
	EcoSearchField,
	EcoSegmented,
	EcoSelect,
	EcoSelectButton,
	EcoSwitch,
	EcoTextField,
	EcoTextarea,
	EcoTimePicker,
	type EcoOtpFieldHandle,
} from "../src/lib";

/**
 * Mount with a working model (vue-ecosphere's `withModel`): `ui(value, onChange)` renders the
 * component bound to a parent's state. `value` reads the parent's state, `set` changes it from
 * outside, `update` re-renders with new props (state kept), `changes` records every onChange.
 */
function withModel<T>(initial: T, ui: (value: T, onChange: (v: T) => void) => ReactElement) {
	const state = { value: initial, set: (_v: T) => {} };
	const changes = vi.fn();
	function Host({ view }: { view: typeof ui }) {
		const [v, setV] = useState(initial);
		state.value = v;
		state.set = setV;
		return view(v, (x) => {
			changes(x);
			setV(x);
		});
	}
	const r = render(<Host view={ui} />);
	const h = Object.assign(r, {
		changes,
		set: (v: T) => act(() => state.set(v)),
		update: (next: typeof ui) => r.rerender(<Host view={next} />),
	});
	// A live getter (never spread or Object.assign it: both read it once).
	return Object.defineProperty(h, "value", { get: () => state.value }) as typeof h & { readonly value: T };
}

const $ = <E extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<E>(sel) as E;
const $$ = <E extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll<E>(sel));

describe("EcoTextField", () => {
	it("binds value both ways and wires label/for", () => {
		const h = withModel("Kiara", (v, set) => <EcoTextField label="Name" value={v} onChange={set} />);
		const input = $<HTMLInputElement>("input.input");
		expect(input.value).toBe("Kiara");
		expect($("label.field__l").getAttribute("for")).toBe(input.id);
		fireEvent.change(input, { target: { value: "Kiara Casmer" } });
		expect(h.changes).toHaveBeenLastCalledWith("Kiara Casmer");
		h.set("Priya Nair");
		expect(input.value).toBe("Priya Nair");
	});

	it("works uncontrolled and forwards its ref to the input", () => {
		const onChange = vi.fn();
		const ref = createRef<HTMLInputElement>();
		render(<EcoTextField ref={ref} label="Name" defaultValue="Ana" onChange={onChange} />);
		expect(ref.current).toBeInstanceOf(HTMLInputElement);
		expect(ref.current!.value).toBe("Ana");
		fireEvent.change(ref.current!, { target: { value: "Anaya" } });
		expect(onChange).toHaveBeenLastCalledWith("Anaya");
		expect(ref.current!.value).toBe("Anaya");
	});

	it("shows the hint, and the error replaces it", () => {
		const { rerender } = render(<EcoTextField label="Email" hint="Work address only." />);
		expect($(".field__hint").textContent).toBe("Work address only.");
		expect($(".field__err")).toBeNull();
		rerender(<EcoTextField label="Email" hint="Work address only." error="That address is missing a domain, like .com." />);
		expect($(".field__hint")).toBeNull();
		const err = $(".field__err");
		expect(err.textContent).toContain("missing a domain");
		const input = $("input");
		expect(input.getAttribute("aria-invalid")).toBe("true");
		expect(input.getAttribute("aria-describedby")).toBe(err.id);
	});

	it("renders the required mark and an icon box", () => {
		render(<EcoTextField label="Email" required icon="mail-line" />);
		expect($("i.req")).toBeTruthy();
		expect($(".ifield .ifield__ico.ri-mail-line")).toBeTruthy();
	});

	it("reveals a password with a pressed toggle that takes the end over iconEnd", () => {
		const { container } = render(
			<EcoTextField label="Password" type="password" reveal iconEnd="lock-line" hideLabel="Hide it" autoComplete="current-password" className="login" />,
		);
		const input = $("input.input");
		expect(input.getAttribute("type")).toBe("password");
		expect(input.getAttribute("autocomplete")).toBe("current-password");
		expect((container.firstChild as HTMLElement).classList).toContain("login");
		expect($(".ri-lock-line")).toBeNull();
		expect($(".ifield").classList).toContain("ifield--reveal");
		expect($(".ifield").classList).not.toContain("ifield--end");
		const btn = $("button.ifield__btn");
		expect(btn.getAttribute("type")).toBe("button");
		expect(btn.getAttribute("aria-pressed")).toBe("false");
		expect(btn.getAttribute("aria-label")).toBe("Show password");
		expect(btn.getAttribute("aria-controls")).toBe(input.id);
		expect($(".ri-eye-line", btn)).toBeTruthy();

		fireEvent.click(btn);
		expect(input.getAttribute("type")).toBe("text");
		expect(btn.getAttribute("aria-pressed")).toBe("true");
		expect(btn.getAttribute("aria-label")).toBe("Hide it");
		expect($(".ri-eye-off-line", btn)).toBeTruthy();

		fireEvent.click(btn);
		expect(input.getAttribute("type")).toBe("password");
	});

	it("ignores reveal on other types and keeps a leading icon beside it", () => {
		const { rerender } = render(<EcoTextField label="Email" type="email" reveal iconEnd="mail-line" />);
		expect($(".ifield__btn")).toBeNull();
		expect($(".ifield").classList).toContain("ifield--end");
		rerender(<EcoTextField label="Email" type="password" reveal iconEnd="mail-line" icon="lock-line" disabled />);
		expect($(".ifield__ico.ri-lock-line")).toBeTruthy();
		expect($<HTMLButtonElement>(".ifield__btn").disabled).toBe(true);
	});
});

describe("EcoSwitch", () => {
	it("is a native checkbox with role=switch whose label toggles it", () => {
		const h = withModel(false, (v, set) => <EcoSwitch label="Email me when a request is assigned" name="assign_mail" checked={v} onChange={set} />);
		const root = h.container.firstChild as HTMLElement;
		expect(root.tagName).toBe("LABEL");
		expect(root.classList).toContain("switch");
		const el = $<HTMLInputElement>("input");
		expect(el.type).toBe("checkbox");
		expect(el.getAttribute("role")).toBe("switch");
		expect(el.getAttribute("name")).toBe("assign_mail");
		expect(el.getAttribute("aria-checked")).toBe("false");
		expect($(".switch__b").textContent).toBe("Email me when a request is assigned");

		fireEvent.click($(".switch__b"));
		expect(h.value).toBe(true);
		expect(el.checked).toBe(true);
		expect(el.getAttribute("aria-checked")).toBe("true");
		expect($(".switch__track").getAttribute("aria-hidden")).toBe("true");
	});

	it("toggles from the keyboard: focusable, and Space's click flips it", () => {
		const h = withModel(true, (v, set) => <EcoSwitch label="Dark mode" checked={v} onChange={set} />);
		const el = $<HTMLInputElement>("input");
		el.focus();
		expect(document.activeElement).toBe(el);
		expect(el.tabIndex).toBe(0);
		// A browser turns Space on a focused checkbox into a click on it.
		fireEvent.keyDown(el, { key: " " });
		fireEvent.click(el);
		expect(h.value).toBe(false);
		expect(el.getAttribute("aria-checked")).toBe("false");
	});

	it("is busy and ignores input while loading, and wires the hint", () => {
		const view = (loading: boolean) => (v: boolean, set: (v: boolean) => void) => (
			<EcoSwitch label="Auto-renew" hint="Renews on the 1st of each month." loading={loading} size="sm" checked={v} onChange={set} />
		);
		const h = withModel(false, view(true));
		const root = h.container.firstChild as HTMLElement;
		expect(root.classList).toContain("switch--sm");
		expect(root.classList).toContain("is-busy");
		const el = $<HTMLInputElement>("input");
		expect(el.getAttribute("aria-busy")).toBe("true");
		expect(el.disabled).toBe(false);
		fireEvent.click(el);
		fireEvent.click($(".switch__b"));
		expect(el.checked).toBe(false);
		expect(h.changes).not.toHaveBeenCalled();
		expect(el.getAttribute("aria-describedby")).toBe($(".switch__h").id);

		h.update(view(false));
		expect(el.hasAttribute("aria-busy")).toBe(false);
		fireEvent.click(el);
		expect(h.value).toBe(true);
	});

	it("passes attributes and the ref to the input, honours disabled and id, and works uncontrolled", () => {
		const ref = createRef<HTMLInputElement>();
		const onChange = vi.fn();
		const { container, rerender } = render(<EcoSwitch ref={ref} id="sw-x" disabled aria-label="Notifications" className="row-switch" />);
		const root = container.firstChild as HTMLElement;
		expect(root.classList).toContain("row-switch");
		expect(root.classList).toContain("is-disabled");
		expect(root.hasAttribute("aria-label")).toBe(false);
		expect(ref.current?.getAttribute("aria-label")).toBe("Notifications");
		expect(ref.current?.id).toBe("sw-x");
		expect(ref.current?.disabled).toBe(true);
		expect($(".switch__b")).toBeNull();
		rerender(<></>);
		rerender(<EcoSwitch ref={ref} id="sw-x" aria-label="Notifications" defaultChecked onChange={onChange} />);
		expect(ref.current?.checked).toBe(true);
		fireEvent.click(ref.current!);
		expect(onChange).toHaveBeenLastCalledWith(false);
		expect(ref.current?.getAttribute("aria-checked")).toBe("false");
	});
});

describe("EcoTextarea", () => {
	it("counts characters and turns is-over past the limit", () => {
		const { rerender } = render(<EcoTextarea label="Reason" maxLength={5} value="abc" />);
		expect($(".charcount").textContent).toBe("3/5");
		expect($("textarea").hasAttribute("maxlength")).toBe(false);
		rerender(<EcoTextarea label="Reason" maxLength={5} value="abcdefg" />);
		expect($(".charcount").classList).toContain("is-over");
	});

	it("reports the text and forwards its ref", () => {
		const ref = createRef<HTMLTextAreaElement>();
		const h = withModel("", (v, set) => <EcoTextarea ref={ref} label="Reason" maxLength={10} value={v} onChange={set} />);
		fireEvent.change(ref.current!, { target: { value: "Because" } });
		expect(h.value).toBe("Because");
		expect($(".charcount").textContent).toBe("7/10");
	});
});

describe("EcoCheckbox / EcoCheckboxGroup", () => {
	it("sets indeterminate as a property", () => {
		const { rerender } = render(<EcoCheckbox label="All rows" indeterminate />);
		expect($<HTMLInputElement>("input").indeterminate).toBe(true);
		rerender(<EcoCheckbox label="All rows" />);
		expect($<HTMLInputElement>("input").indeterminate).toBe(false);
	});

	it("toggles uncontrolled, reports the checked state and forwards its ref", () => {
		const onChange = vi.fn();
		const ref = createRef<HTMLInputElement>();
		render(<EcoCheckbox ref={ref} label="Agree" defaultChecked={false} onChange={onChange} />);
		fireEvent.click(screen.getByText("Agree"));
		expect(onChange).toHaveBeenLastCalledWith(true);
		expect(ref.current?.checked).toBe(true);
	});

	it("keeps an array model", () => {
		const options = [
			{ label: "Request", value: "request" },
			{ label: "Owner", value: "owner" },
			{ label: "Status history", value: "history" },
		];
		const h = withModel<string[]>(["request"], (v, set) => <EcoCheckboxGroup label="Columns to export" options={options} value={v} onChange={set} />);
		const boxes = $$<HTMLInputElement>("input.cbox");
		expect(boxes[0].checked).toBe(true);
		fireEvent.click(boxes[2]);
		expect(h.value).toEqual(["request", "history"]);
		fireEvent.click(boxes[0]);
		expect(h.value).toEqual(["history"]);
	});

	it("shows one error for the group and marks every box invalid", () => {
		const { container } = render(
			<EcoCheckboxGroup
				label="Notify by"
				row
				error="Choose at least one way to be notified."
				options={[
					{ label: "Email", value: "email" },
					{ label: "SMS", value: "sms" },
				]}
			/>,
		);
		expect((container.firstChild as HTMLElement).classList).toContain("checkgroup--row");
		expect($$(".field__err")).toHaveLength(1);
		expect($$('input[aria-invalid="true"]')).toHaveLength(2);
	});
});

describe("EcoOtpField", () => {
	it("fills every box from a paste and calls onComplete", () => {
		const onComplete = vi.fn();
		const h = withModel("", (v, set) => <EcoOtpField length={6} value={v} onChange={set} onComplete={onComplete} />);
		fireEvent.paste($$("input.otp__d")[0], { clipboardData: { getData: () => "428 913" } });
		expect(h.value).toBe("428913");
		expect(onComplete).toHaveBeenCalledWith("428913");
		expect($$(".otp__d.is-filled")).toHaveLength(6);
	});

	it("advances on input and goes back on Backspace", () => {
		const h = withModel("", (v, set) => <EcoOtpField length={4} value={v} onChange={set} />);
		const boxes = () => $$<HTMLInputElement>("input.otp__d");
		fireEvent.change(boxes()[0], { target: { value: "4" } });
		expect(h.value).toBe("4");
		expect(document.activeElement).toBe(boxes()[1]);
		fireEvent.change(boxes()[1], { target: { value: "2" } });
		expect(document.activeElement).toBe(boxes()[2]);
		fireEvent.keyDown(boxes()[2], { key: "Backspace" });
		expect(h.value).toBe("4");
		expect(document.activeElement).toBe(boxes()[1]);
	});

	it("ignores non-digits", () => {
		const onChange = vi.fn();
		render(<EcoOtpField length={4} value="" onChange={onChange} />);
		const box = $$<HTMLInputElement>("input.otp__d")[0];
		fireEvent.change(box, { target: { value: "a" } });
		expect(onChange).not.toHaveBeenCalled();
		expect(box.value).toBe("");
	});

	it("overwrites a filled box, and its ref focuses the first empty box", () => {
		const ref = createRef<EcoOtpFieldHandle>();
		const h = withModel("12", (v, set) => <EcoOtpField ref={ref} length={4} value={v} onChange={set} />);
		fireEvent.keyDown($$("input.otp__d")[0], { key: "7" });
		expect(h.value).toBe("72");
		act(() => ref.current?.focus());
		expect(document.activeElement).toBe($$("input.otp__d")[2]);
	});
});

describe("EcoSelect", () => {
	const options = [
		{ label: "Amsterdam · 6 bays", value: "ams" },
		{ label: "Dublin · 3 bays", value: "dub" },
		{ label: "Leeds · 5 bays", value: "lds" },
		{ label: "Lyon", value: "lyo", disabled: true, hint: "Closed for refit" },
		{ label: "Rotterdam · 8 bays", value: "rtm" },
	];
	type Props = Partial<Parameters<typeof EcoSelect<string>>[0]>;

	function mountSelect(value: string | null = null, props: Props = {}) {
		const view = (p: Props) => (v: string | null, set: (v: string | null) => void) => <EcoSelect label="Site" options={options} placeholder="Choose a site" {...p} value={v} onChange={set} />;
		const h = withModel<string | null>(value, view(props));
		return Object.assign(h, { props: (p: Props) => h.update(view({ ...props, ...p })) });
	}
	const btn = () => $<HTMLButtonElement>("button.selbtn");
	const shown = () => $$(".menu__opt").map((o) => $(".lbl", o).textContent);

	it("opens with ArrowDown, skips disabled options and selects with Enter", () => {
		const h = mountSelect();
		expect(btn().getAttribute("data-placeholder")).toBe("");
		fireEvent.keyDown(btn(), { key: "ArrowDown" });
		expect(btn().getAttribute("aria-expanded")).toBe("true");
		expect($(".menu--select").classList).toContain("is-open");
		expect($$(".menu__opt")[0].classList).toContain("is-hi");
		fireEvent.keyDown(btn(), { key: "ArrowDown" });
		fireEvent.keyDown(btn(), { key: "ArrowDown" });
		fireEvent.keyDown(btn(), { key: "ArrowDown" }); // skips Lyon (disabled)
		const hi = $(".menu__opt.is-hi");
		expect(hi.textContent).toContain("Rotterdam");
		expect(btn().getAttribute("aria-activedescendant")).toBe(hi.id);
		fireEvent.keyDown(btn(), { key: "Enter" });
		expect(h.value).toBe("rtm");
		expect(btn().getAttribute("aria-expanded")).toBe("false");
		expect($(".selbtn__v").textContent).toBe("Rotterdam · 8 bays");
		expect(btn().hasAttribute("data-placeholder")).toBe(false);
	});

	it("type-ahead jumps, Escape closes and returns focus", () => {
		const h = mountSelect("ams");
		fireEvent.click(btn());
		fireEvent.keyDown(btn(), { key: "l" });
		expect($(".menu__opt.is-hi").textContent).toContain("Leeds");
		fireEvent.keyDown(btn(), { key: "Escape" });
		expect(btn().getAttribute("aria-expanded")).toBe("false");
		expect(h.value).toBe("ams");
		expect(document.activeElement).toBe(btn());
	});

	it("opens on ArrowUp at the last option while nothing is chosen, and reports open", () => {
		const onOpenChange = vi.fn();
		mountSelect(null, { onOpenChange });
		fireEvent.keyDown(btn(), { key: "ArrowUp" });
		expect($(".menu__opt.is-hi").textContent).toContain("Rotterdam");
		expect(onOpenChange).toHaveBeenLastCalledWith(true);
	});

	it("closes on an outside click", () => {
		mountSelect();
		fireEvent.click(btn());
		expect(btn().getAttribute("aria-expanded")).toBe("true");
		fireEvent.mouseDown(document.body);
		expect(btn().getAttribute("aria-expanded")).toBe("false");
	});

	it("chooses with a click and highlights on hover", () => {
		const h = mountSelect();
		fireEvent.click(btn());
		const opts = $$(".menu__opt");
		fireEvent.mouseMove(opts[2]);
		expect(opts[2].classList).toContain("is-hi");
		fireEvent.mouseMove(opts[3]); // disabled: no highlight
		expect(opts[3].classList).not.toContain("is-hi");
		fireEvent.click(opts[3]);
		expect(h.value).toBeNull();
		fireEvent.click(opts[1]);
		expect(h.value).toBe("dub");
		expect(btn().getAttribute("aria-expanded")).toBe("false");
	});

	const mountSearch = (props: Props = {}, value: string | null = null) => mountSelect(value, { searchable: true, ...props });
	const find = () => $<HTMLInputElement>(".menu__find input");

	it("searchable: the search box is the combobox, takes focus and filters on label and hint", () => {
		mountSearch();
		const list = $("[role='listbox']");
		// The trigger stays a plain button that opens a listbox.
		expect(btn().hasAttribute("role")).toBe(false);
		expect(btn().getAttribute("aria-haspopup")).toBe("listbox");
		expect(find().getAttribute("role")).toBe("combobox");
		expect(find().getAttribute("aria-autocomplete")).toBe("list");
		expect(find().getAttribute("aria-controls")).toBe(list.id);
		expect(find().getAttribute("aria-labelledby")).toBe(list.getAttribute("aria-labelledby"));
		expect(find().getAttribute("aria-expanded")).toBe("false");
		expect(find().getAttribute("placeholder")).toBe("Search");

		fireEvent.click(btn());
		expect(document.activeElement).toBe(find());
		expect(find().getAttribute("aria-expanded")).toBe("true");
		expect(btn().hasAttribute("aria-activedescendant")).toBe(false);

		fireEvent.change(find(), { target: { value: "AM" } });
		expect(shown()).toEqual(["Amsterdam · 6 bays", "Rotterdam · 8 bays"]);
		fireEvent.change(find(), { target: { value: "refit" } }); // matches Lyon's hint
		expect(shown()).toEqual(["Lyon"]);
		fireEvent.change(find(), { target: { value: "  " } });
		expect(shown()).toHaveLength(options.length);
	});

	it("searchable: arrows, Home and End move the highlight from the search box; Enter chooses", () => {
		const h = mountSearch();
		fireEvent.click(btn());
		fireEvent.change(find(), { target: { value: "bays" } }); // every site but Lyon
		const hi = () => $(".menu__opt.is-hi");
		expect(hi().textContent).toContain("Amsterdam");
		expect(find().getAttribute("aria-activedescendant")).toBe(hi().id);
		fireEvent.keyDown(find(), { key: "End" });
		expect(hi().textContent).toContain("Rotterdam");
		fireEvent.keyDown(find(), { key: "ArrowUp" });
		expect(hi().textContent).toContain("Leeds");
		fireEvent.keyDown(find(), { key: "Home" });
		expect(hi().textContent).toContain("Amsterdam");
		fireEvent.keyDown(find(), { key: "ArrowDown" });
		expect(hi().textContent).toContain("Dublin");
		expect(find().getAttribute("aria-activedescendant")).toBe(hi().id);
		fireEvent.keyDown(find(), { key: "Enter" });
		expect(h.value).toBe("dub");
		expect(btn().getAttribute("aria-expanded")).toBe("false");
		expect(document.activeElement).toBe(btn());
		// The query resets once the list closes.
		expect(find().value).toBe("");
		expect(shown()).toHaveLength(options.length);
	});

	it("searchable: Escape closes and returns focus to the trigger, Tab closes", () => {
		const h = mountSearch();
		fireEvent.click(btn());
		fireEvent.change(find(), { target: { value: "dub" } });
		fireEvent.keyDown(find(), { key: "Escape" });
		expect(btn().getAttribute("aria-expanded")).toBe("false");
		expect(document.activeElement).toBe(btn());
		expect(h.value).toBeNull();

		fireEvent.click(btn());
		fireEvent.keyDown(find(), { key: "Tab" });
		expect(btn().getAttribute("aria-expanded")).toBe("false");
	});

	it("searchable: typing on the closed trigger opens the list with the character in the box", () => {
		mountSearch();
		fireEvent.keyDown(btn(), { key: "r" });
		expect(btn().getAttribute("aria-expanded")).toBe("true");
		expect(find().value).toBe("r");
		expect(document.activeElement).toBe(find());
		expect($(".menu__opt.is-hi").textContent).toContain("Amsterdam");
	});

	it("filter accepts a function", () => {
		mountSearch({ filter: (o, q) => o.label.startsWith(q) });
		fireEvent.click(btn());
		fireEvent.change(find(), { target: { value: "L" } });
		expect(shown()).toEqual(["Leeds · 5 bays", "Lyon"]);
	});

	it("filter={false} leaves options to the parent and calls onSearch as the query changes", () => {
		const onSearch = vi.fn();
		const h = mountSearch({ filter: false, onSearch }, "ams");
		fireEvent.click(btn());
		fireEvent.change(find(), { target: { value: "dub" } });
		expect(onSearch.mock.calls).toEqual([["dub"]]);
		expect(shown()).toHaveLength(options.length); // not filtered locally

		// The parent loads, then answers with results that leave out the chosen option.
		h.props({ loading: true });
		expect($("[role='status']").textContent).toBe("Loading options…");
		h.props({ loading: false, options: [options[1]] });
		expect(shown()).toEqual(["Dublin · 3 bays"]);
		expect($(".menu__opt.is-hi").textContent).toContain("Dublin");
		// The trigger keeps the chosen label.
		expect($(".selbtn__v").textContent).toBe("Amsterdam · 6 bays");

		fireEvent.keyDown(find(), { key: "Escape" });
		expect(onSearch.mock.calls).toEqual([["dub"], [""]]);
	});

	it("an equal options array from a re-rendering parent keeps the highlight", () => {
		const h = mountSelect(null);
		fireEvent.keyDown(btn(), { key: "ArrowUp" }); // last option
		h.props({ options: options.map((o) => ({ ...o })) });
		expect($(".menu__opt.is-hi").textContent).toContain("Rotterdam");
	});

	it("loading shows a status row instead of the options and marks the listbox busy", () => {
		const h = mountSearch({ loading: true, loadingText: "Finding sites…" });
		expect($("[role='listbox']").getAttribute("aria-busy")).toBe("true");
		fireEvent.click(btn());
		const status = $("[role='status']");
		expect(status.textContent).toBe("Finding sites…");
		expect(status.classList).toContain("menu__empty");
		expect($$(".menu__opt")).toHaveLength(0);
		fireEvent.keyDown(find(), { key: "Enter" });
		expect(h.value).toBeNull();
	});

	it("empty: says No options, No matches, or emptyText", () => {
		const h = mountSearch({ options: [] });
		fireEvent.click(btn());
		expect($(".menu__empty").textContent).toBe("No options");
		h.props({ options });
		expect($(".menu__empty")).toBeNull();
		expect($("[role='status']").textContent).toBe("");
		fireEvent.change(find(), { target: { value: "zzz" } });
		expect($(".menu__empty").textContent).toBe("No matches");
		h.props({ options, emptyText: "No site by that name" });
		expect($(".menu__empty").textContent).toBe("No site by that name");
	});

	it("clearable: the × clears without opening and returns focus to the trigger", () => {
		const onClear = vi.fn();
		const h = mountSelect("dub", { clearable: true, clearLabel: "Clear site", onClear });
		const x = $("button.select__x");
		expect(x.getAttribute("aria-label")).toBe("Clear site");
		expect(x.parentElement).toBe(btn().parentElement);
		expect($(".select").classList).toContain("has-clear");
		fireEvent.click(x);
		expect(h.value).toBeNull();
		expect(onClear).toHaveBeenCalledTimes(1);
		expect(btn().getAttribute("aria-expanded")).toBe("false");
		expect(document.activeElement).toBe(btn());
		expect($("button.select__x")).toBeNull();
		expect(btn().getAttribute("data-placeholder")).toBe("");
	});

	it("clearable: Delete and Backspace on the closed trigger clear; not when disabled", () => {
		const onClear = vi.fn();
		const h = mountSelect("dub", { clearable: true, onClear });
		fireEvent.keyDown(btn(), { key: "Delete" });
		expect(h.value).toBeNull();
		h.set("lds");
		fireEvent.keyDown(btn(), { key: "Backspace" });
		expect(h.value).toBeNull();
		expect(onClear).toHaveBeenCalledTimes(2);
		expect(btn().getAttribute("aria-expanded")).toBe("false");

		h.set("lds");
		h.props({ disabled: true });
		expect($("button.select__x")).toBeNull();
		fireEvent.keyDown(btn(), { key: "Delete" });
		expect(h.value).toBe("lds");

		// Without clearable, Delete does nothing.
		h.props({ disabled: false, clearable: false });
		fireEvent.keyDown(btn(), { key: "Delete" });
		expect(h.value).toBe("lds");
	});

	it("works uncontrolled, and with a controlled open", () => {
		const onChange = vi.fn();
		const { rerender } = render(<EcoSelect label="Site" options={options} defaultValue="ams" onChange={onChange} />);
		fireEvent.click(btn());
		fireEvent.click($$(".menu__opt")[4]);
		expect(onChange).toHaveBeenLastCalledWith("rtm");
		expect($(".selbtn__v").textContent).toBe("Rotterdam · 8 bays");
		rerender(<EcoSelect label="Site" options={options} defaultValue="ams" open />);
		expect(btn().getAttribute("aria-expanded")).toBe("true");
	});

	it("renders value and option slots through renderValue / renderOption", () => {
		render(
			<EcoSelect
				label="Site"
				options={options}
				value="dub"
				renderValue={({ option }) => <b>{option?.value}</b>}
				renderOption={({ option, selected }) => <em>{selected ? `* ${option.label}` : option.label}</em>}
			/>,
		);
		expect($(".selbtn__v b").textContent).toBe("dub");
		expect($$(".menu__opt em")[1].textContent).toBe("* Dublin · 3 bays");
	});
});

describe("EcoSelectButton", () => {
	const blocks = [
		{ label: "Block A", value: "a", hint: "9 rooms, 4 unassigned" },
		{ label: "Block B", value: "b" },
		{ label: "Block C", value: "c", disabled: true },
		{ label: "Annex", value: "x" },
	];

	it("opens from the keyboard onto the chosen option, moves, type-ahead, and chooses", () => {
		const h = withModel<string | null>("b", (v, set) => <EcoSelectButton label="Block" options={blocks} value={v} onChange={set} />);
		const trigger = $<HTMLButtonElement>("button.selbtn");
		expect(trigger.getAttribute("aria-labelledby")?.split(" ")).toHaveLength(2);
		fireEvent.keyDown(trigger, { key: "ArrowDown" });
		expect(trigger.getAttribute("aria-expanded")).toBe("true");
		const items = $$<HTMLButtonElement>(".menu__opt");
		expect(document.activeElement).toBe(items[1]);
		fireEvent.keyDown(items[1], { key: "ArrowDown" }); // skips the disabled Block C
		expect(document.activeElement).toBe(items[3]);
		fireEvent.keyDown(items[3], { key: "b" });
		expect(document.activeElement).toBe(items[0]);
		fireEvent.click(items[0]);
		expect(h.value).toBe("a");
		expect(trigger.textContent).toBe("Block A · 9 rooms, 4 unassigned");
		expect(trigger.getAttribute("aria-expanded")).toBe("false");
		expect(document.activeElement).toBe(trigger);
	});

	it("Escape closes and returns focus; aria-label names a trigger without a label", () => {
		const onOpenChange = vi.fn();
		render(<EcoSelectButton aria-label="Block" options={blocks} onOpenChange={onOpenChange} />);
		const trigger = $<HTMLButtonElement>("button.selbtn");
		// Named by the aria-label and what the trigger shows (WCAG 2.5.3), through aria-labelledby.
		expect(trigger.getAttribute("aria-label")).toBeNull();
		expect(screen.getByRole("button", { name: `Block ${trigger.textContent}` })).toBe(trigger);
		expect(trigger.getAttribute("data-placeholder")).toBe("");
		fireEvent.click(trigger);
		expect(onOpenChange).toHaveBeenLastCalledWith(true);
		fireEvent.keyDown(document.activeElement!, { key: "Escape" });
		expect(trigger.getAttribute("aria-expanded")).toBe("false");
		expect(document.activeElement).toBe(trigger);
	});
});

describe("EcoCycleSelect", () => {
	it("opens onto the chosen cycle and chooses another", () => {
		const cycles = [
			{ label: "2026–27", value: "2026" },
			{ label: "2027–28", value: "2027" },
		];
		const h = withModel<string | null>("2027", (v, set) => <EcoCycleSelect label="Cycle" options={cycles} value={v} onChange={set} />);
		const trigger = $<HTMLButtonElement>("button.cycbtn");
		expect(trigger.textContent).toBe("Cycle2027–28");
		fireEvent.click(trigger);
		expect($(".cycmenu").hasAttribute("data-open")).toBe(true);
		const items = $$<HTMLButtonElement>(".menu__opt");
		expect(document.activeElement).toBe(items[1]);
		fireEvent.keyDown(items[1], { key: "Home" });
		expect(document.activeElement).toBe(items[0]);
		fireEvent.click(items[0]);
		expect(h.value).toBe("2026");
		expect($(".cycmenu").hasAttribute("data-open")).toBe(false);
	});
});

describe("EcoChoicePills / EcoSegmented", () => {
	it("pills toggle values and call onAdd", () => {
		const onAdd = vi.fn();
		const days = [
			{ label: "Mon", value: 1 },
			{ label: "Tue", value: 2 },
		];
		const h = withModel<number[]>([1], (v, set) => <EcoChoicePills label="Days" options={days} value={v} onChange={set} addable onAdd={onAdd} />);
		const [mon, tue, add] = $$<HTMLButtonElement>("button");
		expect(mon.getAttribute("aria-pressed")).toBe("true");
		fireEvent.click(tue);
		expect(h.value).toEqual([1, 2]);
		fireEvent.click(mon);
		expect(h.value).toEqual([2]);
		fireEvent.click(add);
		expect(onAdd).toHaveBeenCalledTimes(1);
	});

	it("segmented chooses one, marks it, and works uncontrolled", () => {
		const onChange = vi.fn();
		render(
			<EcoSegmented
				label="Attendance"
				options={[
					{ label: "Present", value: "p", mark: "p", count: 3 },
					{ label: "Absent", value: "a", mark: "a" },
				]}
				defaultValue="p"
				onChange={onChange}
			/>,
		);
		const [p, a] = $$<HTMLButtonElement>("button");
		expect(p.className).toBe("on on--p");
		expect(p.textContent).toBe("Present 3");
		fireEvent.click(a);
		expect(onChange).toHaveBeenLastCalledWith("a");
		expect(a.getAttribute("aria-pressed")).toBe("true");
		expect(a.className).toBe("on on--a");
	});
});

describe("EcoDatePicker", () => {
	it("emits the chosen day as an ISO date", () => {
		const onChange = vi.fn();
		render(<EcoDatePicker label="Start date" value="2026-08-08" today="2026-08-03" onChange={onChange} />);
		const input = $<HTMLInputElement>("input.input");
		expect(input.value).toBe("08/08/2026");
		fireEvent.click(input);
		expect($(".cal__m").textContent).toBe("August 2026");
		expect($$(".cal__d")).toHaveLength(42);
		expect($(".cal__d.is-sel").textContent).toBe("8");
		expect($(".cal__d.is-today").textContent).toBe("3");
		expect($$(".cal__d.is-out")).toHaveLength(11);
		expect(document.activeElement).toBe($(".cal__d.is-sel"));

		const day20 = $$(".cal__d:not(.is-out)").find((b) => b.textContent === "20")!;
		fireEvent.click(day20);
		fireEvent.click($(".cal__foot .btn--primary"));
		expect(onChange).toHaveBeenLastCalledWith("2026-08-20");
	});

	it("moves by keyboard across months and respects max", () => {
		const onChange = vi.fn();
		render(<EcoDatePicker value="2026-08-31" max="2026-09-02" today="2026-08-03" onChange={onChange} />);
		fireEvent.keyDown($("input"), { key: "ArrowDown" });
		fireEvent.keyDown($(".cal__grid"), { key: "ArrowRight" });
		expect($(".cal__m").textContent).toBe("September 2026");
		expect($('.cal__d[tabindex="0"]').textContent).toBe("1");
		fireEvent.keyDown($(".cal__grid"), { key: "ArrowDown" }); // clamps to max
		const f = $('.cal__d[tabindex="0"]');
		expect(f.textContent).toBe("2");
		expect(document.activeElement).toBe(f);
		fireEvent.click(f);
		fireEvent.click($(".cal__foot .btn--primary"));
		expect(onChange).toHaveBeenLastCalledWith("2026-09-02");
		expect($(".cal")).toBeNull();
	});

	it("accepts a typed date, and flags one it cannot read", () => {
		const h = withModel("", (v, set) => <EcoDatePicker value={v} onChange={set} />);
		const input = $<HTMLInputElement>("input");
		fireEvent.change(input, { target: { value: "31/8/2026" } });
		expect(h.value).toBe("2026-08-31");
		expect(input.value).toBe("31/08/2026");
		fireEvent.change(input, { target: { value: "31/02/2026" } });
		expect(h.value).toBe("2026-08-31");
		expect(input.getAttribute("aria-invalid")).toBe("true");
		fireEvent.change(input, { target: { value: "" } });
		expect(h.value).toBe("");
		expect(input.hasAttribute("aria-invalid")).toBe(false);
	});

	it("Escape closes and returns focus to the field; Today picks today", () => {
		const onOpenChange = vi.fn();
		render(<EcoDatePicker today="2026-08-03" onOpenChange={onOpenChange} />);
		const input = $<HTMLInputElement>("input");
		fireEvent.click(input);
		expect(onOpenChange).toHaveBeenLastCalledWith(true);
		fireEvent.click($(".cal__foot .link"));
		expect($(".cal__d.is-sel").textContent).toBe("3");
		fireEvent.keyDown($(".cal__grid"), { key: "Escape" });
		expect(onOpenChange).toHaveBeenLastCalledWith(false);
		expect(document.activeElement).toBe(input);
	});
});

describe("EcoTimePicker", () => {
	it("opens onto the chosen time, moves with arrows and chooses", () => {
		const h = withModel("09:30", (v, set) => <EcoTimePicker label="Start" value={v} onChange={set} />);
		const input = $<HTMLInputElement>("input");
		expect(input.value).toBe("09:30 AM");
		fireEvent.click(input);
		const opts = $$<HTMLButtonElement>(".timeopt");
		expect($$(".timelist__sec").map((s) => s.textContent)).toEqual(["Morning", "Afternoon", "Evening"]);
		const on = $(".timeopt.on");
		expect(document.activeElement).toBe(on);
		expect(on.getAttribute("aria-selected")).toBe("true");
		fireEvent.keyDown(on, { key: "ArrowDown" });
		expect(document.activeElement).toBe(opts[4]);
		fireEvent.click(opts[4]);
		expect(h.value).toBe("10:00");
		expect(input.value).toBe("10:00 AM");
		expect(document.activeElement).toBe(input);
	});

	it("accepts typed times and follows hour12", () => {
		const h = withModel("", (v, set) => <EcoTimePicker value={v} onChange={set} />);
		const input = $<HTMLInputElement>("input");
		fireEvent.change(input, { target: { value: "2pm" } });
		expect(h.value).toBe("14:00");
		expect(input.value).toBe("02:00 PM");
		fireEvent.change(input, { target: { value: "25:00" } });
		expect(input.getAttribute("aria-invalid")).toBe("true");
		h.update((v, set) => <EcoTimePicker value={v} onChange={set} hour12={false} />);
		expect(input.value).toBe("14:00");
	});
});

describe("EcoSearchField / EcoNumberField", () => {
	it("calls onSearch on Enter and clears", () => {
		const onSearch = vi.fn();
		const onChange = vi.fn();
		const onClear = vi.fn();
		const { container } = render(<EcoSearchField value="north" variant="finder" onSearch={onSearch} onChange={onChange} onClear={onClear} />);
		const root = container.firstChild as HTMLElement;
		expect(root.classList).toContain("finder");
		expect(root.classList).toContain("has-value");
		fireEvent.keyDown($("input"), { key: "Enter" });
		expect(onSearch).toHaveBeenCalledWith("north");
		fireEvent.click($(".finder__x"));
		expect(onChange).toHaveBeenLastCalledWith("");
		expect(onClear).toHaveBeenCalledTimes(1);
		expect(document.activeElement).toBe($("input"));
	});

	it("clears on Escape uncontrolled, calls onFilter, and forwards its ref", () => {
		const onFilter = vi.fn();
		const ref = createRef<HTMLInputElement>();
		render(<EcoSearchField ref={ref} variant="finder" defaultValue="x" onFilter={onFilter} />);
		fireEvent.keyDown(ref.current!, { key: "Escape" });
		expect(ref.current!.value).toBe("");
		fireEvent.click($(".filb button"));
		expect(onFilter).toHaveBeenCalledTimes(1);
	});

	it("passes attributes and handlers to the input, className to the wrapper", () => {
		const seen: string[] = [];
		const onSearch = vi.fn();
		const { container } = render(
			<EcoSearchField
				value="ann"
				label="Search people"
				onSearch={onSearch}
				id="people-q"
				className="toolbar__q"
				role="combobox"
				aria-controls="people-list"
				aria-expanded="true"
				aria-activedescendant="people-opt-0"
				aria-autocomplete="list"
				onKeyDown={(e) => seen.push(e.key)}
			/>,
		);
		const root = container.firstElementChild!;
		expect(root.classList).toContain("toolbar__q");
		expect(root.hasAttribute("id")).toBe(false);
		expect(root.hasAttribute("role")).toBe(false);
		const input = $<HTMLInputElement>("input");
		expect(input.id).toBe("people-q");
		expect(input.getAttribute("role")).toBe("combobox");
		expect(input.getAttribute("aria-controls")).toBe("people-list");
		expect(input.getAttribute("aria-expanded")).toBe("true");
		expect(input.getAttribute("aria-activedescendant")).toBe("people-opt-0");
		expect(input.getAttribute("aria-autocomplete")).toBe("list");
		expect(input.classList).not.toContain("toolbar__q");
		// Both handlers run: the parent's and the field's own Enter.
		fireEvent.keyDown(input, { key: "Enter" });
		expect(seen).toEqual(["Enter"]);
		expect(onSearch).toHaveBeenCalledWith("ann");
	});

	it("leaves Enter and Escape to a parent handler that prevents the default", () => {
		const onSearch = vi.fn();
		const onClear = vi.fn();
		render(<EcoSearchField defaultValue="ann" onSearch={onSearch} onClear={onClear} onKeyDown={(e) => e.preventDefault()} />);
		fireEvent.keyDown($("input"), { key: "Enter" });
		fireEvent.keyDown($("input"), { key: "Escape" });
		expect(onSearch).not.toHaveBeenCalled();
		expect(onClear).not.toHaveBeenCalled();
		expect($<HTMLInputElement>("input").value).toBe("ann");
	});

	it("clears the value and marks the input invalid for text that is not a number", () => {
		const h = withModel<number | null>(12, (v, set) => <EcoNumberField label="Price" value={v} onChange={set} />);
		const input = $<HTMLInputElement>("input");
		fireEvent.change(input, { target: { value: "12a" } });
		expect(h.value).toBeNull();
		expect(input.value).toBe("12a");
		expect(input.getAttribute("aria-invalid")).toBe("true");
		fireEvent.change(input, { target: { value: "1,250" } });
		expect(h.value).toBe(1250);
		expect(input.hasAttribute("aria-invalid")).toBe(false);
		// On the way to a number: empty value, but not flagged while typing.
		fireEvent.change(input, { target: { value: "-" } });
		expect(h.value).toBeNull();
		expect(input.hasAttribute("aria-invalid")).toBe(false);
		fireEvent.change(input, { target: { value: "12." } });
		expect(h.value).toBe(12);
	});

	it("uses a decimal keypad for fractional steps and keeps a passed inputMode", () => {
		const { unmount } = render(<EcoNumberField defaultValue={3} />);
		expect($("input").getAttribute("inputmode")).toBe("numeric");
		unmount();
		const frac = render(<EcoNumberField defaultValue={2.5} step={0.5} stepper />);
		expect($("input").getAttribute("inputmode")).toBe("decimal");
		frac.unmount();
		render(<EcoNumberField defaultValue={18} inputMode="decimal" />);
		expect($("input").getAttribute("inputmode")).toBe("decimal");
	});

	it("with clamp, pulls a typed figure back into min/max when the field is left", () => {
		const blurs: string[] = [];
		const h = withModel<number | null>(10, (v, set) => <EcoNumberField value={v} onChange={set} min={1} max={40} clamp onBlur={() => blurs.push("blur")} />);
		const input = $<HTMLInputElement>("input");
		fireEvent.change(input, { target: { value: "400" } });
		expect(h.value).toBe(400); // not while typing
		fireEvent.blur(input);
		expect(h.value).toBe(40);
		expect(input.value).toBe("40");
		fireEvent.change(input, { target: { value: "0" } });
		fireEvent.blur(input);
		expect(h.value).toBe(1);
		expect(input.value).toBe("1");
		fireEvent.change(input, { target: { value: "25" } });
		fireEvent.blur(input);
		expect(h.value).toBe(25);
		fireEvent.change(input, { target: { value: "" } });
		fireEvent.blur(input);
		expect(h.value).toBeNull();
		expect(input.value).toBe("");
		// The app's own blur handler still runs.
		expect(blurs).toHaveLength(4);
	});

	it("flags a figure outside min/max instead of changing it", () => {
		const h = withModel<number | null>(10, (v, set) => <EcoNumberField value={v} onChange={set} min={0} max={50} label="Marks" hint="0–50" />);
		const input = $<HTMLInputElement>("input");
		// Above a non-negative max is wrong at once: more digits never bring it back.
		fireEvent.focus(input);
		fireEvent.change(input, { target: { value: "55" } });
		expect(h.value).toBe(55);
		expect(input.getAttribute("aria-invalid")).toBe("true");
		expect(document.body.textContent).toContain("Enter a number from 0 to 50.");
		fireEvent.blur(input);
		expect(h.value).toBe(55); // never silently becomes 50
		expect(input.value).toBe("55");
		const described = input.getAttribute("aria-describedby")!.split(" ")[0];
		expect(document.getElementById(described)!.textContent).toBe("Enter a number from 0 to 50.");
		fireEvent.focus(input);
		fireEvent.change(input, { target: { value: "42" } });
		fireEvent.blur(input);
		expect(input.getAttribute("aria-invalid")).toBeNull();
		expect(document.body.textContent).toContain("0–50");
	});

	it("judges below min only once the field is left, and takes a custom range error", () => {
		withModel<number | null>(null, (v, set) => <EcoNumberField value={v} onChange={set} min={10} rangeError="At least 10 seats." />);
		const input = $<HTMLInputElement>("input");
		fireEvent.focus(input);
		fireEvent.change(input, { target: { value: "1" } }); // on the way to "12"
		expect(input.getAttribute("aria-invalid")).toBeNull();
		fireEvent.blur(input);
		expect(input.getAttribute("aria-invalid")).toBe("true");
		expect(document.body.textContent).toContain("At least 10 seats.");
	});

	it("lets the caller's own error win over the range error", () => {
		withModel<number | null>(99, (v, set) => <EcoNumberField value={v} onChange={set} max={50} error="Marks are locked." />);
		expect(document.body.textContent).toContain("Marks are locked.");
		expect(document.body.textContent).not.toContain("Enter 50 or less.");
	});

	it("leaves a typed figure alone on blur without bounds", () => {
		const h = withModel<number | null>(3, (v, set) => <EcoNumberField value={v} onChange={set} />);
		fireEvent.change($("input"), { target: { value: "-900" } });
		fireEvent.blur($("input"));
		expect(h.value).toBe(-900);
	});

	it("steps within bounds and disables at the end", () => {
		const h = withModel<number | null>(299, (v, set) => <EcoNumberField value={v} onChange={set} min={5} max={300} stepper unit="sec" />);
		fireEvent.click($(".stepper__b--up"));
		expect(h.value).toBe(300);
		expect($<HTMLButtonElement>(".stepper__b--up").disabled).toBe(true);
		expect($(".input__unit").textContent).toBe("sec");
	});

	it("parses typed numbers, nudges with arrows and follows the value from outside", () => {
		const h = withModel<number | null>(null, (v, set) => <EcoNumberField value={v} onChange={set} step={0.5} min={0} />);
		const input = $<HTMLInputElement>("input");
		fireEvent.change(input, { target: { value: "1,200" } });
		expect(h.value).toBe(1200);
		expect(input.value).toBe("1,200");
		fireEvent.change(input, { target: { value: "1." } });
		expect(h.value).toBe(1);
		fireEvent.keyDown(input, { key: "ArrowUp" });
		expect(h.value).toBe(1.5);
		expect(input.value).toBe("1.5");
		fireEvent.change(input, { target: { value: "" } });
		expect(h.value).toBeNull();
		fireEvent.keyDown(input, { key: "ArrowDown" });
		expect(h.value).toBe(0);
		h.set(42);
		expect(input.value).toBe("42");
	});
});

describe("EcoEmailField", () => {
	it("checks on blur, clears once valid, and an error you pass wins", () => {
		const onValidate = vi.fn();
		const h = withModel("", (v, set) => <EcoEmailField label="Email" value={v} onChange={set} onValidate={onValidate} />);
		const input = $<HTMLInputElement>("input");
		expect(input.getAttribute("type")).toBe("email");
		expect(input.getAttribute("autocomplete")).toBe("email");
		fireEvent.input(input, { target: { value: "kiara" } });
		expect($(".field__err")).toBeNull(); // never while typing
		fireEvent.blur(input);
		expect(onValidate).toHaveBeenLastCalledWith(false);
		expect($(".field__err").textContent).toBe("That address is missing an @, like name@company.com.");
		fireEvent.input(input, { target: { value: "kiara@northwind.com" } });
		expect(h.value).toBe("kiara@northwind.com");
		expect($(".field__err")).toBeNull();
		h.update((v, set) => <EcoEmailField label="Email" value={v} onChange={set} error="Already invited." />);
		expect($(".field__err").textContent).toBe("Already invited.");
	});
});

describe("EcoPhoneField", () => {
	const codes = [{ code: "+1", label: "United States" }, { code: "+44", label: "United Kingdom" }, { code: "+91" }];

	it("opens the dial codes onto the current one and picks another", () => {
		const onCodeChange = vi.fn();
		render(<EcoPhoneField label="Phone" codes={codes} defaultCode="+44" onCodeChange={onCodeChange} />);
		const cc = $<HTMLButtonElement>(".phonefield__cc");
		expect(cc.getAttribute("aria-label")).toBe("Dial code, currently +44");
		fireEvent.keyDown(cc, { key: "ArrowDown" });
		expect(cc.getAttribute("aria-expanded")).toBe("true");
		const items = $$<HTMLButtonElement>(".menu__opt");
		expect(document.activeElement).toBe(items[1]);
		fireEvent.keyDown(items[1], { key: "ArrowDown" });
		expect(document.activeElement).toBe(items[2]);
		fireEvent.keyDown(items[2], { key: "End" });
		fireEvent.click(items[2]);
		expect(onCodeChange).toHaveBeenLastCalledWith("+91");
		expect(cc.textContent).toBe("+91");
		expect(cc.getAttribute("aria-expanded")).toBe("false");
		expect(document.activeElement).toBe(cc);
	});

	it("reports the number, forwards its ref, and has no menu without codes", () => {
		const ref = createRef<HTMLInputElement>();
		const h = withModel("", (v, set) => <EcoPhoneField ref={ref} value={v} onChange={set} />);
		expect(ref.current?.getAttribute("aria-label")).toBe("Phone number");
		fireEvent.change(ref.current!, { target: { value: "98765 43210" } });
		expect(h.value).toBe("98765 43210");
		fireEvent.click($(".phonefield__cc"));
		expect($(".menu")).toBeNull();
		expect($(".phonefield__cc").tagName).toBe("SPAN");
	});
});

describe("EcoComposer", () => {
	it("sends with the button or Ctrl+Enter, then clears", () => {
		const onSend = vi.fn();
		const onSchedule = vi.fn();
		const h = withModel("", (v, set) => <EcoComposer value={v} onChange={set} onSend={onSend} onSchedule={onSchedule} />);
		const send = $<HTMLButtonElement>(".btn--primary");
		expect(send.disabled).toBe(true);
		fireEvent.change($("textarea"), { target: { value: "On it." } });
		expect(send.disabled).toBe(false);
		fireEvent.click($(".split-btn__c"));
		expect(onSchedule).toHaveBeenCalledTimes(1);
		fireEvent.keyDown($("textarea"), { key: "Enter", ctrlKey: true });
		expect(onSend).toHaveBeenCalledWith("On it.");
		expect(h.value).toBe("");
	});

	it("keeps the draft without clearOnSend, and forwards its ref", () => {
		const onSend = vi.fn();
		const ref = createRef<HTMLTextAreaElement>();
		render(<EcoComposer ref={ref} defaultValue="Draft" clearOnSend={false} onSend={onSend} />);
		fireEvent.keyDown(ref.current!, { key: "Enter", metaKey: true });
		expect(onSend).toHaveBeenCalledWith("Draft");
		expect(ref.current!.value).toBe("Draft");
	});
});

describe("EcoFileUpload", () => {
	const pdf = (name: string, size = 10) => new File(["x".repeat(size)], name, { type: "application/pdf", lastModified: 1 });

	it("queues picked files once, validates them, and removes", () => {
		const onFiles = vi.fn();
		const onRemove = vi.fn();
		const h = withModel<File[]>([], (v, set) => <EcoFileUpload label="Attachments" accept=".pdf" maxSize={100} value={v} onChange={set} onFiles={onFiles} onRemove={onRemove} />);
		expect($(".upload__t").textContent).toBe("Choose your files");
		const picker = $<HTMLInputElement>("input[type=file]");
		const a = pdf("a.pdf");
		const big = pdf("big.pdf", 500);
		fireEvent.change(picker, { target: { files: [a, big] } });
		expect(onFiles).toHaveBeenLastCalledWith([a, big]);
		expect(h.value).toEqual([a, big]);
		expect($(".upload__t").textContent).toBe("2 files selected");
		expect($("button.btn").textContent).toBe("Add more");
		expect($$(".uplist__item")).toHaveLength(2);
		expect($$(".uplist__err")[0].textContent).toBe("Choose a file under 100 B.");
		fireEvent.change(picker, { target: { files: [pdf("a.pdf")] } }); // same name, size and date
		expect(onFiles).toHaveBeenCalledTimes(1);
		fireEvent.click(screen.getByLabelText("Remove big.pdf"));
		expect(onRemove).toHaveBeenCalledWith(big);
		expect(h.value).toEqual([a]);
	});

	it("locks the queue while a file uploads, and shows drag state", () => {
		const a = pdf("a.pdf");
		render(<EcoFileUpload defaultValue={[a]} status={() => ({ state: "uploading", progress: 50 })} />);
		expect($<HTMLButtonElement>("button.btn").disabled).toBe(true);
		expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("50");
		expect($<HTMLButtonElement>("button[aria-label='Remove a.pdf']").disabled).toBe(true);
	});

	it("shows the drop state while files are dragged over", () => {
		render(<EcoFileUpload />);
		const panel = $(".upload");
		fireEvent.dragEnter(panel, { dataTransfer: { types: ["Files"], items: [{}] } });
		expect(panel.classList).toContain("is-dragover");
		expect($(".upload__t").textContent).toBe("Drop to add 1 file");
		fireEvent.dragLeave(panel);
		expect(panel.classList).not.toContain("is-dragover");
	});
});

describe("aria-describedby passed to a field", () => {
	it("keeps the caller's ids on the control when the field has no hint or error", () => {
		for (const ui of [
			<EcoTextField label="Age" aria-describedby="age-note" />,
			<EcoNumberField label="Age" aria-describedby="age-note" />,
			<EcoTextarea label="Age" aria-describedby="age-note" />,
		]) {
			const { container, unmount } = render(ui);
			expect(container.querySelector("input, textarea")!.getAttribute("aria-describedby")).toBe("age-note");
			// Not leaked onto the field wrapper.
			expect(container.querySelector(".field")!.hasAttribute("aria-describedby")).toBe(false);
			unmount();
		}
		render(<EcoSwitch label="Email me" aria-describedby="sw-note" />);
		expect($("input").getAttribute("aria-describedby")).toBe("sw-note");
	});

	it("merges the caller's ids after the field's own hint or error", () => {
		const { rerender } = render(<EcoTextField label="Age" hint="In years." aria-describedby="age-note" />);
		expect($("input").getAttribute("aria-describedby")).toBe(`${$(".field__hint").id} age-note`);
		rerender(<EcoTextField label="Age" hint="In years." error="Enter your age in years." aria-describedby="age-note" />);
		expect($("input").getAttribute("aria-describedby")).toBe(`${$(".field__err").id} age-note`);
	});

	it("merges them on a number field with a unit", () => {
		render(<EcoNumberField label="Age" unit="years" hint="18 to 70." aria-describedby="age-note" />);
		expect($("input").getAttribute("aria-describedby")).toBe(`${$(".field__hint").id} age-note`);
	});
});

describe("EcoPhoneField dial code", () => {
	it("shows a fixed dial code as text, out of the tab order, describing the number", () => {
		const { container } = render(<EcoPhoneField value="98765 43210" code="+91" label="Mobile" hint="For alerts." />);
		expect(container.querySelector("button")).toBeNull();
		expect(container.querySelector("[aria-haspopup]")).toBeNull();
		expect(container.querySelector('[role="menu"]')).toBeNull();
		const cc = $(".phonefield__cc");
		expect(cc.tagName).toBe("SPAN");
		expect(cc.textContent).toBe("+91");
		expect(cc.hasAttribute("tabindex")).toBe(false);
		const ids = $("input").getAttribute("aria-describedby")!.split(" ");
		expect(ids).toContain(cc.id);
		expect(ids).toHaveLength(2);
	});

	it("keeps the dial-code menu trigger when there are codes to choose from", () => {
		const onCodeChange = vi.fn();
		render(<EcoPhoneField defaultCode="+91" codes={[{ code: "+91" }, { code: "+44" }]} label="Mobile" onCodeChange={onCodeChange} />);
		const trigger = $("button.phonefield__cc");
		expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
		expect(trigger.getAttribute("aria-label")).toBe("Dial code, currently +91");
		expect($("input").hasAttribute("aria-describedby")).toBe(false);
		fireEvent.click(trigger);
		fireEvent.click($$(".menu__opt")[1]);
		expect(onCodeChange).toHaveBeenLastCalledWith("+44");
	});
});

describe("forms fixes (1.2.1)", () => {
	it("EcoDatePicker opened through a controlled open shows the chosen month", () => {
		function Host() {
			const [open, setOpen] = useState(true);
			return <EcoDatePicker value="2026-03-14" open={open} onOpenChange={setOpen} />;
		}
		const { unmount } = render(<Host />);
		expect(document.querySelector(".cal__head")!.textContent).toMatch(/March 2026/);
		fireEvent.click(document.querySelector('[aria-label="Next month"]')!);
		expect(document.querySelector(".cal__head")!.textContent).toMatch(/April 2026/);
		unmount();
	});

	it("EcoSearchField: the filter button's tooltip follows filterLabel", () => {
		const { container, unmount } = render(<EcoSearchField variant="finder" filterLabel="Filtrer" />);
		const btn = container.querySelector(".filb button")!;
		expect(btn.getAttribute("data-tip")).toBe("Filtrer");
		expect(btn.getAttribute("aria-label")).toBe("Filtrer");
		unmount();
	});

	it("EcoTimePicker: grouped options, one tab stop, aria-selected false on the rest", () => {
		const { container, unmount } = render(<EcoTimePicker value="13:00" start="11:00" end="14:00" step={60} open />);
		const listbox = container.querySelector('[role="listbox"]')!;
		for (const child of Array.from(listbox.children)) expect(["group", "option"]).toContain(child.getAttribute("role"));
		const groups = Array.from(listbox.querySelectorAll('[role="group"]'));
		expect(groups.map((g) => document.getElementById(g.getAttribute("aria-labelledby")!)?.textContent)).toEqual(["Morning", "Afternoon"]);
		const opts = Array.from(listbox.querySelectorAll('[role="option"]'));
		expect(opts.map((o) => o.getAttribute("aria-selected"))).toEqual(["false", "false", "true", "false"]);
		expect(opts.map((o) => o.getAttribute("tabindex"))).toEqual(["-1", "-1", "0", "-1"]);
		unmount();
	});

	it("EcoSelectButton without a label names its menu", () => {
		const options = [{ value: "a", label: "Alpha" }];
		const a = render(<EcoSelectButton options={options} aria-label="Sort by" />).container;
		expect(a.querySelector('[role="menu"]')!.getAttribute("aria-label")).toBe("Sort by");
		const b = render(<EcoSelectButton options={options} value="a" />).container;
		const by = b.querySelector('[role="menu"]')!.getAttribute("aria-labelledby")!;
		expect(b.querySelector("button.selbtn")!.id).toBe(by);
	});
});

describe("inline labels (1.2.2)", () => {
	// The body is a flex column (label over hint). Children placed straight in it made every
	// inline child a row of its own: "I agree to the / Terms / and / Privacy Policy".
	it.each([
		["EcoCheckbox", ".checkbox__b"],
		["EcoSwitch", ".switch__b"],
	])("%s keeps a label with inline links in one flow", (name, body) => {
		const label = (
			<>
				I agree to the <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>
			</>
		);
		const { container } = render(name === "EcoCheckbox" ? <EcoCheckbox>{label}</EcoCheckbox> : <EcoSwitch>{label}</EcoSwitch>);
		const b = container.querySelector(body)!;
		expect(b.children).toHaveLength(1);
		expect(b.children[0].tagName).toBe("SPAN");
		expect(b.children[0].querySelectorAll("a")).toHaveLength(2);
		expect(b.textContent).toBe("I agree to the Terms and Privacy Policy");
	});
});
