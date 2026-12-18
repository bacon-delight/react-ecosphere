import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import {
	EcoDataTable,
	EcoFindings,
	EcoLeaderRow,
	EcoListRow,
	EcoRowGroup,
	EcoRowItem,
	EcoTable,
	EcoTaskRow,
	EcoTimeline,
	EcoTreeTable,
	EcoTreeView,
} from "../src/lib";
import type { EcoRowKey, EcoTableColumn, EcoTableRow, EcoTableSort, EcoTreeNode, EcoTreeTableRow } from "../src/lib";

const columns: EcoTableColumn[] = [
	{ key: "name", label: "Request", sortable: true },
	{ key: "age", label: "Age", numeric: true, sortable: true },
];
const rows = [
	{ id: "a", name: "Deploy request", age: 3 },
	{ id: "b", name: "Access review", age: 12 },
	{ id: "c", name: "Key rotation", age: 6 },
];
const firstCol = (root: HTMLElement = document.body) =>
	Array.from(root.querySelectorAll("tbody tr")).map((tr) => tr.querySelectorAll("td")[0]?.textContent);
const heads = () => Array.from(document.querySelectorAll<HTMLElement>("thead th"));
const bodyRows = () => Array.from(document.querySelectorAll<HTMLElement>("tbody > tr"));

describe("EcoTable", () => {
	it("sorts internally and cycles asc → desc → none, setting aria-sort", () => {
		const onSortChange = vi.fn();
		render(<EcoTable columns={columns} rows={rows} onSortChange={onSortChange} />);
		const btn = () => heads()[1].querySelector<HTMLButtonElement>("button.sortbtn")!;
		fireEvent.click(btn());
		expect(onSortChange).toHaveBeenLastCalledWith({ key: "age", dir: "asc" });
		expect(firstCol()).toEqual(["Deploy request", "Key rotation", "Access review"]);
		expect(heads()[1].getAttribute("aria-sort")).toBe("ascending");
		expect(btn().querySelector("i")?.className).toBe("ri-arrow-up-line");

		fireEvent.click(btn());
		expect(firstCol()).toEqual(["Access review", "Key rotation", "Deploy request"]);
		expect(heads()[1].getAttribute("aria-sort")).toBe("descending");
		expect(btn().querySelector("i")?.className).toBe("ri-arrow-down-line");

		fireEvent.click(btn());
		expect(onSortChange).toHaveBeenLastCalledWith(null);
		expect(firstCol()).toEqual(["Deploy request", "Access review", "Key rotation"]);
		expect(heads()[1].hasAttribute("aria-sort")).toBe(false);
	});

	it("sorts text with a controlled sort and leaves rows alone with manualSort", () => {
		const sort: EcoTableSort = { key: "name", dir: "asc" };
		const onSortChange = vi.fn();
		const { rerender } = render(<EcoTable columns={columns} rows={rows} sort={sort} onSortChange={onSortChange} />);
		expect(firstCol()).toEqual(["Access review", "Deploy request", "Key rotation"]);
		rerender(<EcoTable columns={columns} rows={rows} sort={sort} onSortChange={onSortChange} manualSort />);
		expect(firstCol()).toEqual(["Deploy request", "Access review", "Key rotation"]);
		expect(heads()[0].getAttribute("aria-sort")).toBe("ascending");
		// Controlled: a click reports the next sort but the table follows the prop.
		fireEvent.click(heads()[0].querySelector("button")!);
		expect(onSortChange).toHaveBeenLastCalledWith({ key: "name", dir: "desc" });
		expect(heads()[0].getAttribute("aria-sort")).toBe("ascending");
	});

	it("sorts with sortValue, empty values last in either direction", () => {
		const cols: EcoTableColumn[] = [{ key: "name", label: "Name", sortable: true, sortValue: (r) => r.rank }];
		const data = [
			{ id: 1, name: "B", rank: 2 },
			{ id: 2, name: "none", rank: null },
			{ id: 3, name: "A", rank: 1 },
		];
		const { rerender } = render(<EcoTable columns={cols} rows={data} sort={{ key: "name", dir: "asc" }} />);
		expect(firstCol()).toEqual(["A", "B", "none"]);
		rerender(<EcoTable columns={cols} rows={data} sort={{ key: "name", dir: "desc" }} />);
		expect(firstCol()).toEqual(["none", "B", "A"]);
	});

	it("binds selected / onSelectedChange and drives the select-all checkbox, including indeterminate", () => {
		const changes: EcoRowKey[][] = [];
		function Harness() {
			const [selected, setSelected] = useState<EcoRowKey[]>([]);
			return (
				<EcoTable
					columns={columns}
					rows={rows}
					selectable
					selected={selected}
					onSelectedChange={(v) => {
						changes.push(v);
						setSelected(v);
					}}
				/>
			);
		}
		render(<Harness />);
		const all = () => document.querySelector<HTMLInputElement>("thead input.cbox")!;
		const boxes = () => Array.from(document.querySelectorAll<HTMLInputElement>("tbody input.cbox"));

		fireEvent.click(boxes()[1]);
		expect(changes.at(-1)).toEqual(["b"]);
		expect(all().indeterminate).toBe(true);
		expect(all().checked).toBe(false);
		expect(bodyRows()[1].classList.contains("is-sel")).toBe(true);
		expect(all().hasAttribute("indeterminate")).toBe(false); // the property only, after mount

		fireEvent.click(all());
		expect(changes.at(-1)).toEqual(["b", "a", "c"]);
		expect(all().indeterminate).toBe(false);
		expect(all().checked).toBe(true);

		fireEvent.click(all());
		expect(changes.at(-1)).toEqual([]);
		expect(boxes()[0].getAttribute("aria-label")).toBe("Select Deploy request");
	});

	it("selects uncontrolled from defaultSelected, keeping keys from other pages", () => {
		const onSelectedChange = vi.fn();
		render(<EcoTable columns={columns} rows={rows} selectable defaultSelected={["zz", "a"]} onSelectedChange={onSelectedChange} rowLabel={(r) => `#${r.id}`} />);
		const all = document.querySelector<HTMLInputElement>("thead input.cbox")!;
		expect(all.indeterminate).toBe(true);
		fireEvent.click(all);
		expect(onSelectedChange).toHaveBeenLastCalledWith(["zz", "a", "b", "c"]);
		fireEvent.click(all);
		expect(onSelectedChange).toHaveBeenLastCalledWith(["zz"]);
		expect(screen.getByRole("checkbox", { name: "Select #c" })).toBeTruthy();
	});

	it("disables select-all while loading or with no rows", () => {
		const { rerender } = render(<EcoTable columns={columns} rows={rows} selectable loading />);
		expect(document.querySelector<HTMLInputElement>("thead input.cbox")!.disabled).toBe(true);
		expect(document.querySelector("table")!.getAttribute("aria-busy")).toBe("true");
		expect(bodyRows().every((tr) => tr.getAttribute("aria-hidden") === "true")).toBe(true);
		rerender(<EcoTable columns={columns} rows={[]} selectable />);
		expect(document.querySelector<HTMLInputElement>("thead input.cbox")!.disabled).toBe(true);
	});

	it("marks the wrapper is-scrolled while scrolled sideways and still calls onScroll", () => {
		const onScroll = vi.fn();
		const { container } = render(<EcoTable columns={columns} rows={rows} onScroll={onScroll} />);
		const wrap = container.firstElementChild as HTMLElement;
		wrap.scrollLeft = 40;
		fireEvent.scroll(wrap);
		expect(wrap.classList.contains("is-scrolled")).toBe(true);
		wrap.scrollLeft = 0;
		fireEvent.scroll(wrap);
		expect(wrap.classList.contains("is-scrolled")).toBe(false);
		expect(onScroll).toHaveBeenCalledTimes(2);
	});

	it("renders renderCell / renderHead entries with their scope, falling back to the column text", () => {
		render(
			<EcoTable
				columns={[...columns, { key: "act", label: "Actions", action: true }]}
				rows={rows}
				renderCell={{
					name: ({ row, value, index }) => <b>{`${String(value)} ${row.id} ${index}`}</b>,
					act: () => null,
				}}
				renderHead={{ age: ({ column }) => <abbr>{column.label}</abbr> }}
			/>,
		);
		expect(firstCol()).toEqual(["Deploy request a 0", "Access review b 1", "Key rotation c 2"]);
		expect(heads()[1].querySelector("abbr")?.textContent).toBe("Age");
		expect(heads()[2].querySelector(".sr")?.textContent).toBe("Actions");
	});

	it("shows empty in a full-width row when there are no rows", () => {
		render(<EcoTable columns={columns} rows={[]} selectable empty={<p className="caption">None yet.</p>} />);
		const td = document.querySelector("tbody td")!;
		expect(td.getAttribute("colspan")).toBe("3");
		expect(td.textContent).toBe("None yet.");
	});
});

