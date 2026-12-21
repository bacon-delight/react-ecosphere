/**
 * Accessibility markup: rows whose title is the button, the tree's item as its row, names that hold
 * what a control shows, keyboard-reachable scroll areas and panels kept inside the viewport.
 * Ported from vue-ecosphere's tests/a11y-markup.spec.ts (1.6.0); its stylesheet cases are in
 * tests/stylesheet.spec.ts.
 */
import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@testing-library/react";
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
		.map((id) => document.getElementById(id)?.textContent ?? `#${id} missing`);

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
		expect(row.getAttribute("role")).toBeNull();
		expect(row.getAttribute("tabindex")).toBeNull();

		const title = container.querySelector<HTMLButtonElement>("button.listrow__t")!;
		expect(title.textContent).toBe("Deploy request");
		expect(title.getAttribute("type")).toBe("button");
		expect(title.getAttribute("aria-current")).toBe("true");
		expect(refText(title.getAttribute("aria-describedby"))).toEqual(["Unread", "Release 4.12", "Pending", "2:20 PM"]);
		// No button sits inside another control.
		expect(container.querySelectorAll("button button, [role=button] button")).toHaveLength(0);

		fireEvent.click(title);
		expect(onOpen).toHaveBeenCalledTimes(1);
		expect(onOpen.mock.calls[0][0].target).toBe(title);
	});

	it("EcoListRow leaves a read row with nothing else undescribed", () => {
		const { container } = render(<EcoListRow title="Access review" read />);
		const title = container.querySelector("button.listrow__t")!;
		expect(title.getAttribute("aria-describedby")).toBeNull();
		expect(title.getAttribute("aria-current")).toBeNull();
	});

	it("EcoListRow does not point at a badge it did not render", () => {
		const { container } = render(<EcoListRow title="Backup" read status="success" statusLabel="Done" badge={<b>Custom</b>} />);
		expect(container.querySelector("button.listrow__t")!.getAttribute("aria-describedby")).toBeNull();
	});

	it("EcoListRow passes the row's own handlers through to the row", () => {
		const onClick = vi.fn();
		const onOpen = vi.fn();
		const { container } = render(<EcoListRow title="Backup" onClick={onClick} onOpen={onOpen} />);
		fireEvent.click(container.querySelector("button.listrow__t")!);
		expect(onOpen).toHaveBeenCalledTimes(1);
		expect(onClick).toHaveBeenCalledTimes(1);
		fireEvent.click(container.querySelector(".listrow__more")!);
		expect(onClick).toHaveBeenCalledTimes(1);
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
		expect(row.getAttribute("role")).toBeNull();
		expect(row.getAttribute("tabindex")).toBeNull();

		const name = container.querySelector<HTMLButtonElement>("button.rowitem__n")!;
		expect(name.textContent).toBe("payments-gateway");
		expect(refText(name.getAttribute("aria-describedby"))).toEqual(["95%", "Service · owned by Platform", "Healthy"]);

		fireEvent.click(name);
		expect(onOpen).toHaveBeenCalledTimes(1);
		fireEvent.click(container.querySelector(".rowitem__act .btn")!);
		expect(onAction).toHaveBeenCalledTimes(1);
		expect(onOpen).toHaveBeenCalledTimes(1);
	});

	it("EcoRowItem with its own actions is described by its score and hint only", () => {
		const { container } = render(<EcoRowItem name="ledger" hint="Batch" status={{ label: "Late" }} actions={<a href="/l">View</a>} />);
		expect(refText(container.querySelector("button.rowitem__n")!.getAttribute("aria-describedby"))).toEqual(["Batch"]);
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
		const { container } = render(<EcoTreeView nodes={nodes} selectable defaultExpanded={["leeds"]} />);
		const items = Array.from(container.querySelectorAll<HTMLElement>('[role="treeitem"]'));
		expect(items).toHaveLength(2);
		expect(items[0].classList.contains("tree__item")).toBe(true);
		expect(items[0].parentElement?.getAttribute("role")).toBe("none");
		// A parent item no longer contains its children, so its name cannot swallow theirs.
		expect(items[0].querySelector('[role="treeitem"]')).toBeNull();

		// Named by its own content, which is now the row alone.
		expect(items[0].getAttribute("aria-labelledby")).toBeNull();
		const name = items[0].textContent ?? "";
		expect(name).toContain("Leeds branch");
		expect(name).toContain("2 open");
		expect(name).toContain("3 depots");
		expect(name).not.toContain("Central depot");

		// The branch is the row's sibling; explicit levels carry the hierarchy.
		expect(items[0].getAttribute("aria-owns")).toBeNull();
		const branch = items[0].nextElementSibling;
		expect(branch?.getAttribute("role")).toBe("group");
		expect(branch?.querySelectorAll('[role="treeitem"]')).toHaveLength(1);
		expect(items.map((i) => i.getAttribute("aria-level"))).toEqual(["1", "2"]);
	});

	it("keeps plain list semantics in navigation mode", () => {
		const { container } = render(<EcoTreeView nodes={nodes} label="Hierarchy" />);
		expect(container.querySelector('[role="treeitem"]')).toBeNull();
		expect(container.querySelector("li.tree__node")!.getAttribute("role")).toBeNull();
	});
});

