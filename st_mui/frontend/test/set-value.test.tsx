import "./setup-dom";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";
import type { ComponentType } from "react";
import AutocompleteComponent from "../src/autocomplete/Autocomplete";
import DatePickerComponent from "../src/date_picker/DatePicker";
import DateRangePickerComponent from "../src/date_range_picker/DateRangePicker";
import DateTimePickerComponent from "../src/date_time_picker/DateTimePicker";
import DateTimeRangePickerComponent from "../src/date_time_range_picker/DateTimeRangePicker";
import RatingComponent from "../src/rating/Rating";
import { SetValue } from "../src/shared/setValue";
import SliderComponent from "../src/slider/Slider";
import TimePickerComponent from "../src/time_picker/TimePicker";

afterEach(cleanup);

type Data = Record<string, unknown>;

const RATING: Data = {
  label: "Rating",
  selectedValue: 1,
  maxValue: 5,
  precision: 1,
  size: "medium",
  disabled: false,
  readOnly: false,
  clearable: true,
};

let ids = 0;
function request(data: Data, state: Data, id = `id-${++ids}`) {
  return { id, confirmed: false, show: `show-${++ids}`, state, data };
}
const rate = (value: number | null, id?: string) =>
  request({ selectedValue: value }, { selected_value: value }, id);

function mount(
  base: Data,
  first: Data = {},
  Component: unknown = RatingComponent,
) {
  const Inner = Component as ComponentType<Data>;
  const sent: [string, unknown][] = [];
  const setStateValue = (name: string, value: unknown) => {
    sent.push([name, value]);
  };
  const element = (extra: Data) => (
    <SetValue data={{ ...base, ...extra }} setStateValue={setStateValue}>
      {(data, send) => (
        <Inner data={data} setStateValue={send} setTriggerValue={() => {}} />
      )}
    </SetValue>
  );
  const view = render(element(first));
  return {
    sent,
    container: view.container,
    show: (extra: Data) => view.rerender(element(extra)),
    pick: (value: number) =>
      fireEvent.click(
        view.container.querySelector(`input[type=radio][value="${value}"]`)!,
      ),
    shown: () =>
      view.container.querySelector<HTMLInputElement>("input:checked")?.value ??
      "",
    unmount: view.unmount,
  };
}

const confirmation = (setValue: ReturnType<typeof request>) => [
  ...Object.entries(setValue.state),
  ["set_value_id", setValue.id],
];

test("a value the app set replaces the user's, also when value= is the same", () => {
  const view = mount(RATING);
  view.pick(4);
  const setValue = rate(1);
  view.show({ setValue });
  expect(view.shown()).toBe("1");
  view.pick(5);
  view.show({ setValue });
  expect(view.shown()).toBe("5");
  expect(view.sent).toEqual([
    ["selected_value", 4],
    ...confirmation(setValue),
    ["selected_value", 5],
  ] as never);
});

test("the same value in every run is confirmed until Python has it", () => {
  const view = mount(RATING);
  const first = rate(3);
  view.show({ setValue: first });
  // An unsent form: the user goes on, and the app sets the same value again.
  view.pick(4);
  const again = rate(3, first.id);
  view.show({ setValue: again });
  view.show({ setValue: again });
  expect(view.shown()).toBe("3");
  const sent = [
    ...confirmation(first),
    ["selected_value", 4],
    ...confirmation(first),
  ];
  expect(view.sent).toEqual(sent as never);
  view.show({ setValue: { ...rate(3, first.id), confirmed: true } });
  expect(view.sent).toEqual(sent as never);
});

test("a changed value= counts again", () => {
  const setValue = rate(3);
  const view = mount(RATING, { setValue });
  expect(view.shown()).toBe("3");
  view.show({ setValue, selectedValue: 2 });
  expect(view.shown()).toBe("2");
});

test("a value the component no longer takes gives way to value=", () => {
  const setValue = rate(3);
  const view = mount(RATING, { setValue });
  view.show({ setValue: { ...setValue, data: null } });
  expect(view.shown()).toBe("1");
});

test("a remount after the set value gave way sends only value=", () => {
  const refused = rate(3);
  mount(RATING, { setValue: refused }).unmount();
  // Python does not know that it was shown, and asks for value= instead.
  const setValue = rate(1);
  for (let i = 0; i < 2; i++) {
    const view = mount(RATING, { setValue });
    expect(view.shown()).toBe("1");
    expect(view.sent).toEqual(confirmation(setValue) as never);
    view.unmount();
  }
  const view = mount(RATING, { setValue: { ...setValue, confirmed: true } });
  expect(view.shown()).toBe("1");
  view.pick(4);
  expect(view.sent).toEqual([["selected_value", 4]]);
});