describe("EcoTable expandable rows", () => {
	const detail = ({ row, index }: { row: EcoTableRow; index: number }) => <p className="detail">{`${row.name} #${index}`}</p>;

	type Extra = Record<string, unknown> & { component?: typeof EcoTable | typeof EcoDataTable; selected?: EcoRowKey[] };
	function mountExpandable(extra: Extra = {}, initial: EcoRowKey[] = []) {
		const { component: Component = EcoTable, ...props } = extra;
		const calls = { expanded: [] as EcoRowKey[][], selected: [] as EcoRowKey[][], expand: [] as EcoTableRow[], collapse: [] as EcoTableRow[] };
		let set: (v: EcoRowKey[]) => void = () => {};
		function Harness() {
			const [expanded, setExpanded] = useState<EcoRowKey[]>(initial);
			const [selected, setSelected] = useState<EcoRowKey[]>((props.selected as EcoRowKey[]) ?? []);
			set = setExpanded;
			const C = Component as typeof EcoTable;
			return (
				<C
					columns={columns}
					rows={rows}
					expandable
					{...props}
					expanded={expanded}
					onExpandedChange={(v) => {
						calls.expanded.push(v);
						setExpanded(v);
					}}
					selected={selected}
					onSelectedChange={(v) => {
						calls.selected.push(v);
						setSelected(v);
					}}
					onExpand={(r) => calls.expand.push(r)}
					onCollapse={(r) => calls.collapse.push(r)}
					renderExpanded={detail}
				/>
			);
		}
		const r = render(<Harness />);
		return { ...r, calls, setExpanded: (v: EcoRowKey[]) => act(() => set(v)) };
	}
	const tog = () => Array.from(document.querySelectorAll<HTMLButtonElement>("button.table__tog"));

	it("toggles a full-width detail row under its row, with expanded / onExpandedChange, events and ARIA", () => {
		const { calls, setExpanded } = mountExpandable();
		const head = heads();
		expect(head).toHaveLength(columns.length + 1);
		expect(head[0].classList.contains("col-exp")).toBe(true);
		expect(head[0].querySelector(".sr")?.textContent).toBe("Details");

		expect(tog()).toHaveLength(3);
		expect(tog()[1].getAttribute("aria-expanded")).toBe("false");
		expect(tog()[1].hasAttribute("aria-controls")).toBe(false);
		expect(tog()[1].getAttribute("aria-label")).toBe("Show details for Access review");

		fireEvent.click(tog()[1]);
		expect(calls.expanded[0]).toEqual(["b"]);
		expect(calls.expand[0]).toEqual(rows[1]);
		const trs = bodyRows();
		expect(trs).toHaveLength(4);
		expect(trs[1].classList.contains("is-open")).toBe(true);
		const det = trs[2];
		expect(det.classList.contains("table__detail")).toBe(true);
		expect(det.querySelectorAll("td")).toHaveLength(1);
		expect(det.querySelector("td")!.getAttribute("colspan")).toBe(String(columns.length + 1));
		expect(det.querySelector(".detail")!.textContent).toBe("Access review #1");
		expect(tog()[1].getAttribute("aria-expanded")).toBe("true");
		expect(tog()[1].getAttribute("aria-controls")).toBe(det.id);
		expect(tog()[1].getAttribute("aria-label")).toBe("Hide details for Access review");

		fireEvent.click(tog()[1]);
		expect(calls.collapse[0]).toEqual(rows[1]);
		expect(calls.expanded.at(-1)).toEqual([]);
		expect(bodyRows()).toHaveLength(3);

		setExpanded(["a", "c"]);
		expect(Array.from(document.querySelectorAll("tr.table__detail")).map((tr) => tr.textContent)).toEqual(["Deploy request #0", "Key rotation #2"]);
	});

	it("only rows the expandable function accepts get a toggle; label props take prefixes or functions", () => {
		mountExpandable(
			{
				expandable: (r: EcoTableRow) => r.age > 4,
				expandLabel: "Details zu",
				collapseLabel: (r: EcoTableRow) => `${r.name} schließen`,
				expandColumnLabel: "Mehr",
			},
			["a", "b"],
		);
		const cells = bodyRows()
			.filter((tr) => !tr.classList.contains("table__detail"))
			.map((tr) => tr.querySelector("td.col-exp")!);
		expect(cells.map((c) => !!c.querySelector("button"))).toEqual([false, true, true]);
		// "a" is listed as expanded but cannot expand, so only "b" opens.
		expect(document.querySelectorAll("tr.table__detail")).toHaveLength(1);
		expect(cells[1].querySelector("button")!.getAttribute("aria-label")).toBe("Access review schließen");
		expect(cells[2].querySelector("button")!.getAttribute("aria-label")).toBe("Details zu Key rotation");
		expect(document.querySelector("thead th.col-exp")!.textContent).toBe("Mehr");
	});

	it("keeps the detail row under its row when sorting", () => {
		mountExpandable({ sort: { key: "age", dir: "asc" } }, ["b"]);
		const trs = bodyRows();
		expect(trs.map((tr) => tr.classList.contains("table__detail"))).toEqual([false, false, false, true]);
		expect(trs[2].textContent).toContain("Access review");
		expect(trs[3].textContent).toBe("Access review #2");
	});

	it("sits after the selection column, keeps pinned offsets and widens loading and empty colspans", () => {
		const { calls, rerender } = mountExpandable({ selectable: true, pinFirst: true }, ["a"]);
		const head = heads();
		expect(head).toHaveLength(columns.length + 2);
		expect([...head[0].classList]).toEqual(expect.arrayContaining(["col-sel", "is-pin"]));
		expect([...head[1].classList]).toEqual(expect.arrayContaining(["col-exp", "is-pin", "is-pin--next"]));
		expect([...head[2].classList]).toEqual(expect.arrayContaining(["is-pin", "is-pin--next", "is-pin--exp"]));

		const row = bodyRows()[0];
		const tds = row.querySelectorAll("td");
		expect(tds[0].classList.contains("col-sel")).toBe(true);
		expect(tds[1].classList.contains("col-exp")).toBe(true);
		const det = bodyRows()[1];
		expect(det.classList.contains("table__detail--sel")).toBe(true);
		expect(det.querySelector("td")!.getAttribute("colspan")).toBe(String(columns.length + 2));

		// Selecting a row leaves its expansion alone, and toggling leaves the selection alone.
		fireEvent.click(row.querySelector("input.cbox")!);
		expect(calls.selected.at(-1)).toEqual(["a"]);
		expect(calls.expanded).toEqual([]);
		fireEvent.click(row.querySelector("button.table__tog")!);
		expect(calls.expanded.at(-1)).toEqual([]);
		expect(calls.selected).toHaveLength(1);

		rerender(<EcoTable columns={columns} rows={rows} expandable selectable loading />);
		expect(Array.from(document.querySelectorAll("tbody td")).every((td) => td.getAttribute("colspan") === String(columns.length + 2))).toBe(true);
		expect(document.querySelector("button.table__tog")).toBeNull();
	});

	it("works uncontrolled from defaultExpanded", () => {
		const onExpandedChange = vi.fn();
		render(<EcoTable columns={columns} rows={rows} expandable defaultExpanded={["c"]} onExpandedChange={onExpandedChange} renderExpanded={detail} />);
		expect(document.querySelector(".detail")!.textContent).toBe("Key rotation #2");
		fireEvent.click(tog()[0]);
		expect(onExpandedChange).toHaveBeenLastCalledWith(["c", "a"]);
		expect(document.querySelectorAll(".detail")).toHaveLength(2);
	});

	it("EcoDataTable forwards expandable, expanded, renderExpanded and the events", () => {
		const { calls, rerender } = mountExpandable({ component: EcoDataTable, title: "Open requests", compact: true, selectable: true });
		expect(document.querySelector("table.table--compact")).toBeTruthy();
		fireEvent.click(tog()[2]);
		expect(calls.expanded[0]).toEqual(["c"]);
		expect(calls.expand[0]).toEqual(rows[2]);
		expect(document.querySelector("tr.table__detail .detail")!.textContent).toBe("Key rotation #2");
		expect(document.querySelector("tr.table__detail td")!.getAttribute("colspan")).toBe(String(columns.length + 2));
		fireEvent.click(tog()[2]);
		expect(calls.collapse[0]).toEqual(rows[2]);

		// The error state replaces the table.
		rerender(<EcoDataTable columns={columns} rows={rows} error="Timed out." />);
		expect(document.querySelector("table")).toBeNull();
		expect(screen.getByRole("alert").textContent).toContain("Timed out.");
	});

	it("EcoDataTable shows empty with no rows", () => {
		render(<EcoDataTable columns={columns} rows={[]} expandable renderExpanded={detail} empty={<div className="empty">No requests</div>} />);
		expect(document.querySelector("table")).toBeNull();
		expect(document.querySelector(".empty")!.textContent).toBe("No requests");
	});
});

