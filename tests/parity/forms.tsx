import { h } from "vue";
import type { ParityCase } from "./types";

/* ── shared fixtures ── */
const sites = [
	{ label: "Amsterdam · 6 bays", value: "ams" },
	{ label: "Dublin · 3 bays", value: "dub" },
	{ label: "Leeds · 5 bays", value: "lds" },
	{ label: "Lyon", value: "lyo", disabled: true, hint: "Closed for refit" },
	{ label: "Rotterdam · 8 bays", value: "rtm" },
];
const columns = [
	{ label: "Request", value: "request" },
	{ label: "Owner", value: "owner", hint: "The person it is assigned to." },
	{ label: "Status history", value: "history", disabled: true },
];
const blocks = [
	{ label: "Block A", value: "a", hint: "9 rooms, 4 unassigned" },
	{ label: "Block B", value: "b", count: 12 },
	{ label: "Block C", value: "c", disabled: true },
];
const days = [
	{ label: "Mon", value: 1 },
	{ label: "Tue", value: 2 },
	{ label: "Wed", value: 3, disabled: true },
	{ label: "Thu", value: 4 },
];
const register = [
	{ label: "Present", value: "p", mark: "p" as const, count: 24 },
	{ label: "Absent", value: "a", mark: "a" as const, count: 2 },
	{ label: "Late", value: "l", mark: "l" as const },
];
const cycles = [
	{ label: "2026–27", value: "2026" },
	{ label: "2027–28", value: "2027" },
	{ label: "2028–29", value: "2028", disabled: true },
];
const dialCodes = [{ code: "+1", label: "United States" }, { code: "+44", label: "United Kingdom" }, { code: "+91" }];

const pdf = new File(["%PDF-1.7 report"], "q3-report.pdf", { type: "application/pdf" });
const big = new File([new Uint8Array(3 * 1024 * 1024)], "scan.pdf", { type: "application/pdf" });
const sheet = new File(["a,b"], "budget.csv", { type: "text/csv" });
const empty = new File([], "blank.pdf", { type: "application/pdf" });
const notes = new File(["x".repeat(2048)], "notes.pdf", { type: "application/pdf" });
const saved = new File(["done"], "minutes.pdf", { type: "application/pdf" });
const queue = [pdf, big, sheet, empty, notes, saved];
const uploadStatus = (f: File) =>
	f === pdf
		? { state: "uploading" as const, progress: 40.4 }
		: f === notes
			? { state: "failed" as const, error: "The connection dropped. Try again." }
			: f === saved
				? { state: "saved" as const, label: "Already saved" }
				: undefined;

/**
 * Client-mode interaction, the same on both sides: once mounted, click `selector`; then drop the
 * `value` attributes React writes on controlled inputs (Vue's v-model sets the property only), so
 * the markup compares. The harness does both (`click`, `stripValueAttrs`), so no ref is needed and
 * React 18 (where a function component without forwardRef gets no ref) behaves like React 19.
 */
function clickAfterMount(selector: string): Pick<ParityCase, "mode" | "waitMs" | "click" | "stripValueAttrs"> {
	return { mode: "client", waitMs: 100, click: selector, stripValueAttrs: true };
}
function merge(c: ParityCase, extra: Pick<ParityCase, "mode" | "waitMs" | "click" | "stripValueAttrs">): ParityCase {
	return { ...c, ...extra };
}

