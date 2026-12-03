import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { EcoDisclosure, EcoDisclosureGroup, EcoFilterChips, EcoPagination, EcoProgressSteps, EcoTabs, type EcoFilter, type EcoFilterValues } from "../src/lib";
import { fakeLink } from "./fake-link";

const classes = (el: Element | null) => Array.from(el?.classList ?? []);
const wait = (ms: number) => act(() => new Promise<void>((r) => setTimeout(r, ms)));

describe("EcoTabs", () => {
	const items = [
		{ key: "open", label: "Open", count: 12, notify: true },
		{ key: "scheduled", label: "Scheduled", count: 4 },
		{ key: "closed", label: "Closed", count: 248 },
		{ key: "archived", label: "Archived" },
	];

	it("renders the artifact markup: tablist, aria-selected, counts", () => {
		render(<EcoTabs items={items} size="page" label="Views" value="open" />);
		const list = screen.getByRole("tablist", { name: "Views" });
		expect(classes(list)).toEqual(expect.arrayContaining(["tabs", "tabs--page"]));
		const tabs = screen.getAllByRole("tab");
		expect(tabs).toHaveLength(4);
		expect(classes(tabs[0])).toContain("is-active");
		expect(tabs[0].getAttribute("aria-selected")).toBe("true");
		expect(tabs[0].getAttribute("tabindex")).toBe("0");
		expect(tabs[1].getAttribute("tabindex")).toBe("-1");
		expect(tabs[0].querySelector(".badge.badge--notification")?.textContent).toBe("12");
		expect(tabs[1].querySelector(".tab__n")?.textContent).toBe("4");
		expect(tabs[3].querySelector(".tab__n")).toBeNull();
		expect(tabs[0].hasAttribute("aria-controls")).toBe(false);
	});

	it("moves with arrow keys, Home and End, and updates value through onChange", () => {
		const onChange = vi.fn();
		function Host() {
			const [v, setV] = useState("open");
			return (
				<EcoTabs
					items={items}
					value={v}
					onChange={(k) => {
						setV(k);
						onChange(k);
					}}
				/>
			);
		}
		render(<Host />);
		const tabs = () => screen.getAllByRole("tab");
		fireEvent.keyDown(tabs()[0], { key: "ArrowRight" });
		expect(onChange).toHaveBeenLastCalledWith("scheduled");
		expect(tabs()[1].getAttribute("aria-selected")).toBe("true");
		expect(document.activeElement).toBe(tabs()[1]);
		fireEvent.keyDown(tabs()[1], { key: "End" });
		expect(onChange).toHaveBeenLastCalledWith("archived");
		fireEvent.keyDown(tabs()[3], { key: "ArrowRight" });
		expect(onChange).toHaveBeenLastCalledWith("open");
		fireEvent.keyDown(tabs()[0], { key: "ArrowLeft" });
		expect(onChange).toHaveBeenLastCalledWith("archived");
		fireEvent.keyDown(tabs()[3], { key: "Home" });
		expect(onChange).toHaveBeenLastCalledWith("open");
		fireEvent.click(tabs()[2]);
		expect(onChange).toHaveBeenLastCalledWith("closed");
		expect(document.activeElement).toBe(tabs()[0]); // a click does not move focus programmatically
		// Choosing the active tab again reports nothing.
		const calls = onChange.mock.calls.length;
		fireEvent.click(tabs()[2]);
		expect(onChange).toHaveBeenCalledTimes(calls);
	});

	it("works uncontrolled, starting on the first enabled tab and skipping disabled ones", () => {
		render(<EcoTabs items={[{ key: "a", label: "A", disabled: true }, ...items.slice(0, 2)]} />);
		const tabs = screen.getAllByRole("tab");
		expect(tabs[1].getAttribute("aria-selected")).toBe("true");
		fireEvent.keyDown(tabs[1], { key: "ArrowRight" });
		expect(tabs[2].getAttribute("aria-selected")).toBe("true");
		fireEvent.keyDown(tabs[2], { key: "ArrowRight" });
		expect(tabs[1].getAttribute("aria-selected")).toBe("true");
		fireEvent.click(tabs[0]);
		expect(tabs[1].getAttribute("aria-selected")).toBe("true");
	});

	it("renders the panel for the active tab, wired to its tab", () => {
		render(<EcoTabs items={items} defaultValue="scheduled" renderPanel={{ scheduled: () => "Scheduled list", open: () => "Open list" }} />);
		const panel = screen.getByRole("tabpanel");
		expect(classes(panel)).toContain("tabpanel");
		expect(panel.textContent).toBe("Scheduled list");
		const tab = screen.getByRole("tab", { name: /Scheduled/ });
		expect(panel.getAttribute("aria-labelledby")).toBe(tab.id);
		expect(tab.getAttribute("aria-controls")).toBe(panel.id);
		fireEvent.click(screen.getByRole("tab", { name: /Open/ }));
		expect(screen.getByRole("tabpanel").textContent).toBe("Open list");
	});

	it("renders one panel function for every tab", () => {
		render(<EcoTabs items={items} renderPanel={({ item }) => `${item.label} panel`} />);
		expect(screen.getByRole("tabpanel").textContent).toBe("Open panel");
	});

	it("renders links with aria-current when every tab has an href", () => {
		const onChange = vi.fn();
		render(
			<EcoTabs
				items={[
					{ key: "a", label: "A", href: "#a" },
					{ key: "b", label: "B", href: "#b" },
				]}
				value="b"
				label="Sections"
				onChange={onChange}
			/>,
		);
		const nav = screen.getByRole("navigation", { name: "Sections" });
		expect(nav.tagName).toBe("NAV");
		const [a, b] = screen.getAllByRole("link");
		expect(b.getAttribute("aria-current")).toBe("page");
		expect(a.hasAttribute("aria-current")).toBe(false);
		fireEvent.click(a);
		expect(onChange).toHaveBeenCalledWith("a");
	});
});