describe("EcoDataTable", () => {
	it("switches the top bar to the selection state with renderActions and Clear selection", () => {
		const renderActions = vi.fn(({ selected, clear }: { selected: EcoRowKey[]; clear: () => void }) => (
			<button type="button" onClick={clear}>{`Delete ${selected.length}`}</button>
		));
		function Harness() {
			const [selected, setSelected] = useState<EcoRowKey[]>([]);
			return (
				<EcoDataTable
					title="Open requests"
					count={3}
					columns={columns}
					rows={rows}
					selectable
					selected={selected}
					onSelectedChange={setSelected}
					tools={<button type="button">Refresh</button>}
					renderActions={renderActions}
				/>
			);
		}
		render(<Harness />);
		const region = screen.getByRole("region", { name: "Open requests" });
		expect(region.querySelector(".dtable__n")?.textContent).toBe("3");
		expect(screen.getByRole("button", { name: "Refresh" })).toBeTruthy();

		fireEvent.click(screen.getByRole("checkbox", { name: "Select Access review" }));
		const top = document.querySelector(".dtable__top")!;
		expect(top.classList.contains("is-sel")).toBe(true);
		expect(top.querySelector(".dtable__t")!.textContent).toBe("1 selected");
		expect(screen.queryByRole("button", { name: "Refresh" })).toBeNull();
		expect(renderActions).toHaveBeenLastCalledWith(expect.objectContaining({ selected: ["b"] }));

		fireEvent.click(screen.getByRole("button", { name: "Delete 1" }));
		expect(document.querySelector(".dtable__top")!.classList.contains("is-sel")).toBe(false);

		fireEvent.click(screen.getByRole("checkbox", { name: "Select Key rotation" }));
		fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
		expect(screen.getByRole("checkbox", { name: "Select Key rotation" })).toHaveProperty("checked", false);
	});

	it("calls onRetry from the error notice unless errorActions replace it", () => {
		const onRetry = vi.fn();
		const { rerender } = render(<EcoDataTable title="Open requests" error="Timed out." onRetry={onRetry} />);
		expect(screen.getByRole("alert").textContent).toContain("Rows did not load.");
		fireEvent.click(screen.getByRole("button", { name: "Retry" }));
		expect(onRetry).toHaveBeenCalledTimes(1);
		rerender(<EcoDataTable error="Timed out." errorTitle="Nope." errorActions={<button type="button">Clear sorting</button>} />);
		expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
		expect(screen.getByRole("button", { name: "Clear sorting" })).toBeTruthy();
	});

	it("frames children instead of its own table, with maxHeight on the scroll area", () => {
		render(
			<EcoDataTable title="Units" maxHeight="200px" bar={<input aria-label="Search" />} footer={<p>Pager</p>}>
				<table className="mine" />
			</EcoDataTable>,
		);
		const scroll = document.querySelector<HTMLElement>(".dtable__scroll")!;
		expect(scroll.style.maxHeight).toBe("200px");
		expect(scroll.querySelector("table.mine")).toBeTruthy();
		expect(document.querySelector(".dtable__bar input")).toBeTruthy();
		expect(document.querySelector(".dtable__foot")!.textContent).toBe("Pager");
	});

	it("sorts uncontrolled and reports through onSortChange", () => {
		const onSortChange = vi.fn();
		render(<EcoDataTable columns={columns} rows={rows} defaultSort={{ key: "age", dir: "desc" }} onSortChange={onSortChange} />);
		expect(Array.from(document.querySelectorAll("tbody th")).map((th) => th.textContent)).toEqual(["Access review", "Key rotation", "Deploy request"]);
		fireEvent.click(screen.getByRole("button", { name: "Age" }));
		expect(onSortChange).toHaveBeenLastCalledWith(null);
	});
});