describe("form controls: names and roles", () => {
	const airports = [{ value: "lhr", label: "London Heathrow" }];

	it("EcoSelect: the searchable trigger is named by its label and what it shows", () => {
		const { container } = render(<EcoSelect label="Hub airport" options={airports} searchable placeholder="Choose an airport" />);
		const btn = container.querySelector("button.selbtn")!;
		expect(btn.getAttribute("role")).toBeNull();
		expect(refText(btn.getAttribute("aria-labelledby")).join(" ")).toBe("Hub airport Choose an airport");
	});

	it("EcoSelect: the plain combobox keeps its label as its name and its text as its value", () => {
		const { container } = render(<EcoSelect label="Hub airport" options={airports} placeholder="Choose an airport" />);
		const btn = container.querySelector("button.selbtn")!;
		expect(btn.getAttribute("role")).toBe("combobox");
		expect(refText(btn.getAttribute("aria-labelledby"))).toEqual(["Hub airport"]);
	});

	it("EcoSelectButton: with only an aria-label, the trigger's name still holds its value", () => {
		const { container } = render(<EcoSelectButton aria-label="Lab" options={[{ value: "c", label: "Central lab", hint: "Zone 2" }]} value="c" />);
		const btn = container.querySelector("button.selbtn")!;
		expect(btn.getAttribute("aria-label")).toBeNull();
		const name = refText(btn.getAttribute("aria-labelledby")).join(" ");
		expect(name).toBe(`Lab ${btn.textContent}`);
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
		const { container } = render(<EcoNumberField label="Seats" stepper value={2} />);
		const buttons = Array.from(container.querySelectorAll(".stepper__b"));
		expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual(["Decrease", "Increase"]);
		expect(buttons.map((b) => b.querySelector("i")!.className)).toEqual(["ri-subtract-line", "ri-add-line"]);
	});
});

describe("scroll containers are keyboard reachable while they scroll", () => {
	const columns = [{ key: "name", label: "Request" }];
	const rows = [{ id: "a", name: "Deploy request" }];
	const wrap = (c: HTMLElement) => c.querySelector<HTMLElement>(".tablewrap")!;

	function overflowing() {
		const scrollHeight = vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(600);
		const clientHeight = vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(260);
		return () => (scrollHeight.mockRestore(), clientHeight.mockRestore());
	}

	it("EcoTable: the wrapper is a named tab stop only while it has more than it shows", () => {
		const still = render(<EcoTable columns={columns} rows={rows} caption="Requests" />);
		expect(wrap(still.container).getAttribute("tabindex")).toBeNull();
		expect(wrap(still.container).getAttribute("role")).toBeNull();
		still.unmount();

		const restore = overflowing();
		try {
			const w = render(<EcoTable columns={columns} rows={rows} caption="Requests" />);
			expect(wrap(w.container).getAttribute("tabindex")).toBe("0");
			expect(wrap(w.container).getAttribute("role")).toBe("group");
			expect(wrap(w.container).getAttribute("aria-label")).toBe("Requests");
			w.unmount();

			const bare = render(<EcoTable columns={columns} rows={rows} />);
			expect(wrap(bare.container).getAttribute("aria-label")).toBe("Table");
			bare.unmount();

			const named = render(<EcoTable columns={columns} rows={rows} scrollLabel="Open requests" />);
			expect(wrap(named.container).getAttribute("aria-label")).toBe("Open requests");
			named.unmount();
		} finally {
			restore();
		}
	});

	it("EcoThread: the message list is a named tab stop only while it scrolls", () => {
		const messages = [{ text: "Hey", time: "9:41 AM" }];
		const still = render(<EcoThread name="Kiara" messages={messages} />);
		const list0 = still.container.querySelector(".th__scroll")!;
		expect(list0.getAttribute("tabindex")).toBeNull();
		expect(list0.getAttribute("role")).toBeNull();
		still.unmount();

		const restore = overflowing();
		try {
			const w = render(<EcoThread name="Kiara" messages={messages} />);
			const list = w.container.querySelector(".th__scroll")!;
			expect(list.getAttribute("tabindex")).toBe("0");
			expect(list.getAttribute("role")).toBe("group");
			expect(list.getAttribute("aria-label")).toBe("Messages");
			w.unmount();
		} finally {
			restore();
		}
	});
});

describe("open panels stay inside the viewport", () => {
	const box = (left: number, right: number) => ({ left, right, width: right - left, top: 0, bottom: 0, height: 0, x: left, y: 0, toJSON: () => ({}) });
	/** A panel whose box is `left`..`right`, in a viewport `vw` wide. */
	function panel(left: number, right: number, vw: number) {
		const el = document.createElement("div");
		document.body.appendChild(el);
		el.getBoundingClientRect = () => box(left, right);
		const width = vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(vw);
		return { el, restore: () => (width.mockRestore(), el.remove()) };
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

	it("in an app shell, keeps a panel in the page area, clear of the sidebar that lies over the rest", () => {
		const shell = document.createElement("div");
		shell.className = "main";
		const work = document.createElement("main");
		work.className = "work";
		work.getBoundingClientRect = () => box(256, 1100);
		shell.appendChild(work);
		document.body.appendChild(shell);
		const el = document.createElement("div");
		el.getBoundingClientRect = () => box(135, 399);
		work.appendChild(el);
		const width = vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1100);
		fitToViewport(el);
		// The page area starts at 256: the panel's left edge moves from 135 to 8px inside it.
		expect(dx(el)).toBe(129);
		width.mockRestore();
		shell.remove();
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
		const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(box(140, 404) as DOMRect);
		try {
			const { container } = render(<EcoSelectButton label="Lab" options={[{ value: "c", label: "Central lab" }]} />);
			const menu = container.querySelector<HTMLElement>(".menu")!;
			expect(dx(menu)).toBe(0);
			act(() => container.querySelector<HTMLButtonElement>("button.selbtn")!.click());
			expect(menu.classList.contains("is-open")).toBe(true);
			expect(dx(menu)).toBe(-92);
		} finally {
			rect.mockRestore();
			width.mockRestore();
		}
	});
});