export default [
	/* ── EcoField / EcoFieldGrid ── */
	{ name: "label for a control, hint", component: "EcoField", props: { label: "Workspace", hint: "Shown in the sidebar.", first: true, describedId: "ws-d" }, vue: { for: "ws" }, react: { htmlFor: "ws" }, children: "control" },
	{ name: "span label, required, error, label id", component: "EcoField", props: { label: "Name", required: true, hint: "Hidden by the error", error: "Enter a name.", labelId: "nm-l", describedId: "nm-d" }, children: "control" },
	{ name: "label, hint and error slots", component: "EcoField", slots: { label: "Custom label", error: "Custom error" }, children: "control" },
	{ name: "hint slot", component: "EcoField", props: { label: "Plain" }, slots: { hint: "Custom hint" }, children: "control" },
	{ name: "foot and after slots", component: "EcoField", props: { label: "Notes", hint: "Replaced by foot" }, slots: { foot: "Foot line", after: "After line" }, children: "control" },
	{ name: "no label", component: "EcoField", vue: { class: "extra" }, react: { className: "extra" }, children: "control" },
	{ name: "first", component: "EcoFieldGrid", props: { first: true }, children: "Two fields" },
	{ name: "default", component: "EcoFieldGrid", vue: { "data-x": "1" }, react: { "data-x": "1" }, children: "Two fields" },

	/* ── EcoTextField ── */
	{ name: "empty, required, placeholder", component: "EcoTextField", props: { label: "Email", required: true, type: "email", placeholder: "john@example.com", first: true }, vue: { autocomplete: "off" }, react: { autoComplete: "off" } },
	{ name: "filled", component: "EcoTextField", props: { label: "Name" }, vue: { modelValue: "Kiara Casmer" }, react: { value: "Kiara Casmer" } },
	{ name: "uncontrolled default", component: "EcoTextField", props: { label: "Name" }, vue: { modelValue: "Priya" }, react: { defaultValue: "Priya" } },
	{ name: "hint", component: "EcoTextField", props: { label: "Email", hint: "Work address only." } },
	{ name: "error replaces hint, leading icon", component: "EcoTextField", props: { label: "Email", icon: "mail-line", hint: "The address every notification goes to.", error: "That address is missing a domain, like .com." }, vue: { modelValue: "h.cole@example" }, react: { value: "h.cole@example" } },
	{ name: "trailing icon", component: "EcoTextField", props: { label: "Handle", iconEnd: "at-line" } },
	{ name: "password with reveal (takes the end over iconEnd)", component: "EcoTextField", props: { label: "Password", type: "password", reveal: true, iconEnd: "lock-line", hideLabel: "Hide it" }, vue: { modelValue: "secret" }, react: { value: "secret" } },
	{ name: "reveal with leading icon, disabled", component: "EcoTextField", props: { label: "Password", type: "password", reveal: true, icon: "lock-line", disabled: true } },
	{ name: "reveal ignored on other types", component: "EcoTextField", props: { label: "Email", type: "email", reveal: true, iconEnd: "mail-line" } },
	{ name: "disabled and readonly", component: "EcoTextField", props: { label: "Code", disabled: true }, vue: { readonly: true, modelValue: "X-1" }, react: { readOnly: true, value: "X-1" } },
	{ name: "invalid, own id, no label", component: "EcoTextField", props: { invalid: true, id: "own" } },
	{ name: "class and style to the field, attrs to the input", component: "EcoTextField", props: { label: "Email", name: "email" }, vue: { class: "login", style: "max-width: 360px", inputmode: "email" }, react: { className: "login", style: { maxWidth: "360px" }, inputMode: "email" } },
	{ name: "label slot", component: "EcoTextField", slots: { label: "Slotted label" } },

	/* ── EcoTextarea ── */
	{ name: "default", component: "EcoTextarea", props: { label: "Reason", placeholder: "Why is this needed?" } },
	{ name: "small with hint", component: "EcoTextarea", props: { label: "Summary", size: "sm", hint: "One sentence." }, vue: { modelValue: "Short." }, react: { value: "Short." } },
	{ name: "large with counter", component: "EcoTextarea", props: { label: "Handover", size: "lg" }, vue: { maxlength: 5, modelValue: "abc" }, react: { maxLength: 5, value: "abc" } },
	{ name: "counter over the limit, error", component: "EcoTextarea", props: { label: "Reason", error: "Keep it under 5 characters." }, vue: { maxlength: 5, modelValue: "abcdefg" }, react: { maxLength: 5, value: "abcdefg" } },
	{ name: "counter with hint", component: "EcoTextarea", props: { label: "Reason", hint: "Up to 200 characters.", required: true }, vue: { maxlength: 200 }, react: { maxLength: 200 } },
	{ name: "disabled, invalid, attrs", component: "EcoTextarea", props: { label: "Reason", disabled: true, invalid: true, name: "reason" }, vue: { class: "x", readonly: true }, react: { className: "x", readOnly: true } },

	/* ── EcoCheckbox / EcoCheckboxGroup ── */
	{ name: "unchecked", component: "EcoCheckbox", props: { label: "Unchecked" } },
	{ name: "checked", component: "EcoCheckbox", props: { label: "Checked" }, vue: { modelValue: true }, react: { checked: true } },
	{ name: "uncontrolled checked", component: "EcoCheckbox", props: { label: "Checked" }, vue: { modelValue: true }, react: { defaultChecked: true } },
	{ name: "hint, disabled", component: "EcoCheckbox", props: { label: "Send a weekly summary", hint: "Only workspace admins can turn this on.", disabled: true } },
	{ name: "slots", component: "EcoCheckbox", children: "Slotted label", slots: { hint: "Slotted hint" } },
	{ name: "invalid, value, name, indeterminate", component: "EcoCheckbox", props: { label: "All rows", invalid: true, value: "all", name: "rows", indeterminate: true } },
	{ name: "attrs on the label", component: "EcoCheckbox", props: { label: "A" }, vue: { class: "x", "data-x": "1" }, react: { className: "x", "data-x": "1" } },
	{ name: "group with a value", component: "EcoCheckboxGroup", props: { label: "Columns to export", options: columns, name: "cols" }, vue: { modelValue: ["request"] }, react: { value: ["request"] } },
	{ name: "group: row, required, error", component: "EcoCheckboxGroup", props: { label: "Notify by", required: true, row: true, error: "Choose at least one way to be notified.", options: columns.slice(0, 2) } },
	{ name: "group: hint, disabled, invalid, no label", component: "EcoCheckboxGroup", props: { hint: "Pick any.", disabled: true, invalid: true, options: columns } },
	{ name: "group: legend slot", component: "EcoCheckboxGroup", props: { options: columns.slice(0, 1) }, slots: { label: "Slotted legend" } },

	/* ── EcoSwitch ── */
	{ name: "off", component: "EcoSwitch", props: { label: "Email me when a request is assigned", name: "assign_mail" } },
	{ name: "on, hint", component: "EcoSwitch", props: { label: "Auto-renew", hint: "Renews on the 1st of each month." }, vue: { modelValue: true }, react: { checked: true } },
	{ name: "loading, small", component: "EcoSwitch", props: { label: "Dark mode", loading: true, size: "sm" }, vue: { modelValue: true }, react: { defaultChecked: true } },
	{ name: "loading while disabled", component: "EcoSwitch", props: { label: "Dark mode", loading: true, disabled: true } },
	{ name: "no label, id, attrs to the input", component: "EcoSwitch", props: { id: "sw-x", disabled: true }, vue: { "aria-label": "Notifications", class: "row-switch", style: "margin: 0" }, react: { "aria-label": "Notifications", className: "row-switch", style: { margin: 0 } } },
	{ name: "slots", component: "EcoSwitch", children: "Slotted label", slots: { hint: "Slotted hint" } },

	/* ── EcoSearchField ── */
	{ name: "page search", component: "EcoSearchField", props: { placeholder: "Search requests, owners, or destinations", label: "Search requests" } },
	{ name: "finder with a value, filter on and open", component: "EcoSearchField", props: { variant: "finder", placeholder: "Filter requests", filterLabel: "Filter requests", filterActive: true, filterOpen: true }, vue: { modelValue: "north" }, react: { value: "north" } },
	{ name: "finder without filter, disabled", component: "EcoSearchField", props: { variant: "finder", filter: false, disabled: true, clearLabel: "Clear" } },
	{ name: "finder, filter slot", component: "EcoSearchField", props: { variant: "finder", label: "Find" }, vueSlots: { filter: () => h("button", { class: "iconbtn iconbtn--sm", type: "button" }, "Menu") }, react: { filterButton: <button className="iconbtn iconbtn--sm" type="button">Menu</button> } },
	{ name: "class on the root, other attrs on the input", component: "EcoSearchField", props: { placeholder: "Search" }, vue: { class: "x", "data-x": "1", id: "q", role: "combobox" }, react: { className: "x", "data-x": "1", id: "q", role: "combobox" } },

	/* ── EcoNumberField ── */
	{ name: "plain", component: "EcoNumberField", props: { label: "Seats", placeholder: "0" } },
	{ name: "stepper and unit, at max", component: "EcoNumberField", props: { label: "Timeout", min: 5, max: 300, stepper: true, unit: "sec", hint: "5 to 300 seconds." }, vue: { modelValue: 300 }, react: { value: 300 } },
	{ name: "above max: flagged with the range error", component: "EcoNumberField", props: { label: "Marks", min: 0, max: 50, hint: "Out of 50." }, vue: { modelValue: 55 }, react: { value: 55 } },
	{ name: "below min: custom rangeError", component: "EcoNumberField", props: { label: "Seats", min: 1, rangeError: "At least one seat." }, vue: { modelValue: 0 }, react: { value: 0 } },
	{ name: "above max with clamp: not flagged", component: "EcoNumberField", props: { label: "Marks", max: 50, clamp: true }, vue: { modelValue: 55 }, react: { value: 55 } },
	{ name: "out of range: caller error wins", component: "EcoNumberField", props: { label: "Marks", max: 50, error: "Marks are locked." }, vue: { modelValue: 55 }, react: { value: 55 } },
	{ name: "fractional step: decimal keypad", component: "EcoNumberField", props: { label: "Hours", step: 0.5, stepper: true }, vue: { modelValue: 2.5 }, react: { value: 2.5 } },
	{ name: "unit only", component: "EcoNumberField", props: { label: "Weight", unit: "kg" }, vue: { modelValue: 12.5 }, react: { value: 12.5 } },
	{ name: "stepper only, at min, error", component: "EcoNumberField", props: { label: "Copies", min: 1, stepper: true, error: "At least one copy.", increaseLabel: "More", decreaseLabel: "Fewer" }, vue: { modelValue: 1 }, react: { defaultValue: 1 } },
	{ name: "disabled, invalid, attrs", component: "EcoNumberField", props: { label: "Seats", disabled: true, invalid: true, name: "seats", stepper: true }, vue: { class: "x" }, react: { className: "x" } },

	/* ── EcoEmailField ── */
	{ name: "default", component: "EcoEmailField", props: { label: "Work email", placeholder: "name@company.com", required: true } },
	{ name: "filled, error, hint", component: "EcoEmailField", props: { label: "Email", hint: "We send the invite here.", error: "That address is missing an @, like name@company.com." }, vue: { modelValue: "kiara" }, react: { value: "kiara" } },
	{ name: "disabled, readonly, attrs", component: "EcoEmailField", props: { label: "Email", disabled: true, id: "em", name: "email" }, vue: { readonly: true, class: "x" }, react: { readOnly: true, className: "x" } },

	/* ── EcoPhoneField ── */
	{ name: "no codes", component: "EcoPhoneField", props: { label: "Phone", placeholder: "98765 43210" }, vue: { modelValue: "98765 43210" }, react: { value: "98765 43210" } },
	{ name: "codes, chosen code, hint", component: "EcoPhoneField", props: { label: "Phone", codes: dialCodes, code: "+44", hint: "Mobile or landline." } },
	{ name: "no label, error", component: "EcoPhoneField", props: { codes: dialCodes, error: "A UK number has 10 digits after +44.", numberLabel: "Mobile number" } },
	{ name: "disabled, invalid, uncontrolled code", component: "EcoPhoneField", props: { label: "Phone", codes: dialCodes, disabled: true, invalid: true, id: "ph" }, vue: { code: "+91", class: "x" }, react: { defaultCode: "+91", className: "x" } },
	merge({ name: "menu opened from the trigger", component: "EcoPhoneField", props: { label: "Phone", codes: dialCodes, code: "+44" } }, clickAfterMount(".phonefield__cc")),

	/* ── EcoOtpField ── */
	{ name: "empty", component: "EcoOtpField", props: { label: "Verification code" } },
	{ name: "partly filled, grouped, hint", component: "EcoOtpField", props: { label: "Code", groupAfter: 3, hint: "Sent to •••• 4821." }, vue: { modelValue: "428" }, react: { value: "428" } },
	{ name: "complete, small, four, error", component: "EcoOtpField", props: { length: 4, size: "sm", error: "That code has expired." }, vue: { modelValue: "4289" }, react: { defaultValue: "4289" } },
	{ name: "no label, disabled, invalid, non-digits ignored", component: "EcoOtpField", props: { length: 5, disabled: true, invalid: true, groupLabel: "Code" }, vue: { modelValue: "12a45", class: "x" }, react: { value: "12a45", className: "x" } },

	/* ── EcoSelect ── */
	{ name: "empty with a label", component: "EcoSelect", props: { label: "Site", options: sites, placeholder: "Choose a site" } },
	{ name: "chosen, required, hint", component: "EcoSelect", props: { label: "Site", options: sites, required: true, hint: "Where the bay is." }, vue: { modelValue: "dub" }, react: { value: "dub" } },
	{ name: "open", component: "EcoSelect", props: { label: "Site", options: sites, open: true }, vue: { modelValue: "lds" }, react: { value: "lds" } },
	{ name: "searchable, open", component: "EcoSelect", props: { label: "Site", options: sites, searchable: true, searchPlaceholder: "Find a site", open: true } },
	{ name: "searchable without a label", component: "EcoSelect", props: { options: sites, searchable: true } },
	{ name: "searchable, label and placeholder, nothing chosen", component: "EcoSelect", props: { label: "Site", options: sites, searchable: true, placeholder: "Choose a site" } },
	{ name: "clearable with a value", component: "EcoSelect", props: { label: "Site", options: sites, clearable: true, clearLabel: "Clear site" }, vue: { modelValue: "ams" }, react: { defaultValue: "ams" } },
	{ name: "clearable, disabled", component: "EcoSelect", props: { label: "Site", options: sites, clearable: true, disabled: true }, vue: { modelValue: "ams" }, react: { value: "ams" } },
	{ name: "loading, open", component: "EcoSelect", props: { label: "Site", options: sites, loading: true, loadingText: "Finding sites…", open: true, searchable: true } },
	{ name: "no options, open", component: "EcoSelect", props: { label: "Site", options: [], open: true } },
	{ name: "empty text, open", component: "EcoSelect", props: { label: "Site", options: [], open: true, emptyText: "No sites yet" } },
	{ name: "small, external label, no field", component: "EcoSelect", props: { options: sites, size: "sm", labelledby: "caption", id: "trig" }, vue: { modelValue: "rtm", class: "x" }, react: { value: "rtm", className: "x" } },
	{ name: "error", component: "EcoSelect", props: { label: "Site", options: sites, error: "Choose a site." } },
	{ name: "invalid without message", component: "EcoSelect", props: { options: sites, invalid: true } },
	{
		name: "value and option slots",
		component: "EcoSelect",
		props: { label: "Site", options: sites, open: true },
		vue: { modelValue: "dub" },
		react: {
			value: "dub",
			renderValue: ({ option }: { option?: { label: string } }) => <b>{option?.label ?? "None"}</b>,
			renderOption: ({ option, selected }: { option: { label: string }; selected: boolean }) => <span>{`${option.label}${selected ? " ✓" : ""}`}</span>,
		},
		vueSlots: {
			value: ((s: { option?: { label: string } }) => h("b", s.option?.label ?? "None")) as never,
			option: ((s: { option: { label: string }; selected: boolean }) => h("span", `${s.option.label}${s.selected ? " ✓" : ""}`)) as never,
		},
	},
	merge({ name: "opened by a click: chosen option highlighted", component: "EcoSelect", props: { label: "Site", options: sites }, vue: { modelValue: "lds" }, react: { value: "lds" } }, clickAfterMount(".selbtn")),
	merge({ name: "searchable, opened by a click", component: "EcoSelect", props: { label: "Site", options: sites, searchable: true } }, clickAfterMount(".selbtn")),

	/* ── EcoSelectButton ── */
	{ name: "empty with a label", component: "EcoSelectButton", props: { label: "Block", options: blocks } },
	{ name: "chosen, open", component: "EcoSelectButton", props: { label: "Block", options: blocks, open: true, separator: " — " }, vue: { modelValue: "a" }, react: { value: "a" } },
	{ name: "no label: aria-label", component: "EcoSelectButton", props: { options: blocks, placeholder: "Pick a block" }, vue: { ariaLabel: "Block", modelValue: "b" }, react: { "aria-label": "Block", defaultValue: "b" } },
	{ name: "hint, error, disabled, attrs", component: "EcoSelectButton", props: { label: "Block", options: blocks, hint: "Where they sleep.", error: "Choose a block.", disabled: true, required: true, first: true }, vue: { class: "x" }, react: { className: "x" } },
	{
		name: "value and option slots",
		component: "EcoSelectButton",
		props: { label: "Block", options: blocks },
		vue: { modelValue: "b" },
		react: {
			value: "b",
			renderValue: ({ option }: { option?: { label: string } }) => <b>{option?.label}</b>,
			renderOption: ({ option }: { option: { label: string } }) => <span className="lbl">{option.label}</span>,
		},
		vueSlots: {
			value: ((s: { option?: { label: string } }) => h("b", s.option?.label)) as never,
			option: ((s: { option: { label: string } }) => h("span", { class: "lbl" }, s.option.label)) as never,
		},
	},

	/* ── EcoChoicePills ── */
	{ name: "picked", component: "EcoChoicePills", props: { label: "Working days", options: days }, vue: { modelValue: [1, 4] }, react: { value: [1, 4] } },
	{ name: "addable", component: "EcoChoicePills", props: { label: "Sections", options: days, addable: true, addLabel: "Stream instead" } },
	{ name: "add slot", component: "EcoChoicePills", props: { options: days.slice(0, 1), addable: true }, slots: { add: "Slotted add" } },
	{ name: "disabled", component: "EcoChoicePills", props: { label: "Days", options: days, addable: true, disabled: true }, vue: { modelValue: [2], class: "x" }, react: { defaultValue: [2], className: "x" } },

	/* ── EcoSegmented ── */
	{ name: "counts, chosen", component: "EcoSegmented", props: { label: "Inbox", options: [{ label: "Received", value: "r", count: 78 }, { label: "Sent", value: "s", count: 12 }, { label: "Drafts", value: "d" }] }, vue: { modelValue: "s" }, react: { value: "s" } },
	{ name: "marks, tight", component: "EcoSegmented", props: { label: "Attendance", options: register, tight: true }, vue: { modelValue: "a" }, react: { defaultValue: "a" } },
	{ name: "unmarked choice, disabled", component: "EcoSegmented", props: { options: [{ label: "One", value: 1 }, { label: "Two", value: 2, disabled: true }], disabled: true }, vue: { modelValue: 1, class: "x" }, react: { value: 1, className: "x" } },
	{ name: "nothing chosen", component: "EcoSegmented", props: { label: "Attendance", options: register } },

	/* ── EcoCycleSelect ── */
	{ name: "closed", component: "EcoCycleSelect", props: { label: "Cycle", options: cycles }, vue: { modelValue: "2027" }, react: { value: "2027" } },
	{ name: "open", component: "EcoCycleSelect", props: { label: "Term", options: cycles, open: true }, vue: { modelValue: "2026" }, react: { defaultValue: "2026" } },
	{ name: "nothing chosen, disabled, attrs", component: "EcoCycleSelect", props: { label: "Year", options: cycles, disabled: true }, vue: { class: "x" }, react: { className: "x" } },

	/* ── EcoDatePicker ── */
	{ name: "empty", component: "EcoDatePicker", props: { label: "Start date", hint: "DD/MM/YYYY", placeholder: "DD/MM/YYYY", required: true } },
	{ name: "with a value", component: "EcoDatePicker", props: { label: "Start date", today: "2026-08-03" }, vue: { modelValue: "2026-08-08" }, react: { value: "2026-08-08" } },
	{ name: "open (bound)", component: "EcoDatePicker", props: { label: "Start date", today: "2026-08-03", open: true, min: "2000-01-10", todayLabel: "This day", applyLabel: "Use date" }, vue: { modelValue: "2026-08-08" }, react: { value: "2026-08-08" } },
	{ name: "open in another locale", component: "EcoDatePicker", props: { today: "2026-08-03", open: true, locale: "de-DE", max: "2000-01-20" } },
	{ name: "error, disabled, attrs", component: "EcoDatePicker", props: { label: "Start date", error: "Choose a date after today.", disabled: true, id: "dp" }, vue: { modelValue: "not-a-date", class: "x" }, react: { defaultValue: "not-a-date", className: "x" } },
	{ name: "invalid without message", component: "EcoDatePicker", props: { invalid: true } },
	merge({ name: "opened by a click", component: "EcoDatePicker", props: { label: "Start date", today: "2026-08-03", min: "2026-08-05", max: "2026-09-02" }, vue: { modelValue: "2026-08-20" }, react: { value: "2026-08-20" } }, clickAfterMount("input.input")),

	/* ── EcoTimePicker ── */
	{ name: "empty", component: "EcoTimePicker", props: { label: "Start time", hint: "Times are in IST.", placeholder: "09:00 AM" } },
	{ name: "with a value", component: "EcoTimePicker", props: { label: "Start time" }, vue: { modelValue: "13:30" }, react: { value: "13:30" } },
	{ name: "open, 24-hour, hourly, all bands", component: "EcoTimePicker", props: { label: "Start time", open: true, hour12: false, step: 60, start: "07:00", end: "20:00" }, vue: { modelValue: "17:00" }, react: { defaultValue: "17:00" } },
	{ name: "error, disabled, attrs", component: "EcoTimePicker", props: { label: "Start time", error: "Choose a time in opening hours.", disabled: true, id: "tp", step: 0 }, vue: { class: "x" }, react: { className: "x" } },
	{ name: "invalid, bad range", component: "EcoTimePicker", props: { invalid: true, start: "9am", required: true } },

	/* ── EcoComposer ── */
	{ name: "empty", component: "EcoComposer" },
	{ name: "draft, scheduled, menu open", component: "EcoComposer", props: { when: "Sends tomorrow at 09:00", scheduleOpen: true, sendLabel: "Reply" }, vue: { modelValue: "Thanks, on it." }, react: { value: "Thanks, on it." } },
	{ name: "disabled, no attach, no schedule", component: "EcoComposer", props: { disabled: true, attachable: false, schedulable: false, placeholder: "Closed", label: "Reply" }, vue: { modelValue: "x", class: "x" }, react: { defaultValue: "x", className: "x" } },
	{ name: "slots", component: "EcoComposer", slots: { top: "Replying to Kiara", tools: "Tools", schedule: "Schedule menu" } },

	/* ── EcoFileUpload ── */
	{ name: "empty", component: "EcoFileUpload", props: { label: "Attachments", hint: "PDF, up to 2 MB each." } },
	{ name: "error, single file, accept, icon", component: "EcoFileUpload", props: { label: "Report", required: true, error: "Choose at least one valid PDF to upload.", accept: ".pdf,application/pdf", multiple: false, icon: "ri-file-pdf-line", chooseLabel: "Choose a PDF" } },
	{
		name: "queue: uploading, invalid, failed, saved",
		component: "EcoFileUpload",
		props: { label: "Attachments", accept: ".pdf", maxSize: 2 * 1024 * 1024, status: uploadStatus },
		vue: { modelValue: queue },
		react: { value: queue },
	},
	{ name: "queue, all saved, own validation, disabled", component: "EcoFileUpload", props: { disabled: true, status: () => ({ state: "saved" as const }), validate: (f: File) => (f.type === "text/csv" ? "Spreadsheets go in Budgets." : undefined), listLabel: "Files" }, vue: { modelValue: [saved, sheet], class: "x" }, react: { defaultValue: [saved, sheet], className: "x" } },
	{ name: "one waiting file", component: "EcoFileUpload", props: { label: "Attachment" }, vue: { modelValue: [pdf] }, react: { value: [pdf] } },
] satisfies ParityCase[];