describe("EcoPagination", () => {
	it("says the range and the total, and elides with pg--gap", () => {
		const { container } = render(<EcoPagination total={187} page={3} pageSize={25} form="bar" />);
		expect(classes(container.firstElementChild)).toEqual(expect.arrayContaining(["pager", "pager--bar"]));
		expect(container.querySelector(".pager__c")?.textContent).toBe("51–75 of 187");
		expect(container.querySelector(".pg.on")?.textContent).toBe("3");
		expect(container.querySelector(".pg.on")?.getAttribute("aria-current")).toBe("page");
		expect(container.querySelectorAll(".pg--gap").length).toBeGreaterThan(0);
		expect(container.querySelectorAll("button.pg").length).toBeLessThanOrEqual(9);
	});

	it("changes page with the buttons and disables prev at the start", () => {
		const onPageChange = vi.fn();
		function Host() {
			const [page, setPage] = useState(1);
			return (
				<EcoPagination
					total={44}
					page={page}
					pageSize={12}
					onPageChange={(p) => {
						setPage(p);
						onPageChange(p);
					}}
				/>
			);
		}
		const { container } = render(<Host />);
		const range = () => container.querySelector(".pager__c")?.textContent;
		expect(range()).toBe("1–12 of 44");
		const prev = screen.getByRole("button", { name: "Previous page" }) as HTMLButtonElement;
		expect(prev.disabled).toBe(true);
		fireEvent.click(screen.getByRole("button", { name: "Next page" }));
		expect(onPageChange).toHaveBeenLastCalledWith(2);
		expect(range()).toBe("13–24 of 44");
		fireEvent.click(screen.getByRole("button", { name: "4" }));
		expect(onPageChange).toHaveBeenLastCalledWith(4);
		expect(range()).toBe("37–44 of 44");
		expect((screen.getByRole("button", { name: "Next page" }) as HTMLButtonElement).disabled).toBe(true);
	});

	it("keeps the reader's first row when the page size changes", () => {
		const onPageChange = vi.fn();
		const onPageSizeChange = vi.fn();
		const { container } = render(
			<EcoPagination total={187} defaultPage={3} defaultPageSize={25} pageSizes={[10, 25, 50, 100]} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} />,
		);
		const select = container.querySelector("select.pgsel") as HTMLSelectElement;
		expect(select.value).toBe("25");
		expect(container.querySelector(`label[for="${select.id}"]`)?.textContent).toBe("Rows");
		fireEvent.change(select, { target: { value: "10" } });
		expect(onPageSizeChange).toHaveBeenLastCalledWith(10);
		expect(onPageChange).toHaveBeenLastCalledWith(6); // row 51 is on page 6 of 10-row pages
		expect(container.querySelector(".pager__c")?.textContent).toBe("51–60 of 187");
	});

	it("jumps to a page on Enter or change, clamping and resetting bad input", () => {
		const { container } = render(<EcoPagination total={187} jump />);
		const input = screen.getByLabelText("Go to") as HTMLInputElement;
		expect(input.value).toBe("1");
		expect(container.querySelector(".pager__jump span")?.textContent).toBe("of 8");
		// As in a browser: typing fires input events, leaving the field fires change.
		fireEvent.input(input, { target: { value: "5" } });
		expect(container.querySelector(".pg.on")?.textContent).toBe("1");
		fireEvent.change(input);
		expect(container.querySelector(".pg.on")?.textContent).toBe("5");
		fireEvent.input(input, { target: { value: "99" } });
		fireEvent.keyDown(input, { key: "Enter" });
		expect(container.querySelector(".pg.on")?.textContent).toBe("8");
		expect(input.value).toBe("8");
		fireEvent.input(input, { target: { value: "abc" } });
		fireEvent.change(input);
		expect(input.value).toBe("8");
	});

	it("compact form shows the position", () => {
		const { container } = render(<EcoPagination total={187} page={3} pageSize={25} form="compact" />);
		expect(container.querySelector(".pager__c")?.textContent).toBe("Page 3 of 8");
		expect(container.querySelector(".pager__size")).toBeNull();
	});

	it("passes the range to renderCount", () => {
		render(<EcoPagination total={187} page={2} renderCount={({ from, to, total, page, pages }) => `${from}/${to}/${total}/${page}/${pages}`} />);
		expect(screen.getByText("26/50/187/2/8")).toBeTruthy();
	});
});

