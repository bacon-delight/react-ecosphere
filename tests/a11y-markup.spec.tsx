/**
 * Accessibility markup the Vue ↔ React parity cases cannot see, because it depends on behaviour or
 * on measurement in the browser: what a row's button is described by, where a tree item's branch
 * sits, the names of the form triggers, scroll areas that become tab stops, and panels kept inside
 * the viewport. Ported from vue-ecosphere's `tests/a11y-markup.spec.ts`.
 */
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
	EcoDatePicker,
	EcoListRow,
	EcoNumberField,
	EcoRowItem,
	EcoSelect,
	EcoSelectButton,
	EcoTable,
	EcoThread,
	EcoTimePicker,
	EcoTreeView,
} from "../src/lib";
import { fitToViewport } from "../src/lib/internal/overlay";

/** The text an `aria-labelledby` or `aria-describedby` list points at, in order. */
const refText = (ids: string | null) =>
	(ids ?? "")
		.split(" ")
		.filter(Boolean)
		.map((id) => document.getElementById(id)?.textContent?.trim());

describe("rows: the title is the button, the row has no role", () => {
	it("EcoListRow opens from its title button, described by the rest of the row", () => {
		const onOpen = vi.fn();
		const { container } = render(
			<EcoListRow
				title="Deploy request"
				subtitle="Release 4.12"
				preview="Two checks are still running."
				status="warning"
				statusLabel="Pending"
				meta="2:20 PM"
				selected
				onOpen={onOpen}
			/>,
		);
		const row = container.querySelector(".listrow")!;
		expect(row.hasAttribute("role")).toBe(false);
		expect(row.hasAttribute("tabindex")).toBe(false);

		const title = container.querySelector("button.listrow__t")!;
		expect(title.textContent).toBe("Deploy request");
		expect(title.getAttribute("aria-current")).toBe("true");
		expect(refText(title.getAttribute("aria-describedby"))).toEqual(["Unread", "Release 4.12", "Pending", "2:20 PM"]);
		// No button sits inside another control.
		expect(container.querySelectorAll("button button, [role=button] button")).toHaveLength(0);

		fireEvent.click(title);
		expect(onOpen).toHaveBeenCalledTimes(1);
	});

	it("EcoListRow leaves a read row with nothing else undescribed", () => {
		const { container } = render(<EcoListRow title="Access review" read />);
		const title = container.querySelector("button.listrow__t")!;
		expect(title.hasAttribute("aria-describedby")).toBe(false);
		expect(title.hasAttribute("aria-current")).toBe(false);
	});

	it("EcoListRow does not point at a badge it did not render", () => {
		const { container } = render(<EcoListRow title="Backup" read status="success" statusLabel="Done" badge={<b>Custom</b>} />);
		expect(container.querySelector("button.listrow__t")!.hasAttribute("aria-describedby")).toBe(false);
	});

	it("EcoRowItem opens from its name button, and its actions do not open it", () => {
		const onOpen = vi.fn();
		const onAction = vi.fn();
		const { container } = render(
			<EcoRowItem
				name="payments-gateway"
				hint="Service · owned by Platform"
				score="95%"
				status={{ label: "Healthy", tone: "success" }}
				onOpen={onOpen}
				onAction={onAction}
			/>,
		);
		const row = container.querySelector(".rowitem")!;
		expect(row.hasAttribute("role")).toBe(false);
		expect(row.hasAttribute("tabindex")).toBe(false);

		const name = container.querySelector("button.rowitem__n")!;
		expect(name.textContent).toBe("payments-gateway");
		expect(refText(name.getAttribute("aria-describedby"))).toEqual(["95%", "Service · owned by Platform", "Healthy"]);

		fireEvent.click(name);
		expect(onOpen).toHaveBeenCalledTimes(1);
		fireEvent.click(container.querySelector(".rowitem__act .btn")!);
		expect(onAction).toHaveBeenCalledTimes(1);
		expect(onOpen).toHaveBeenCalledTimes(1);
	});
});

