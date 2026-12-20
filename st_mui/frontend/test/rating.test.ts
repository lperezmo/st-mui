import { describe, expect, it } from "bun:test";
import {
  nextRatingValue,
  ratingLabelText,
  ratingValueText,
} from "../src/rating/Rating";

describe("rating state helpers", () => {
  it("accepts a new value", () => {
    expect(
      nextRatingValue(2, 4, {
        clearable: true,
        disabled: false,
        readOnly: false,
      }),
    ).toBe(4);
  });

  it("allows clearing only when configured", () => {
    expect(
      nextRatingValue(2, null, {
        clearable: true,
        disabled: false,
        readOnly: false,
      }),
    ).toBe(null);
    expect(
      nextRatingValue(2, null, {
        clearable: false,
        disabled: false,
        readOnly: false,
      }),
    ).toBe(2);
  });

  it("ignores changes while disabled or read-only", () => {
    expect(
      nextRatingValue(2, 4, {
        clearable: true,
        disabled: true,
        readOnly: false,
      }),
    ).toBe(2);
    expect(
      nextRatingValue(2, null, {
        clearable: true,
        disabled: false,
        readOnly: true,
      }),
    ).toBe(2);
  });

  it("provides accessible labels for values and an empty rating", () => {
    expect(ratingLabelText(null, 5)).toBe("No rating");
    expect(ratingLabelText(1, 5)).toBe("1 of 5 stars");
    expect(ratingLabelText(2.5, 5)).toBe("2.5 of 5 stars");
    expect(ratingLabelText(1, 1)).toBe("1 of 1 star");
    expect(ratingLabelText(10 / 3, 5)).toBe("3.33 of 5 stars");
  });

  it("formats the value shown beside the stars", () => {
    expect(ratingValueText(4, 5)).toBe("4 / 5");
    expect(ratingValueText(3.5, 5)).toBe("3.5 / 5");
    expect(ratingValueText(0, 10)).toBe("0 / 10");
    expect(ratingValueText(null, 5)).toBe("\u2013 / 5");
    // A precision of 1/3 must not print the full float.
    expect(ratingValueText(10 / 3, 5)).toBe("3.33 / 5");
    expect(ratingValueText(0.1 + 0.2, 5)).toBe("0.3 / 5");
  });
});
