import { createElement } from "react";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, mock } from "bun:test";
import DataGridComponent, {
  type DataGridData,
} from "../src/data_grid/DataGrid";

afterEach(cleanup);

const data: DataGridData = {
  rows: [
    { id: 1, name: "Ada" },
    { id: 2, name: "Grace" },
  ],
  columns: [{ field: "name", headerName: "Name", width: 200 }],
  idField: "id",
  selectedRows: [],
  sortModel: [],
  filterModel: { items: [] },
  pageSize: 5,
  pageSizeOptions: [5],
  height: 300,
  density: "standard",
  checkboxSelection: false,
  disabled: false,
};

type Filter = DataGridData["filterModel"];

async function openFilter(view: { element: (next: DataGridData) => object }) {
  const press = (target: Element) =>
    act(async () => {
      fireEvent.click(target);
    });
  const rendered = render(view.element(data) as never);
  await press(document.querySelector(".MuiDataGrid-menuIconButton")!);
  await press(
    [...document.querySelectorAll("[role=menuitem]")].find(
      (item) => item.textContent === "Filter",
    )!,
  );
  const input = document.querySelector(
    ".MuiDataGrid-filterFormValueInput input",
  ) as HTMLInputElement;
  return {
    input,
    type: (value: string) =>
      act(async () => {
        fireEvent.change(input, { target: { value } });
        await new Promise((resolve) => setTimeout(resolve, 700));
      }),
    rerender: (next: DataGridData) =>
      act(async () => rendered.rerender(view.element(next) as never)),
  };
}

function grid() {
  const setStateValue = mock();
  const setTriggerValue = mock();
  return {
    element: (next: DataGridData) =>
      createElement(DataGridComponent, {
        data: next,
        setStateValue,
        setTriggerValue,
      }),
    sent: () =>
      setStateValue.mock.calls
        .filter(([name]) => name === "filter_model")
        .map(([, model]) => model as Filter),
  };
}

it("does not start a loop when a filter is fed back", async () => {
  const view = grid();
  const { input, type, rerender } = await openFilter(view);
  await type("A");
  await type("Ad");
  await type("Ada");
  const typed = view.sent();
  expect(typed.at(-1)!.items[0].value).toBe("Ada");
  for (const filterModel of typed) {
    await rerender({ ...structuredClone(data), filterModel });
  }
  expect(view.sent()).toEqual(typed);
  expect(input.value).toBe("Ada");

  // The same filter set by the app has no id of a typed one and is applied.
  const items = [{ field: "name", operator: "contains", value: "Ad" }];
  await rerender({ ...data, filterModel: { items } });
  expect(view.sent().at(-1)).toEqual({ items });
});

it("keeps what is typed after a cleared filter that is fed back", async () => {
  const view = grid();
  const { input, type, rerender } = await openFilter(view);
  await type("Ada");
  await type("");
  await type("Gra");
  const typed = view.sent();
  expect(typed.at(-1)!.items[0].value).toBe("Gra");
  for (const filterModel of typed) {
    // Python gets and returns the filter as JSON.
    await rerender({
      ...structuredClone(data),
      filterModel: JSON.parse(JSON.stringify(filterModel)),
    });
  }
  expect(view.sent()).toEqual(typed);
  expect(input.value).toBe("Gra");
});

it("sends a filter typed into the panel without MUI's input tag", async () => {
  const view = grid();
  const { input, type, rerender } = await openFilter(view);
  await type("Ada");
  const { items } = view.sent().at(-1)!;
  expect(Object.keys(items[0]).sort()).toEqual([
    "field",
    "id",
    "operator",
    "value",
  ]);
  expect(items[0]).toMatchObject({
    field: "name",
    operator: "contains",
    value: "Ada",
  });

  // A rerun with new row and column objects must not reset text still typed.
  await act(async () => {
    fireEvent.change(input, { target: { value: "Adam" } });
  });
  await rerender(structuredClone(data));
  expect(input.value).toBe("Adam");
});