describe("EcoListRow", () => {
	it("calls onOpen from its title button, but not from its own buttons", () => {
		const onOpen = vi.fn();
		const onMore = vi.fn();
		const onStarredChange = vi.fn();
		const { container } = render(
			<EcoListRow title="Deploy request" subtitle="Release 4.12" meta="2:20 PM" onOpen={onOpen} onMore={onMore} onStarredChange={onStarredChange} />,
		);
		const row = container.querySelector<HTMLElement>(".listrow")!;
		expect(row.getAttribute("role")).toBeNull();
		// The title button is the row's one way in: its hit area covers the row in CSS, and a
		// native button turns Enter and Space into a click.
		const title = container.querySelector<HTMLButtonElement>("button.listrow__t")!;
		fireEvent.click(title);
		expect(onOpen).toHaveBeenCalledTimes(1);
		fireEvent.click(title);
		expect(onOpen).toHaveBeenCalledTimes(2);
		fireEvent.keyDown(row, { key: "Enter" });
		fireEvent.click(row);
		expect(onOpen).toHaveBeenCalledTimes(2);

		const star = container.querySelector<HTMLElement>(".listrow__lead")!;
		expect(star.getAttribute("aria-label")).toBe("Star Deploy request");
		fireEvent.click(star);
		expect(onStarredChange).toHaveBeenLastCalledWith(true);
		expect(star.getAttribute("aria-pressed")).toBe("true");
		expect(star.getAttribute("aria-label")).toBe("Unstar Deploy request");
		fireEvent.keyDown(star, { key: "Enter" });
		const more = container.querySelector<HTMLElement>(".listrow__more")!;
		fireEvent.click(more);
		expect(onMore).toHaveBeenCalledTimes(1);
		expect(onOpen).toHaveBeenCalledTimes(2);
	});

	it("is controlled through starred / onStarredChange", () => {
		function Harness() {
			const [starred, setStarred] = useState(true);
			return <EcoListRow title="Backup" read starred={starred} onStarredChange={setStarred} />;
		}
		const { container } = render(<Harness />);
		const star = container.querySelector<HTMLElement>(".listrow__lead")!;
		expect(star.classList.contains("is-on")).toBe(true);
		fireEvent.click(star);
		expect(star.getAttribute("aria-pressed")).toBe("false");
		expect(container.querySelector(".sr")).toBeNull(); // read: no "Unread"
	});
});

