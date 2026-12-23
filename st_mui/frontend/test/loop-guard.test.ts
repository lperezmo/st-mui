import { createElement } from "react";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import DataGridComponent, {
  type DataGridData,
} from "../src/data_grid/DataGrid";
import DatePickerComponent, {
  type DatePickerData,
} from "../src/date_picker/DatePicker";
import {
  createLoopGuard,
  FALLBACK_MS,
  SETTLED_MS,
} from "../src/shared/loopGuard";

const grid: DataGridData = {
  rows: [
    { id: 1, name: "Ada" },
    { id: 2, name: "Bob" },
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
const date: DatePickerData = {
  label: "Date",
  value: null,
  minDate: null,
  maxDate: null,
  format: "YYYY-MM-DD",
  disabled: false,
  helperText: null,
  clearable: true,
  readOnly: false,
  disablePast: false,
  disableFuture: false,
  openTo: null,
  views: null,
  displayWeekNumber: false,
};
const name = (value: string) => ({
  items: [{ field: "name", operator: "contains", value }],
});

const cases = [
  {
    title: "grid filter",
    Component: DataGridComponent,
    data: grid,
    prop: "filterModel",
    state: "filter_model",
    values: [name("Ada"), name("Bob"), name("a")],
  },
  {
    title: "grid sort",
    Component: DataGridComponent,
    data: grid,
    prop: "sortModel",
    state: "sort_model",
    values: [
      [{ field: "name", sort: "desc" }],
      [{ field: "name", sort: "asc" }],
      [],
    ],
  },
  {
    title: "date picker",
    Component: DatePickerComponent,
    data: date,
    prop: "value",
    state: "selected_date",
    values: ["2026-03-05", "2026-04-06", "2026-05-07"],
  },
] as const;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const streamlit = document.createElement("div");
const setRunning = (state: string) =>
  streamlit.setAttribute("data-test-script-state", state);

let warn: ReturnType<typeof spyOn>;
beforeEach(() => {
  setRunning("notRunning");
  document.body.append(streamlit);
  warn = spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  streamlit.remove();
  warn.mockRestore();
});

/** An app that keeps the component's return value and passes it next run. */
function app({ Component, data, prop, state }: (typeof cases)[number]) {
  const initial = (data as Record<string, unknown>)[prop];
  let python = initial;
  let stored = initial;
  let pending = false;
  const setStateValue = (key: string, value: unknown) => {
    if (key !== state) return;
    python = JSON.parse(JSON.stringify(value));
    pending = true;
  };
  const element = (value: unknown) =>
    createElement(
      Component as never,
      {
        data: { ...structuredClone(data), [prop]: value },
        setStateValue,
        setTriggerValue: () => {},
      } as never,
    );
  const view = render(element(initial));
  const run = async (fed: boolean) => {
    pending = false;
    const passed = stored;
    if (fed) stored = python;
    setRunning("running");
    await wait(1);
    setRunning("notRunning");
    await act(async () => view.rerender(element(passed)));
  };
  return {
    python: () => python,
    /** Rerun as Streamlit does until nothing is sent; returns the runs. */
    async settle({ set, fed = true }: { set?: unknown; fed?: boolean } = {}) {
      if (set !== undefined) stored = set;
      let runs = 0;
      do {
        await run(fed);
        runs += 1;
      } while (pending && runs < 100);
      return runs;
    },
  };
}

for (const item of cases) {
  describe(item.title, () => {
    const [a, b, c] = item.values;

    it("stops the loop on the value the app set", async () => {
      const page = app(item);
      expect(await page.settle({ set: a })).toBeLessThan(12);
      expect(page.python()).toEqual(a);
      expect(warn).toHaveBeenCalledTimes(1);

      // Later runs stay quiet, and the next change by the app is applied.
      expect(await page.settle()).toBeLessThan(3);
      expect(page.python()).toEqual(a);
      await wait(SETTLED_MS);
      expect(await page.settle({ set: b })).toBeLessThan(12);
      expect(page.python()).toEqual(b);
    });

    it("applies every change of an app that feeds nothing back", async () => {
      const page = app(item);
      for (const value of [a, b, c, a, b]) {
        await page.settle({ set: value, fed: false });
        expect(page.python()).toEqual(value);
      }
      expect(warn).not.toHaveBeenCalled();
    });

    it("lets something else switch between two values", async () => {
      const page = app(item);
      for (let change = 0; change < 7; change += 1) {
        await wait(SETTLED_MS);
        const value = change % 2 ? a : b;
        await page.settle({ set: value, fed: false });
        expect(page.python()).toEqual(value);
      }
      expect(warn).not.toHaveBeenCalled();
    }, 15_000);
  });
}

it("keeps the sort the user picked when an older one is fed back", async () => {
  const page = app(cases[1]);
  const header = document.querySelector(".MuiDataGrid-columnHeader")!;
  const click = () =>
    act(async () => {
      fireEvent.click(header);
    });
  await click();
  const first = page.python();
  await click();
  const second = page.python();
  expect(second).not.toEqual(first);
  // The run for the first click is only now shown.
  expect(await page.settle({ set: first })).toBeLessThan(12);
  expect(page.python()).toEqual(second);
});

describe("createLoopGuard", () => {
  function guard(known = true) {
    const clock = { time: 0, stops: 0 };
    const made = createLoopGuard<string>(
      Object.is,
      () => (clock.stops += 1),
      () => clock.time,
    );
    let held = "start";
    /** A run that passes nothing new, as after a change that is not fed back. */
    const quietRun = () => {
      clock.time += 50;
      made.running(true);
      clock.time += 5;
      made.running(false);
    };
    if (known) made.running(false);
    clock.time = 10_000;
    /** Streamlit runs the app, which passes `value` at the end. */
    const run = (value: string, { idle = 50, takes = 50 } = {}) => {
      clock.time += idle;
      if (known) made.running(true);
      clock.time += takes;
      if (known) made.running(false);
      const allowed = made.allow(held, value);
      if (allowed) held = value;
      return allowed;
    };
    return {
      run,
      quietRun,
      clicked: made.clicked,
      clock,
      held: () => held,
      pick(value: string) {
        made.picked(held, value);
        held = value;
      },
      /** Passes the values in turn until one is refused. */
      loop(values: string, times = {}) {
        let steps = 0;
        while (steps < 100 && run(values[steps % values.length], times)) {
          steps += 1;
        }
        return steps;
      },
    };
  }

  it("stops a loop however long the app runs", () => {
    for (const takes of [5, 1000, 10_000]) {
      const { loop, held } = guard();
      expect(loop("ab", { takes })).toBeLessThan(12);
      expect(held()).toBe("b");
    }
  });

  it("ignores repeats when the app settles in between", () => {
    for (const takes of [5, 1000]) {
      const { run, quietRun, clock } = guard();
      for (let step = 0; step < 50; step += 1) {
        expect(run("ab"[step % 2], { idle: SETTLED_MS, takes })).toBe(true);
        quietRun();
      }
      expect(clock.stops).toBe(0);
    }
  });

  it("stops a loop over a slow connection", () => {
    const { loop, held } = guard();
    expect(loop("ab", { idle: 2000 })).toBeLessThan(12);
    expect(held()).toBe("b");
  });

  it("takes every change that follows a click, in a busy app too", () => {
    const { run, clicked, clock } = guard();
    for (let step = 0; step < 50; step += 1) {
      clicked();
      expect(run("ab"[step % 2])).toBe(true);
    }
    expect(clock.stops).toBe(0);
  });

  it("keeps the same value when a click falls in the loop", () => {
    const { pick, run, loop, clicked, held } = guard();
    pick("a");
    pick("b");
    run("a");
    clicked();
    expect(loop("ba")).toBeLessThan(12);
    expect(held()).toBe("b");
  });

  it("keeps the app's latest value after a click ends a stop", () => {
    const { loop, clicked, held } = guard();
    loop("ab");
    clicked();
    expect(loop("ab")).toBeLessThan(12);
    expect(held()).toBe("a");
  });

  it("goes by the time between changes without a run state", () => {
    expect(guard(false).loop("ab")).toBeLessThan(12);
    expect(guard(false).loop("ab", { idle: FALLBACK_MS })).toBe(100);
  });

  it("ignores changes that do not repeat", () => {
    const { run, clock } = guard();
    for (let step = 0; step < 200; step += 1) {
      expect(run(String(step))).toBe(true);
    }
    expect(clock.stops).toBe(0);
  });

  it("stops loops of several values", () => {
    expect(guard().loop("abc")).toBeLessThan(20);
    const { run, loop } = guard();
    run("a");
    expect(loop("bc")).toBeLessThan(20);
  });

  it("keeps what the user picked over older values", () => {
    const { pick, loop, held } = guard();
    pick("a");
    pick("b");
    expect(loop("ab")).toBeLessThan(12);
    expect(held()).toBe("b");
  });

  it("does not count an earlier pick once the app has settled", () => {
    const { pick, run, clock, held } = guard();
    pick("a");
    clock.time += 5000;
    run("b");
    let step = 0;
    while (run("ab"[step % 2]) && step < 100) step += 1;
    expect(held()).toBe("b");
  });

  it("takes a new value at once and an old one after settling", () => {
    const { run, loop, held } = guard();
    loop("ab");
    expect(held()).toBe("b");
    expect(run("a")).toBe(false);
    expect(run("c")).toBe(true);
    loop("bc");
    expect(held()).toBe("c");
    expect(run("b")).toBe(false);
    expect(run("b", { idle: SETTLED_MS })).toBe(true);
  });
});