test("a component on screen gives way to value= without an edit", () => {
  const refused = rate(3);
  const view = mount(RATING, { setValue: refused });
  view.pick(4);
  view.sent.length = 0;
  const setValue = rate(1);
  view.show({ setValue });
  expect(view.shown()).toBe("1");
  expect(view.sent).toEqual(confirmation(setValue) as never);
});

test("the value stays when Python forgets that it was set", () => {
  const view = mount(RATING, { setValue: rate(3) });
  view.show({});
  expect(view.shown()).toBe("3");
});

test("a remount confirms only what Python does not have", () => {
  const setValue = rate(3);
  mount(RATING, { setValue }).unmount();
  const second = mount(RATING, { setValue });
  expect(second.sent).toEqual(confirmation(setValue) as never);
  second.unmount();
  const third = mount(RATING, { setValue: { ...setValue, confirmed: true } });
  expect(third.sent).toEqual([]);
});

const PICKER: Data = {
  label: "Pick",
  startLabel: "Start",
  endLabel: "End",
  ampm: true,
  disabled: false,
  readOnly: false,
  clearable: true,
  disablePast: false,
  disableFuture: false,
  minutesStep: 1,
  helperText: null,
  format: null,
  openTo: null,
  views: null,
};
const clear = (root: HTMLElement) => {
  for (const button of root.querySelectorAll(
    'button[aria-label="Clear"], button[title="Clear"]',
  )) {
    fireEvent.click(button);
  }
};

// Puts the start after the end, which stays on screen without being sent.
const startTooLate = (root: HTMLElement) => {
  const year = root.querySelector<HTMLElement>('[aria-label="Year"]')!;
  fireEvent.click(year);
  year.focus();
  fireEvent.keyDown(year, { key: "ArrowUp" });
};

const COMPONENTS: [
  string,
  unknown,
  Data,
  string[],
  (root: HTMLElement) => void,
][] = [
  [
    "slider",
    SliderComponent,
    {
      label: "Slide",
      selectedValue: 10,
      minValue: 0,
      maxValue: 100,
      step: 1,
      marks: false,
      valueLabelDisplay: "auto",
      disabled: false,
    },
    ["selectedValue"],
    (root) =>
      fireEvent.change(root.querySelector("input")!, { target: { value: 40 } }),
  ],
  [
    "autocomplete",
    AutocompleteComponent,
    {
      options: [{ label: "A", value: "a" }],
      label: "Auto",
      selectedValue: "a",
      multiple: false,
      freeSolo: false,
      placeholder: "",
      helperText: null,
      clearable: true,
      disabled: false,
    },
    ["selectedValue"],
    clear,
  ],
  [
    "date_picker",
    DatePickerComponent,
    { ...PICKER, value: "2026-01-05" },
    ["value"],
    clear,
  ],
  [
    "time_picker",
    TimePickerComponent,
    { ...PICKER, value: "09:30:00" },
    ["value"],
    clear,
  ],
  [
    "date_time_picker",
    DateTimePickerComponent,
    { ...PICKER, value: "2026-01-05T09:30:00" },
    ["value"],
    clear,
  ],
  [
    "date_range_picker",
    DateRangePickerComponent,
    { ...PICKER, startValue: "2026-01-05", endValue: "2026-01-09" },
    ["startValue", "endValue"],
    startTooLate,
  ],
  [
    "date_time_range_picker",
    DateTimeRangePickerComponent,
    {
      ...PICKER,
      startValue: "2026-01-05T09:30:00",
      endValue: "2026-01-09T10:00:00",
    },
    ["startValue", "endValue"],
    startTooLate,
  ],
];

describe("every component goes back to value= when that is set", () => {
  for (const [name, Component, base, keys, edit] of COMPONENTS) {
    test(name, () => {
      const view = mount(base, {}, Component);
      const shown = () =>
        [...view.container.querySelectorAll("input")]
          .map((input) => input.value)
          .join("|");
      const before = shown();
      edit(view.container);
      expect(shown()).not.toBe(before);
      view.sent.length = 0;
      const data = Object.fromEntries(keys.map((key) => [key, base[key]]));
      const setValue = request(data, { state: 1 });
      view.show({ setValue });
      expect(shown()).toBe(before);
      // Only the confirmation: taking the value over is not an edit.
      expect(view.sent).toEqual(confirmation(setValue) as never);
    });
  }
});