describe("EcoRowItem and EcoRowGroup", () => {
	it("opens from its name button and acts from its buttons without opening", () => {
		const onOpen = vi.fn();
		const onSave = vi.fn();
		const onAction = vi.fn();
		const { container } = render(<EcoRowItem name="Asha Rao" onOpen={onOpen} onSave={onSave} onAction={onAction} />);
		const row = container.firstElementChild as HTMLElement;
		expect(row.getAttribute("role")).toBeNull();
		fireEvent.click(screen.getByRole("button", { name: "Asha Rao" }));
		fireEvent.click(screen.getByRole("button", { name: "Asha Rao" }));
		expect(onOpen).toHaveBeenCalledTimes(2);
		const save = screen.getByRole("button", { name: "Save Asha Rao" });
		expect(save.getAttribute("aria-pressed")).toBe("false");
		fireEvent.click(save);
		fireEvent.keyDown(save, { key: "Enter" });
		fireEvent.click(screen.getByRole("button", { name: "Open" }));
		expect(onSave).toHaveBeenCalledTimes(1);
		expect(onAction).toHaveBeenCalledTimes(1);
		expect(onOpen).toHaveBeenCalledTimes(2);
	});

	it("reports the data item from each row, and renders renderActions per item", () => {
		const onOpen = vi.fn();
		const onSave = vi.fn();
		const items = [
			{ id: 1, name: "Asha" },
			{ id: 2, name: "Ben", saved: true },
		];
		const { rerender } = render(<EcoRowGroup title="Strong" items={items} onOpen={onOpen} onSave={onSave} />);
		expect(screen.getByRole("heading", { level: 2, name: "Strong" })).toBeTruthy();
		fireEvent.click(screen.getByText("Ben"));
		expect(onOpen).toHaveBeenLastCalledWith(items[1]);
		fireEvent.click(screen.getByRole("button", { name: "Save Asha" }));
		expect(onSave).toHaveBeenLastCalledWith(items[0]);
		rerender(<EcoRowGroup title="Strong" level={4} items={items} renderActions={({ item }) => <a href={`/p/${item.id}`}>{`View ${item.name}`}</a>} />);
		expect(screen.getByRole("link", { name: "View Ben" }).getAttribute("href")).toBe("/p/2");
		expect(screen.queryByRole("button", { name: "Open" })).toBeNull();
	});
});

describe("EcoTaskRow and EcoLeaderRow", () => {
	it("calls onAction, onSnooze and onDismiss", () => {
		const onAction = vi.fn();
		const onSnooze = vi.fn();
		const onDismiss = vi.fn();
		render(<EcoTaskRow title="Certificate renewal" actionLabel="Renew now" onAction={onAction} onSnooze={onSnooze} onDismiss={onDismiss} />);
		fireEvent.click(screen.getByRole("button", { name: "Renew now" }));
		fireEvent.click(screen.getByRole("button", { name: "Snooze Certificate renewal" }));
		fireEvent.click(screen.getByRole("button", { name: "Dismiss Certificate renewal" }));
		expect([onAction, onSnooze, onDismiss].map((f) => f.mock.calls.length)).toEqual([1, 1, 1]);
	});

	it("is a pressed button only when selectable", () => {
		const onClick = vi.fn();
		const { rerender } = render(<EcoLeaderRow name="Asha" rank={1} onClick={onClick} />);
		expect(screen.queryByRole("button")).toBeNull();
		rerender(<EcoLeaderRow name="Asha" rank={1} selectable selected onClick={onClick} />);
		const b = screen.getByRole("button");
		expect(b.getAttribute("aria-pressed")).toBe("true");
		fireEvent.click(b);
		expect(onClick).toHaveBeenCalledTimes(1);
	});
});