describe("EcoTreeView: the treeitem is the row", () => {
	const nodes = [
		{
			id: "leeds",
			label: "Leeds branch",
			meta: "3 depots",
			badges: [{ label: "2 open" }],
			children: [{ id: "central", label: "Central depot" }],
		},
	];

	it("names an item by what its row shows, with its branch beside it", () => {
		render(<EcoTreeView nodes={nodes} selectable defaultExpanded={["leeds"]} />);
		const items = screen.getAllByRole("treeitem");
		expect(items).toHaveLength(2);
		expect(items[0].classList.contains("tree__item")).toBe(true);
		expect(items[0].parentElement?.getAttribute("role")).toBe("none");
		// A parent item no longer contains its children, so its name cannot swallow theirs.
		expect(items[0].querySelector('[role="treeitem"]')).toBeNull();

		// Named by its own content, which is now the row alone.
		expect(items[0].hasAttribute("aria-labelledby")).toBe(false);
		const name = items[0].textContent ?? "";
		expect(name).toContain("Leeds branch");
		expect(name).toContain("2 open");
		expect(name).toContain("3 depots");
		expect(name).not.toContain("Central depot");

		// The branch is the row's sibling; explicit levels carry the hierarchy.
		expect(items[0].hasAttribute("aria-owns")).toBe(false);
		const branch = items[0].nextElementSibling;
		expect(branch?.getAttribute("role")).toBe("group");
		expect(branch?.querySelectorAll('[role="treeitem"]')).toHaveLength(1);
		expect(items.map((i) => i.getAttribute("aria-level"))).toEqual(["1", "2"]);
	});

	it("keeps plain list semantics in navigation mode", () => {
		const { container } = render(<EcoTreeView nodes={nodes} label="Hierarchy" />);
		expect(container.querySelector('[role="treeitem"]')).toBeNull();
		expect(container.querySelector("li.tree__node")!.hasAttribute("role")).toBe(false);
	});
});

describe("form controls: names and roles", () => {
	const airports = [{ value: "lhr", label: "London Heathrow" }];

	it("EcoSelect: the searchable trigger is named by its label and what it shows", () => {
		const { container } = render(<EcoSelect label="Hub airport" options={airports} searchable placeholder="Choose an airport" />);
		const btn = container.querySelector("button.selbtn")!;
		expect(btn.hasAttribute("role")).toBe(false);
		expect(refText(btn.getAttribute("aria-labelledby")).join(" ")).toBe("Hub airport Choose an airport");
	});

	it("EcoSelect: the plain combobox keeps its label as its name and its text as its value", () => {
		const { container } = render(<EcoSelect label="Hub airport" options={airports} placeholder="Choose an airport" />);
		const btn = container.querySelector("button.selbtn")!;
		expect(btn.getAttribute("role")).toBe("combobox");
		expect(refText(btn.getAttribute("aria-labelledby"))).toEqual(["Hub airport"]);
	});

	it("EcoSelectButton: with only an aria-label, the trigger's name still holds its value", () => {
		const { container } = render(
			<EcoSelectButton aria-label="Lab" options={[{ value: "c", label: "Central lab", hint: "Zone 2" }]} defaultValue="c" />,
		);
		const btn = container.querySelector("button.selbtn")!;
		expect(btn.hasAttribute("aria-label")).toBe(false);
		const name = refText(btn.getAttribute("aria-labelledby")).join(" ");
		expect(name).toBe(`Lab ${btn.textContent?.trim()}`);
		expect(name).toContain("Central lab");
	});

	it("date and time pickers are comboboxes, the role that may carry aria-expanded", () => {
		for (const picker of [<EcoDatePicker key="d" label="When" />, <EcoTimePicker key="t" label="When" />]) {
			const { container, unmount } = render(picker);
			const input = container.querySelector("input")!;
			expect(input.getAttribute("role")).toBe("combobox");
			expect(input.getAttribute("aria-haspopup")).toBe("dialog");
			expect(input.getAttribute("aria-expanded")).toBe("false");
			unmount();
		}
	});

	it("EcoNumberField: decrease then increase, in reading order", () => {
		const { container } = render(<EcoNumberField label="Seats" stepper defaultValue={2} />);
		expect(Array.from(container.querySelectorAll(".stepper__b")).map((b) => b.getAttribute("aria-label"))).toEqual(["Decrease", "Increase"]);
	});
});

