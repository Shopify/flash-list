import React from "react";
import { Text, View } from "react-native";
import "@quilted/react-testing/matchers";
import { render } from "@quilted/react-testing";

import { FlashList } from "..";

jest.mock("../recyclerview/utils/measureLayout", () => ({
  ...jest.requireActual("../recyclerview/utils/measureLayout"),
  measureParentSize: jest.fn(() => ({ width: 399, height: 899 })),
  measureFirstChildLayout: jest.fn(() => ({
    x: 0,
    y: 0,
    width: 399,
    height: 899,
  })),
  measureItemLayout: jest.fn((_: unknown, old?: { width: number }) => ({
    x: 0,
    y: 0,
    width: old?.width || 99,
    height: 100,
  })),
}));

const DATA = Array.from({ length: 60 }, (_, i) => i);

const list = (props: object = {}) => (
  <FlashList
    data={DATA}
    renderItem={({ item }) => <Text>{item}</Text>}
    {...props}
  />
);

// Rows are the views that are given an index
const rowStyles = (result: any) =>
  result
    .findAll(View)
    .filter((view: any) => view.prop("index") !== undefined)
    .sort(
      (first: any, second: any) => first.prop("index") - second.prop("index")
    )
    .map((view: any) => ({ index: view.prop("index"), ...view.prop("style") }));

const percent = (value: string) => parseFloat(value);

describe("row widths in vertical lists", () => {
  it.each([
    ["a linear list", {}],
    ["an inverted list", { inverted: true }],
  ])("stretches the rows of %s", (_, props) => {
    const styles = rowStyles(render(list(props)));

    expect(styles.length).toBeGreaterThan(0);
    styles.forEach((style: any) =>
      expect([style.left, style.width, style.right]).toEqual([0, undefined, 0])
    );
  });

  it.each([2, 3, 4, 7])("splits %i columns into percentages", (columns) => {
    const styles = rowStyles(render(list({ numColumns: columns })));

    expect(styles.length).toBeGreaterThan(0);
    styles.forEach((style: any) => {
      expect(percent(style.width)).toBeCloseTo(100 / columns, 4);
      expect(percent(style.left)).toBeCloseTo(
        (style.index % columns) * (100 / columns),
        4
      );
    });
  });

  it.each([true, false])(
    "splits a masonry list into percentages, arranging items: %s",
    (optimizeItemArrangement) => {
      const styles = rowStyles(
        render(list({ masonry: true, numColumns: 3, optimizeItemArrangement }))
      );

      expect(styles.length).toBeGreaterThan(0);
      styles.forEach((style: any) => {
        expect(percent(style.width)).toBeCloseTo(100 / 3, 2);
        expect(percent(style.left) + percent(style.width)).toBeLessThanOrEqual(
          100.001
        );
      });
    }
  );

  it("follows a change in the number of columns", () => {
    const result = render(list({ numColumns: 4 }));

    result.setProps({ numColumns: 2 });

    rowStyles(result).forEach((style: any) => expect(style.width).toBe("50%"));
  });

  it("keeps pixels in horizontal lists", () => {
    const styles = rowStyles(render(list({ horizontal: true })));

    expect(styles.length).toBeGreaterThan(0);
    styles.forEach((style: any) => {
      expect(typeof style.left).toBe("number");
      expect(style.right).toBeUndefined();
    });
  });

  it("keeps pixels for a custom CellRendererComponent", () => {
    const Cell = React.forwardRef((props: any, ref: any) => (
      <View ref={ref} {...props} />
    ));
    Cell.displayName = "Cell";

    const styles = render(list({ numColumns: 2, CellRendererComponent: Cell }))
      .findAll(Cell)
      .map((cell: any) => cell.prop("style"));

    expect(styles.length).toBeGreaterThan(0);
    styles.forEach((style: any) => {
      expect(typeof style.width).toBe("number");
      expect(typeof style.left).toBe("number");
    });
  });
});