describe("EcoFindings", () => {
	it("ties each link to its sentence and names the tone for screen readers", () => {
		render(<EcoFindings items={[{ tone: "danger", text: "**West** fell **18%**", link: { label: "See rows", href: "/w" } }, { text: "Note" }]} />);
		const list = screen.getByRole("list", { name: "Findings" });
		const link = within(list).getByRole("link", { name: "See rows" });
		const p = document.getElementById(link.getAttribute("aria-describedby")!)!;
		expect(p.textContent).toBe("Problem: West fell 18%");
		expect(p.querySelectorAll("b")).toHaveLength(2);
		expect(list.querySelectorAll("[id]")).toHaveLength(1);
	});
});

describe("EcoTreeTable", () => {
	const ttCols: EcoTableColumn[] = [
		{ key: "name", label: "Unit" },
		{ key: "staff", label: "Staff", numeric: true },
	];
	const ttRows: EcoTreeTableRow[] = [
		{
			id: "north",
			cells: { name: "North", staff: 4 },
			more: { message: "3 of 9", label: "Show more" },
			children: [
				{ id: "leeds", cells: { name: "Leeds", staff: 2 }, children: [{ id: "north", cells: { name: "North" } }] },
				{ id: "hull", cells: { name: "Hull" }, state: "error" },
			],
		},
	];

	it("opens levels with onToggle / onExpandedChange and never expands a repeat", () => {
		const onToggle = vi.fn();
		const onRetry = vi.fn();
		const onMore = vi.fn();
		function Harness() {
			const [expanded, setExpanded] = useState<string[]>([]);
			return <EcoTreeTable columns={ttCols} rows={ttRows} expanded={expanded} onExpandedChange={setExpanded} onToggle={onToggle} onRetry={onRetry} onMore={onMore} />;
		}
		render(<Harness />);
		const north = screen.getByRole("button", { name: "Expand children for North" });
		expect(north.getAttribute("aria-expanded")).toBe("false");
		fireEvent.click(north);
		expect(onToggle).toHaveBeenLastCalledWith(ttRows[0], true);
		expect(north.getAttribute("aria-expanded")).toBe("true");
		expect(north.getAttribute("aria-label")).toBe("Collapse children for North");
		fireEvent.click(screen.getByRole("button", { name: "Show more" }));
		expect(onMore).toHaveBeenLastCalledWith(ttRows[0]);

		fireEvent.click(screen.getByRole("button", { name: "Expand children for Leeds" }));
		// The repeated "North" row under Leeds has no toggle and says why.
		expect(screen.getAllByRole("button", { name: /children for North/ })).toHaveLength(1);
		expect(screen.getByText("Repeats higher up, so it is not expanded again.")).toBeTruthy();
		expect((document.querySelectorAll("tbody tr")[2] as HTMLElement).style.getPropertyValue("--ttable-depth")).toBe("2");

		fireEvent.click(screen.getByRole("button", { name: "Expand children for Hull" }));
		fireEvent.click(screen.getByRole("button", { name: "Retry" }));
		expect(onRetry).toHaveBeenLastCalledWith(ttRows[0].children![1]);
	});
});