describe("scroll containers are keyboard reachable while they scroll", () => {
	const columns = [{ key: "name", label: "Request" }];
	const rows = [{ id: "a", name: "Deploy request" }];
	/** jsdom lays nothing out, so say the content is taller than its box. */
	function overflowing() {
		const scrollHeight = vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(600);
		const clientHeight = vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(260);
		return () => {
			scrollHeight.mockRestore();
			clientHeight.mockRestore();
		};
	}

	it("EcoTable: the wrapper is a named tab stop only while it has more than it shows", () => {
		const still = render(<EcoTable columns={columns} rows={rows} caption="Requests" />);
		const wrap = () => document.querySelector(".tablewrap")!;
		expect(wrap().hasAttribute("tabindex")).toBe(false);
		expect(wrap().hasAttribute("role")).toBe(false);
		expect(wrap().hasAttribute("aria-label")).toBe(false);
		still.unmount();

		const restore = overflowing();
		const scrolling = render(<EcoTable columns={columns} rows={rows} caption="Requests" />);
		expect(wrap().getAttribute("tabindex")).toBe("0");
		expect(wrap().getAttribute("role")).toBe("group");
		expect(wrap().getAttribute("aria-label")).toBe("Requests");
		scrolling.unmount();

		const bare = render(<EcoTable columns={columns} rows={rows} />);
		expect(wrap().getAttribute("aria-label")).toBe("Table");
		bare.unmount();

		render(<EcoTable columns={columns} rows={rows} scrollLabel="Open requests" />);
		expect(wrap().getAttribute("aria-label")).toBe("Open requests");
		restore();
	});

	it("EcoThread: the message list is a named tab stop only while it scrolls", () => {
		const messages = [{ text: "Hey", time: "9:41 AM" }];
		const still = render(<EcoThread name="Kiara" messages={messages} />);
		const list = () => document.querySelector(".th__scroll")!;
		expect(list().hasAttribute("tabindex")).toBe(false);
		expect(list().hasAttribute("role")).toBe(false);
		still.unmount();

		const restore = overflowing();
		render(<EcoThread name="Kiara" messages={messages} />);
		expect(list().getAttribute("tabindex")).toBe("0");
		expect(list().getAttribute("role")).toBe("group");
		expect(list().getAttribute("aria-label")).toBe("Messages");
		restore();
	});
});

describe("open panels stay inside the viewport", () => {
	/** A panel whose box is `left`..`right`, in a viewport `vw` wide. */
	function panel(left: number, right: number, vw: number) {
		const el = document.createElement("div");
		document.body.appendChild(el);
		el.getBoundingClientRect = () => ({ left, right, width: right - left, top: 0, bottom: 0, height: 0, x: left, y: 0, toJSON: () => ({}) });
		const width = vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(vw);
		return { el, restore: () => width.mockRestore() };
	}
	/** The horizontal nudge in px (the CSSOM may drop the `0` of `translate: Npx 0`). */
	const dx = (el: HTMLElement) => parseFloat(el.style.getPropertyValue("translate") || "0");

	it("nudges a panel that sticks out on the right back by that much, less the margin", () => {
		const { el, restore } = panel(140, 404, 320);
		fitToViewport(el);
		expect(dx(el)).toBe(-92);
		restore();
	});

	it("nudges a panel that sticks out on the left, and prefers the left edge when it cannot fit", () => {
		const left = panel(-30, 234, 320);
		fitToViewport(left.el);
		expect(dx(left.el)).toBe(38);
		left.restore();

		const wide = panel(40, 400, 320);
		fitToViewport(wide.el);
		expect(dx(wide.el)).toBe(-32);
		wide.restore();
	});

	it("leaves a panel that fits alone, and clears an earlier nudge", () => {
		const { el, restore } = panel(20, 284, 320);
		el.style.setProperty("translate", "-50px 0");
		fitToViewport(el);
		expect(el.style.getPropertyValue("translate")).toBe("");
		restore();
	});

	it("fits a menu when it opens", () => {
		const width = vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(320);
		const rect = vi
			.spyOn(HTMLElement.prototype, "getBoundingClientRect")
			.mockReturnValue({ left: 140, right: 404, width: 264, top: 0, bottom: 0, height: 0, x: 140, y: 0, toJSON: () => ({}) });
		const { container } = render(<EcoSelectButton label="Lab" options={[{ value: "c", label: "Central lab" }]} />);
		const menu = container.querySelector<HTMLElement>(".menu")!;
		expect(menu.style.getPropertyValue("translate")).toBe("");
		fireEvent.click(container.querySelector("button.selbtn")!);
		expect(menu.classList.contains("is-open")).toBe(true);
		expect(dx(menu)).toBe(-92);
		rect.mockRestore();
		width.mockRestore();
	});
});