describe("EcoFilterChips", () => {
	const filters: EcoFilter[] = [
		{
			key: "status",
			label: "Status",
			options: [
				{ label: "Open", value: "open" },
				{ label: "Waiting on customer", value: "waiting" },
				{ label: "Closed", value: "closed" },
			],
		},
		{ key: "owner", label: "Owner", apply: true, options: Array.from({ length: 12 }, (_, i) => ({ label: `Person ${i + 1}`, value: i + 1 })) },
		{ key: "age", label: "Age (days)", kind: "range" },
		{ key: "ref", label: "Reference", kind: "exact", hint: "The full id." },
	];

	function Host({ onChange, onFilterChange, initial = {} }: { onChange?: (v: EcoFilterValues) => void; onFilterChange?: (k: string, v: unknown) => void; initial?: EcoFilterValues }) {
		const [v, setV] = useState<EcoFilterValues>(initial);
		return (
			<>
				<EcoFilterChips
					filters={filters}
					label="Filter requests"
					value={v}
					onChange={(n) => {
						setV(n);
						onChange?.(n);
					}}
					onFilterChange={onFilterChange}
				/>
				<button type="button">Outside</button>
			</>
		);
	}
	const chip = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}`) });

	it("opens a checklist, toggles options live and summarises the chip", async () => {
		const onChange = vi.fn();
		const onFilterChange = vi.fn();
		render(<Host onChange={onChange} onFilterChange={onFilterChange} />);
		expect(screen.getByRole("group", { name: "Filter requests" })).toBeTruthy();
		const status = chip("Status");
		expect(status.getAttribute("aria-haspopup")).toBe("menu");
		fireEvent.click(status);
		expect(status.getAttribute("aria-expanded")).toBe("true");
		const menu = screen.getByRole("menu", { name: "Status" });
		expect(classes(menu)).toContain("is-open");
		const opts = screen.getAllByRole("menuitemcheckbox");
		expect(document.activeElement).toBe(opts[0]);
		fireEvent.click(opts[1]);
		expect(onChange).toHaveBeenLastCalledWith({ status: ["waiting"] });
		expect(onFilterChange).toHaveBeenLastCalledWith("status", ["waiting"]);
		expect(opts[1].getAttribute("aria-checked")).toBe("true");
		fireEvent.click(opts[0]);
		expect(screen.getByText("2 selected")).toBeTruthy();
		const lbl = menu.parentElement!.querySelector(".chip__lbl")!;
		expect(lbl.querySelector(".chip__k")?.textContent).toBe("Status");
		expect(lbl.querySelector(".chip__v")?.textContent).toBe("Waiting on cust…");
		expect(lbl.querySelector(".chip__n")?.textContent).toBe("+1");

		// Arrow keys move between options; Escape closes and returns focus to the chip.
		opts[0].focus();
		fireEvent.keyDown(opts[0], { key: "ArrowDown" });
		expect(document.activeElement).toBe(opts[1]);
		fireEvent.keyDown(opts[1], { key: "ArrowUp" });
		fireEvent.keyDown(document.activeElement!, { key: "ArrowUp" });
		expect(document.activeElement).toBe(opts[2]);
		fireEvent.keyDown(opts[2], { key: "Escape" });
		expect(classes(menu)).not.toContain("is-open");
		expect(document.activeElement).toBe(lbl);

		// The × clears the filter.
		fireEvent.click(screen.getByRole("button", { name: "Clear Status" }));
		expect(onFilterChange).toHaveBeenLastCalledWith("status", undefined);
		expect(onChange).toHaveBeenLastCalledWith({});
		await wait(5);
	});

	it("searches long lists and applies only on Apply", () => {
		const onChange = vi.fn();
		render(<Host onChange={onChange} />);
		fireEvent.click(chip("Owner"));
		const search = screen.getByRole("textbox", { name: "Search owners" });
		expect(document.activeElement).toBe(search);
		fireEvent.change(search, { target: { value: "person 1" } });
		expect(screen.getAllByRole("menuitemcheckbox").map((o) => o.textContent)).toEqual(["Person 1", "Person 10", "Person 11", "Person 12"]);
		fireEvent.change(search, { target: { value: "zzz" } });
		expect(screen.getByText("No owners match “zzz”.")).toBeTruthy();
		fireEvent.change(search, { target: { value: "" } });
		fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Person 3" }));
		expect(onChange).not.toHaveBeenCalled();
		fireEvent.click(screen.getByRole("button", { name: "Apply" }));
		expect(onChange).toHaveBeenLastCalledWith({ owner: [3] });
		expect(screen.getByRole("menu", { name: "Owner", hidden: true }).classList.contains("is-open")).toBe(false);
		expect(chip("Owner").querySelector(".chip__v")?.textContent).toBe("Person 3");
	});

	it("validates and applies a range", () => {
		const onChange = vi.fn();
		render(<Host onChange={onChange} />);
		const age = chip("Age");
		expect(age.getAttribute("aria-haspopup")).toBe("dialog");
		fireEvent.click(age);
		const [min, max] = screen.getAllByRole("spinbutton") as HTMLInputElement[];
		expect(document.activeElement).toBe(min);
		fireEvent.change(min, { target: { value: "30" } });
		fireEvent.change(max, { target: { value: "7" } });
		expect(screen.getByText("The minimum is above the maximum.")).toBeTruthy();
		expect(min.getAttribute("aria-invalid")).toBe("true");
		expect((screen.getByRole("button", { name: "Apply" }) as HTMLButtonElement).disabled).toBe(true);
		fireEvent.change(max, { target: { value: "" } });
		fireEvent.submit(min.closest("form")!);
		expect(onChange).toHaveBeenLastCalledWith({ age: { min: 30, max: null } });
		expect(chip("Age").querySelector(".chip__v")?.textContent).toBe("≥ 30");
	});

	it("applies an exact value and clears everything", () => {
		const onChange = vi.fn();
		const onFilterChange = vi.fn();
		render(<Host onChange={onChange} onFilterChange={onFilterChange} initial={{ status: ["open"] }} />);
		fireEvent.click(chip("Reference"));
		const input = screen.getByRole("textbox") as HTMLInputElement;
		expect(screen.getByText("The full id.").id).toBe(input.getAttribute("aria-describedby"));
		fireEvent.change(input, { target: { value: "  REQ-1042  " } });
		fireEvent.submit(input.closest("form")!);
		expect(onChange).toHaveBeenLastCalledWith({ status: ["open"], ref: "REQ-1042" });
		onFilterChange.mockClear();
		fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
		expect(onChange).toHaveBeenLastCalledWith({});
		// As in vue-ecosphere 1.2.1, Clear filters reports each filter it clears.
		expect(onFilterChange.mock.calls).toEqual([
			["status", undefined],
			["ref", undefined],
		]);
		expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
	});

	it("closes on a pointer down outside, without moving focus", async () => {
		render(<Host />);
		fireEvent.click(chip("Status"));
		await wait(5); // the outside listener attaches on the next tick
		const outside = screen.getByRole("button", { name: "Outside" });
		fireEvent.pointerDown(outside);
		expect(chip("Status").getAttribute("aria-expanded")).toBe("false");
		expect(document.activeElement).not.toBe(chip("Status"));
	});

	it("works uncontrolled", () => {
		const onChange = vi.fn();
		render(<EcoFilterChips filters={filters.slice(0, 1)} defaultValue={{ status: ["closed"] }} onChange={onChange} />);
		expect(chip("Status").querySelector(".chip__v")?.textContent).toBe("Closed");
		fireEvent.click(screen.getByRole("button", { name: "Clear Status" }));
		expect(onChange).toHaveBeenLastCalledWith({});
		expect(chip("Status").querySelector(".chip__v")).toBeNull();
	});
});

describe("EcoProgressSteps", () => {
	const steps = [{ title: "Upload" }, { title: "Read rows", description: "Reading.", count: "312 of 480", done: 312, total: 480 }, { title: "Import" }];

	it("derives states from current and shows live detail only on the current step", () => {
		const { container } = render(<EcoProgressSteps steps={steps} current={1} label="Import progress" />);
		const list = screen.getByRole("list", { name: "Import progress" });
		const li = list.querySelectorAll("li");
		expect(classes(li[0])).toContain("steps__item--done");
		expect(li[1].getAttribute("aria-current")).toBe("step");
		expect(li[1].querySelector(".badge")?.textContent).toBe("In progress");
		expect(container.querySelector<HTMLElement>(".bar > span")!.style.width).toBe("65%");
		expect(li[2].querySelector(".steps__live")).toBeNull();
		expect(li[2].querySelector(".badge")?.textContent).toBe("Upcoming");
	});

	it("lays out a numbered, linked row when horizontal", () => {
		render(<EcoProgressSteps steps={[{ title: "Account", href: "/account" }, ...steps.slice(1)]} current={1} horizontal label="Sign-up" />);
		expect(screen.getByRole("navigation", { name: "Sign-up" })).toBeTruthy();
		expect(screen.getByRole("link").getAttribute("href")).toBe("/account");
		expect(screen.getByText("(complete)")).toBeTruthy();
	});
});

describe("EcoDisclosure", () => {
	it("opens and closes from the summary, reporting both ways", async () => {
		const onToggle = vi.fn();
		const onOpenChange = vi.fn();
		const { container } = render(
			<EcoDisclosure title="Timing" count={3} meta="Total 4,539.25" onToggle={onToggle} onOpenChange={onOpenChange}>
				Detail
			</EcoDisclosure>,
		);
		const details = container.querySelector("details")!;
		expect(details.open).toBe(false);
		fireEvent.click(container.querySelector("summary")!);
		await wait(5);
		expect(details.open).toBe(true);
		expect(onToggle).toHaveBeenLastCalledWith(true);
		expect(onOpenChange).toHaveBeenLastCalledWith(true);
		fireEvent.click(container.querySelector("summary")!);
		await wait(5);
		expect(onToggle).toHaveBeenLastCalledWith(false);
	});

	it("is controlled through open / onOpenChange", async () => {
		function Host() {
			const [open, setOpen] = useState(true);
			return (
				<>
					<EcoDisclosure title="Notes" open={open} onOpenChange={setOpen}>
						Detail
					</EcoDisclosure>
					<button type="button" onClick={() => setOpen(false)}>
						Collapse
					</button>
				</>
			);
		}
		const { container } = render(<Host />);
		const details = container.querySelector("details")!;
		expect(details.open).toBe(true);
		fireEvent.click(screen.getByRole("button", { name: "Collapse" }));
		expect(details.open).toBe(false);
	});

	it("ignores clicks while disabled and describes why from meta", async () => {
		const onToggle = vi.fn();
		const { container } = render(<EcoDisclosure title="Attachments" disabled meta="None recorded" onToggle={onToggle} />);
		const summary = container.querySelector("summary")!;
		expect(summary.getAttribute("aria-disabled")).toBe("true");
		expect(document.getElementById(summary.getAttribute("aria-describedby")!)?.textContent).toBe("None recorded");
		fireEvent.click(summary);
		await wait(5);
		expect(container.querySelector("details")!.open).toBe(false);
		expect(onToggle).not.toHaveBeenCalled();
	});

	it("keeps one open at a time in an exclusive group", async () => {
		const { container } = render(
			<EcoDisclosureGroup exclusive>
				<EcoDisclosure title="One" defaultOpen>
					1
				</EcoDisclosure>
				<EcoDisclosure title="Two">2</EcoDisclosure>
			</EcoDisclosureGroup>,
		);
		const [one, two] = Array.from(container.querySelectorAll("details"));
		expect(one.getAttribute("name")).toBeTruthy();
		expect(one.getAttribute("name")).toBe(two.getAttribute("name"));
		fireEvent.click(two.querySelector("summary")!);
		await wait(5);
		expect(two.open).toBe(true);
		expect(one.open).toBe(false);
	});

	it("lets each item open on its own in a plain group", async () => {
		const { container } = render(
			<EcoDisclosureGroup>
				<EcoDisclosure title="One" defaultOpen>
					1
				</EcoDisclosure>
				<EcoDisclosure title="Two">2</EcoDisclosure>
			</EcoDisclosureGroup>,
		);
		const [one, two] = Array.from(container.querySelectorAll("details"));
		expect(one.hasAttribute("name")).toBe(false);
		fireEvent.click(two.querySelector("summary")!);
		await wait(5);
		expect([one.open, two.open]).toEqual([true, true]);
	});
});

describe("EcoTabs routed (to + as)", () => {
	const items = [
		{ key: "summary", label: "Summary", to: "/accounts/7" },
		{ key: "vehicles", label: "Vehicles", to: "/accounts/7/vehicles" },
	];

	it("renders each tab through the link component; the value marks the current one", () => {
		const navigate = vi.fn();
		const onChange = vi.fn();
		const Link = fakeLink(navigate);
		render(<EcoTabs as={Link} label="Account" value="vehicles" onChange={onChange} items={items} />);
		const nav = screen.getByRole("navigation", { name: "Account" });
		const links = Array.from(nav.querySelectorAll("a"));
		expect(links.map((a) => a.getAttribute("href"))).toEqual(["/app/accounts/7", "/app/accounts/7/vehicles"]);
		expect(links[1].getAttribute("aria-current")).toBe("page");
		expect(links[0].hasAttribute("aria-current")).toBe(false);
		fireEvent.click(links[0]);
		expect(navigate).toHaveBeenCalledWith("/accounts/7");
		expect(onChange).toHaveBeenCalledWith("summary");
		// A modifier click opens a new tab: no view change here.
		onChange.mockClear();
		fireEvent.click(links[0], { ctrlKey: true });
		expect(onChange).not.toHaveBeenCalled();
	});

	it("marks no tab current without a value (the route decides), and plain links without as", () => {
		const Link = fakeLink(vi.fn());
		const { container, rerender } = render(<EcoTabs as={Link} items={items} />);
		expect(container.querySelector("[aria-current]")).toBeNull();
		rerender(<EcoTabs items={items} />);
		const links = Array.from(container.querySelectorAll("a"));
		expect(links.map((a) => a.getAttribute("href"))).toEqual(["/accounts/7", "/accounts/7/vehicles"]);
		expect(links[0].getAttribute("aria-current")).toBe("page");
	});
});

describe("EcoProgressSteps links (to, as, reachable)", () => {
	const steps = [
		{ title: "Choose a supplier", to: "/new/supplier" },
		{ title: "Upload", to: "/new/upload" },
		{ title: "Map the columns", to: "/new/columns" },
		{ title: "Check prices", to: "/new/check", reachable: true },
		{ title: "Publish", href: "/new/publish" },
	];

	it("links complete steps and reachable upcoming ones, never the current step", () => {
		const navigate = vi.fn();
		const Link = fakeLink(navigate);
		const { container } = render(<EcoProgressSteps horizontal label="New price list" as={Link} current={2} steps={steps} />);
		const items = Array.from(container.querySelectorAll(".steps__item"));
		const link = (i: number) => items[i].querySelector("a.steps__lnk");
		expect(link(0)?.getAttribute("href")).toBe("/app/new/supplier");
		expect(link(0)?.querySelector(".sr")?.textContent).toBe(" (complete)");
		expect(link(2)).toBeNull(); // current
		expect(items[2].getAttribute("aria-current")).toBe("step");
		const reach = link(3)!;
		expect(reach.getAttribute("href")).toBe("/app/new/check");
		expect(reach.querySelector(".steps__mk")?.textContent).toBe("4");
		expect(reach.querySelector(".sr")).toBeNull();
		expect(link(4)).toBeNull(); // upcoming, not reachable
		fireEvent.click(reach);
		expect(navigate).toHaveBeenCalledWith("/new/check");
	});

	it("uses a string to as the href without a link component", () => {
		const { container } = render(<EcoProgressSteps horizontal current={1} steps={steps} />);
		expect(container.querySelector("a.steps__lnk")?.getAttribute("href")).toBe("/new/supplier");
		expect(container.querySelectorAll("a.steps__lnk")).toHaveLength(2);
	});
});

describe("navigation fixes (1.2.1)", () => {
	const filters: EcoFilter[] = [
		{ key: "age", label: "Age", kind: "range" },
		{ key: "team", label: "Team", options: [{ value: "a", label: "Alpha" }] },
	];

	it("EcoFilterChips: Clear filters reports a change for every filter it clears", () => {
		const onChange = vi.fn();
		const onFilterChange = vi.fn();
		render(<EcoFilterChips filters={filters} defaultValue={{ age: { min: 1, max: 2 }, team: ["a"] }} onChange={onChange} onFilterChange={onFilterChange} />);
		fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
		expect(onChange).toHaveBeenLastCalledWith({});
		expect(onFilterChange.mock.calls).toEqual([
			["age", undefined],
			["team", undefined],
		]);
	});

	it("EcoTabs: only the active tab points aria-controls at the rendered panel", () => {
		render(
			<EcoTabs
				items={[
					{ key: "a", label: "A" },
					{ key: "b", label: "B" },
				]}
				value="b"
				renderPanel={() => "Panel"}
			/>,
		);
		const [a, b] = screen.getAllByRole("tab");
		expect(a.hasAttribute("aria-controls")).toBe(false);
		expect(screen.getByRole("tabpanel").id).toBe(b.getAttribute("aria-controls"));
	});
});