describe("EcoTreeView", () => {
	const nodes: EcoTreeNode[] = [
		{
			id: "leeds",
			label: "Leeds branch",
			meta: "3 depots",
			children: [
				{ id: "central", label: "Leeds Central depot" },
				{ id: "kirkstall", label: "Kirkstall depot" },
			],
		},
		{ id: "york", label: "York branch", meta: "4 depots", hasChildren: true },
	];

	function SelectTree(props: { onExpanded?: (v: string[]) => void; onSelected?: (v: string | string[] | null) => void; onToggle?: (n: EcoTreeNode, open: boolean) => void; extra?: Record<string, unknown>; children?: ReactNode }) {
		const [expanded, setExpanded] = useState<string[]>([]);
		const [selected, setSelected] = useState<string | string[] | null>(null);
		return (
			<EcoTreeView
				nodes={nodes}
				selectable
				expanded={expanded}
				onExpandedChange={(v) => {
					props.onExpanded?.(v);
					setExpanded(v);
				}}
				selected={selected}
				onSelectedChange={(v) => {
					props.onSelected?.(v);
					setSelected(v);
				}}
				onToggle={props.onToggle}
				{...props.extra}
			/>
		);
	}
	const items = () => screen.getAllByRole("treeitem");

	it("expands with ArrowRight, moves into the branch, and collapses with ArrowLeft", () => {
		const onExpanded = vi.fn();
		const onSelected = vi.fn();
		const onToggle = vi.fn();
		render(<SelectTree onExpanded={onExpanded} onSelected={onSelected} onToggle={onToggle} />);
		const leeds = () => items()[0];
		expect(screen.getByRole("tree")).toBeTruthy();
		expect(leeds().getAttribute("tabindex")).toBe("0");
		expect(leeds().getAttribute("aria-expanded")).toBe("false");
		expect(leeds().getAttribute("aria-level")).toBe("1");
		expect(leeds().getAttribute("aria-posinset")).toBe("1");
		expect(leeds().getAttribute("aria-setsize")).toBe("2");

		fireEvent.keyDown(leeds(), { key: "ArrowRight" });
		expect(onExpanded).toHaveBeenLastCalledWith(["leeds"]);
		expect(onToggle.mock.calls[0][1]).toBe(true);
		expect(leeds().getAttribute("aria-expanded")).toBe("true");
		expect(items()).toHaveLength(4);

		fireEvent.keyDown(leeds(), { key: "ArrowRight" });
		const central = items()[1];
		expect(central.getAttribute("tabindex")).toBe("0");
		expect(leeds().getAttribute("tabindex")).toBe("-1");
		expect(document.activeElement).toBe(central);
		expect(central.getAttribute("aria-level")).toBe("2");

		fireEvent.keyDown(central, { key: "Enter" });
		expect(onSelected).toHaveBeenLastCalledWith("central");
		expect(central.getAttribute("aria-selected")).toBe("true");

		fireEvent.keyDown(central, { key: "ArrowLeft" });
		expect(document.activeElement).toBe(leeds());
		fireEvent.keyDown(leeds(), { key: "ArrowLeft" });
		expect(onExpanded).toHaveBeenLastCalledWith([]);
		expect(leeds().getAttribute("aria-expanded")).toBe("false");
	});

	it("moves with Up/Down/Home/End and type-ahead, selects with Space and clicks", () => {
		render(<SelectTree />);
		screen.getByRole("tree");
		// Keys reach the tree from the focused treeitem (the roving tab stop).
		const key = (k: string) => fireEvent.keyDown(document.activeElement!, { key: k });
		act(() => items()[0].focus());
		key("End");
		expect(document.activeElement).toBe(items()[1]);
		key("Home");
		expect(document.activeElement).toBe(items()[0]);
		key("ArrowDown");
		expect(document.activeElement).toBe(items()[1]);
		key("ArrowUp");
		expect(document.activeElement).toBe(items()[0]);
		key("y");
		expect(document.activeElement?.textContent).toContain("York branch");
		// A parent is not selectable by default: Space toggles it open.
		key(" ");
		expect(items()[1].getAttribute("aria-expanded")).toBe("true");
		expect(items()[1].hasAttribute("aria-selected")).toBe(false);
		// York has unloaded children: no branch items yet.
		expect(items()).toHaveLength(2);
		// Unhandled keys pass through.
		const ev = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
		act(() => {
			document.activeElement!.dispatchEvent(ev);
		});
		expect(ev.defaultPrevented).toBe(false);

		// The treeitem is the row (`tree__item`) itself.
		fireEvent.click(items()[0]);
		expect(items()[0].getAttribute("aria-expanded")).toBe("true");
		fireEvent.click(screen.getByText("Kirkstall depot"));
		expect(screen.getByRole("treeitem", { name: "Kirkstall depot" }).getAttribute("aria-selected")).toBe("true");
	});

	it("selects several with multiple, parents with selectParents", () => {
		const onSelect = vi.fn();
		render(<EcoTreeView nodes={nodes} selectable multiple selectParents defaultSelected={["york"]} onSelect={onSelect} />);
		expect(screen.getByRole("tree").getAttribute("aria-multiselectable")).toBe("true");
		// An item is named by what its row shows: label, then meta.
		const leeds = screen.getByRole("treeitem", { name: "Leeds branch 3 depots" });
		// The roving tab stop starts on the first selected visible item.
		expect(screen.getByRole("treeitem", { name: "York branch 4 depots" }).getAttribute("tabindex")).toBe("0");
		fireEvent.click(leeds);
		expect(onSelect).toHaveBeenLastCalledWith(nodes[0]);
		expect(leeds.getAttribute("aria-selected")).toBe("true");
		expect(screen.getByRole("treeitem", { name: "York branch 4 depots" }).getAttribute("aria-selected")).toBe("true");
		fireEvent.click(leeds);
		expect(leeds.getAttribute("aria-selected")).toBe("false");
	});

	it("toggles a branch with its disclosure button in navigation mode", () => {
		const onExpandedChange = vi.fn();
		const onRetry = vi.fn();
		render(<EcoTreeView nodes={[...nodes, { id: "hull", label: "Hull", state: "error" }]} label="Hierarchy" onExpandedChange={onExpandedChange} onRetry={onRetry} />);
		expect(screen.getByRole("list", { name: "Hierarchy" }).hasAttribute("role")).toBe(false);
		const tog = screen.getByRole("button", { name: "Expand children for Leeds branch" });
		const branch = document.getElementById(tog.getAttribute("aria-controls")!)!;
		expect(branch.hidden).toBe(true);
		fireEvent.click(tog);
		expect(onExpandedChange).toHaveBeenLastCalledWith(["leeds"]);
		expect(branch.hidden).toBe(false);
		expect(tog.getAttribute("aria-expanded")).toBe("true");
		fireEvent.click(screen.getByRole("button", { name: "Expand children for Hull" }));
		fireEvent.click(screen.getByRole("button", { name: "Retry" }));
		expect(onRetry).toHaveBeenLastCalledWith(expect.objectContaining({ id: "hull" }));
	});
});

describe("EcoTimeline trail status", () => {
	const stage = (dot?: boolean) => ({ title: "Applied", status: { label: "Done", tone: "success" as const, dot } });

	it("shows the badge dot by default, like every other data badge", () => {
		const { container } = render(<EcoTimeline variant="trail" stages={[stage()]} />);
		expect(container.querySelector(".badge .badge__dot")).not.toBeNull();
	});

	it("hides it when dot is false", () => {
		const { container } = render(<EcoTimeline variant="trail" stages={[stage(false)]} />);
		expect(container.querySelector(".badge .badge__dot")).toBeNull();
	});
});

