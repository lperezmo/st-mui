import { createElement, StrictMode } from "react";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, mock } from "bun:test";
import RatingComponent, { type RatingData } from "../src/rating/Rating";

const baseData: RatingData = {
  label: "Score",
  selectedValue: 3,
  maxValue: 5,
  precision: 1,
  size: "medium",
  disabled: false,
  readOnly: false,
  clearable: true,
};

function renderRating(overrides: Partial<RatingData> = {}) {
  const setStateValue = mock();
  const element = (data: RatingData) =>
    createElement(
      StrictMode,
      null,
      createElement(RatingComponent, { data, setStateValue }),
    );
  const view = render(element({ ...baseData, ...overrides }));
  const stars = view.container.querySelector(".MuiRating-root") as HTMLElement;
  // MUI works out the hovered star from the pointer's position inside the
  // rating, and happy-dom has no layout: give it a 100px wide row of 5 stars.
  stars.getBoundingClientRect = () =>
    ({
      left: 0,
      right: 100,
      width: 100,
      top: 0,
      bottom: 20,
      height: 20,
    }) as DOMRect;
  return {
    setStateValue,
    stars,
    star: (value: number) =>
      view.container.querySelector(`input[value="${value}"]`) as HTMLElement,
    valueText: () =>
      view.container.querySelector('p[aria-hidden="true"]')?.textContent ??
      null,
    update: (next: Partial<RatingData>) =>
      view.rerender(element({ ...baseData, ...overrides, ...next })),
  };
}

function hover(stars: HTMLElement, clientX: number) {
  act(() => {
    fireEvent.mouseMove(stars, { clientX });
  });
}

function click(target: HTMLElement) {
  act(() => {
    // MUI treats a click at 0,0 as keyboard activation and will not clear on
    // it, so click where a pointer would be.
    fireEvent.click(target, { clientX: 95, clientY: 10 });
  });
}

afterEach(cleanup);

describe("rating value text", () => {
  it("is not rendered unless show_value is on", () => {
    expect(renderRating().valueText()).toBe(null);
    cleanup();
    // An older Python wrapper sends no showValue key at all.
    const { showValue: _omitted, ...withoutKey } = {
      ...baseData,
      showValue: true,
    };
    const view = render(
      createElement(RatingComponent, {
        data: withoutKey,
        setStateValue: mock(),
      }),
    );
    expect(view.container.querySelector('p[aria-hidden="true"]')).toBe(null);
  });

  it("shows the selected value, or a dash when there is none", () => {
    expect(renderRating({ showValue: true }).valueText()).toBe("3 / 5");
    cleanup();
    expect(
      renderRating({ showValue: true, selectedValue: null }).valueText(),
    ).toBe("\u2013 / 5");
  });

  it("previews the hovered star and returns to the selection on leave", () => {
    const rating = renderRating({ showValue: true });

    hover(rating.stars, 75);
    expect(rating.valueText()).toBe("4 / 5");
    hover(rating.stars, 95);
    expect(rating.valueText()).toBe("5 / 5");

    act(() => {
      fireEvent.mouseLeave(rating.stars);
    });
    expect(rating.valueText()).toBe("3 / 5");
    expect(rating.setStateValue).not.toHaveBeenCalled();
  });

  it("follows a click, and drops the hover when a click clears", () => {
    const rating = renderRating({ showValue: true });

    hover(rating.stars, 95);
    click(rating.star(5));
    expect(rating.valueText()).toBe("5 / 5");
    expect(rating.setStateValue).toHaveBeenLastCalledWith("selected_value", 5);

    // Clicking the selected star clears it. The pointer has not moved, so
    // without the reset the text would still read "5 / 5".
    click(rating.star(5));
    expect(rating.valueText()).toBe("\u2013 / 5");
    expect(rating.setStateValue).toHaveBeenLastCalledWith(
      "selected_value",
      null,
    );
  });

  it("follows a value pushed from Python", () => {
    const rating = renderRating({ showValue: true });

    rating.update({ selectedValue: 1 });
    expect(rating.valueText()).toBe("1 / 5");
  });

  // In a browser MUI blocks the pointer with CSS; happy-dom applies no CSS,
  // so this checks the component does not rely on that alone.
  it("does not preview while disabled or read-only", () => {
    for (const flags of [{ disabled: true }, { readOnly: true }]) {
      const rating = renderRating({ showValue: true, ...flags });
      hover(rating.stars, 95);
      expect(rating.valueText()).toBe("3 / 5");
      cleanup();
    }
  });
});
