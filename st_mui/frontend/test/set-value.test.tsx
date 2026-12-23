import "./setup-dom";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";
import type { ComponentProps } from "react";
import RatingComponent from "../src/rating/Rating";
import { SetValue } from "../src/shared/setValue";

afterEach(cleanup);

const BASE = {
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
const request = (value: number | null) => ({
  id: `id-${++ids}`,
  state: { selected_value: value },
  data: { selectedValue: value },
});

function mount(first: Record<string, unknown> = {}) {
  const sent: unknown[] = [];
  const setStateValue = (_name: string, value: unknown) => {
    sent.push(value);
  };
  const element = (extra: Record<string, unknown>) => (
    <SetValue data={{ ...BASE, ...extra }} setStateValue={setStateValue}>
      {(data, send) => (
        <RatingComponent
          {...({
            data,
            setStateValue: send,
            setTriggerValue() {},
          } as unknown as ComponentProps<typeof RatingComponent>)}
        />
      )}
    </SetValue>
  );
  const view = render(element(first));
  return {
    sent,
    show: (extra: Record<string, unknown>) => view.rerender(element(extra)),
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

test("a value the app set replaces the user's, also when value= is the same", () => {
  const view = mount();
  view.pick(4);
  const setValue = request(1);
  view.show({ setValue });
  expect(view.shown()).toBe("1");
  expect(view.sent).toEqual([4, 1]);
  view.pick(5);
  view.show({ setValue });
  expect(view.shown()).toBe("5");
  expect(view.sent).toEqual([4, 1, 5]);
});

test("the same value in every run is sent once", () => {
  const view = mount();
  for (let run = 0; run < 4; run++) view.show({ setValue: request(3) });
  expect(view.sent).toEqual([3]);
  view.pick(2);
  view.show({ setValue: request(3) });
  expect(view.sent).toEqual([3, 2, 3]);
  expect(view.shown()).toBe("3");
});

test("a changed value= counts again", () => {
  const setValue = request(3);
  const view = mount({ setValue });
  expect(view.shown()).toBe("3");
  view.show({ setValue, selectedValue: 2 });
  expect(view.shown()).toBe("2");
  expect(view.sent).toEqual([3]);
});

test("a value is confirmed once, also after a remount", () => {
  const setValue = request(3);
  const first = mount({ setValue });
  expect(first.sent).toEqual([3]);
  first.unmount();
  const second = mount({ setValue });
  expect(second.sent).toEqual([]);
});