describe("data fixes (1.2.1)", () => {
	it("EcoRowGroup: an item without `saved` still has aria-pressed=false", () => {
		const { container } = render(<EcoRowGroup title="Shortlist" items={[{ id: "1", name: "Kiara Shah" }]} />);
		const save = container.querySelector("[aria-pressed]");
		expect(save).not.toBeNull();
		expect(save!.getAttribute("aria-pressed")).toBe("false");
	});

	it("EcoTreeView (selectable): Enter on Retry or Show more stays with the button", () => {
		const nodes: EcoTreeNode[] = [
			{ id: "a", label: "Alpha", state: "error", hasChildren: true, children: [] },
			{ id: "b", label: "Beta", children: [{ id: "b1", label: "One" }], more: { message: "1 of 3", label: "Show 2 more" } },
		];
		const onSelect = vi.fn();
		const onToggle = vi.fn();
		const { unmount } = render(
			<EcoTreeView nodes={nodes} selectable defaultExpanded={["a", "b"]} onSelect={onSelect} onToggle={onToggle} />,
		);
		for (const name of ["Retry", "Show 2 more"]) {
			const btn = screen.getByRole("button", { name });
			const ev = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
			act(() => {
				btn.dispatchEvent(ev);
			});
			expect(ev.defaultPrevented).toBe(false);
		}
		expect(onSelect).not.toHaveBeenCalled();
		expect(onToggle).not.toHaveBeenCalled();
		unmount();
	});

	it("EcoTreeView: renderMore replaces the show-more button in every branch", () => {
		const nodes: EcoTreeNode[] = [
			{
				id: "a",
				label: "Alpha",
				children: [{ id: "a1", label: "One", children: [{ id: "x", label: "X" }], more: { message: "1 of 2", label: "More" } }],
				more: { message: "1 of 4", label: "More" },
			},
		];
		const { container } = render(
			<EcoTreeView
				nodes={nodes}
				expanded={["a", "a1"]}
				renderMore={(node) => (
					<a className="custom-more" href={`#${node.id}`}>
						Load
					</a>
				)}
			/>,
		);
		expect(Array.from(container.querySelectorAll("a.custom-more")).map((a) => a.getAttribute("href"))).toEqual(["#a1", "#a"]);
	});

	it("EcoTable: the server render writes no indeterminate attribute, the client sets the property", async () => {
		const { renderToString } = await import("react-dom/server");
		const el = <EcoTable columns={columns} rows={rows} selectable selected={["a"]} />;
		expect(renderToString(el)).not.toMatch(/indeterminate/);
		const { container } = render(el);
		expect((container.querySelector("thead input") as HTMLInputElement).indeterminate).toBe(true);
	});

	it("EcoLeaderRow: onClick reaches the plain row and the selectable button", () => {
		const onClick = vi.fn();
		const plain = render(<EcoLeaderRow name="Kiara" onClick={onClick} />);
		fireEvent.click(plain.container.firstElementChild!);
		expect(onClick).toHaveBeenCalledTimes(1);
		const sel = render(<EcoLeaderRow name="Kiara" selectable onClick={onClick} />);
		fireEvent.click(sel.container.firstElementChild!);
		expect(onClick).toHaveBeenCalledTimes(2);
	});

	it("EcoFindings: aria-labelledby names the list without the default label", () => {
		const items = [{ text: "West fell **18%**", tone: "danger" as const }];
		const ul = (el: ReactNode) => render(<>{el}</>).container.querySelector("ul")!;
		const byHeading = ul(<EcoFindings items={items} aria-labelledby="h1" />);
		expect(byHeading.hasAttribute("aria-label")).toBe(false);
		expect(byHeading.getAttribute("aria-labelledby")).toBe("h1");
		expect(ul(<EcoFindings items={items} />).getAttribute("aria-label")).toBe("Findings");
		expect(ul(<EcoFindings items={items} label="What changed" />).getAttribute("aria-label")).toBe("What changed");
	});

	it("EcoListRow: with a node title the buttons are named by the title element", () => {
		const { container, unmount } = render(<EcoListRow title={<b>Quarterly report</b>} starrable moreButton />);
		const name = (el: Element) =>
			el
				.getAttribute("aria-labelledby")!
				.split(" ")
				.map((id) => {
					const t = document.getElementById(id)!;
					return t === el ? t.getAttribute("aria-label") : t.textContent;
				})
				.join(" ");
		expect(name(container.querySelector(".listrow__lead")!)).toBe("Star Quarterly report");
		expect(name(container.querySelector(".listrow__more")!)).toBe("Actions for Quarterly report");
		unmount();
		// With a string title the names stay plain aria-labels.
		const p = render(<EcoListRow title="Quarterly report" starrable />).container.querySelector(".listrow__lead")!;
		expect(p.getAttribute("aria-label")).toBe("Star Quarterly report");
		expect(p.hasAttribute("aria-labelledby")).toBe(false);
	});

	it("EcoTimeline (group): attributes land on the wrapper around the groups", () => {
		const g = render(
			<EcoTimeline groups={[{ title: "Northwind" }, { title: "Contoso" }]} className="x" data-x="1" aria-label="Roles" />,
		).container.firstElementChild!;
		expect(g.classList.contains("x")).toBe(true);
		expect(g.getAttribute("data-x")).toBe("1");
		expect(g.getAttribute("aria-label")).toBe("Roles");
		expect(g.querySelectorAll(".tl")).toHaveLength(2);
		const t = render(<EcoTimeline variant="trail" stages={[]} className="y" />).container.firstElementChild!;
		expect(t.tagName).toBe("OL");
		expect(t.classList.contains("y")).toBe(true);
	});
});
