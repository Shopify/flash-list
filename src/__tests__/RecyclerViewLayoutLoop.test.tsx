import React from "react";
import { Text } from "react-native";
import "@quilted/react-testing/matchers";
import { render } from "@quilted/react-testing";

import { FlashList } from "..";
import { RecyclerViewManager } from "../recyclerview/RecyclerViewManager";
import {
  measureFirstChildLayout,
  measureItemLayout,
} from "../recyclerview/utils/measureLayout";

jest.mock("../recyclerview/utils/measureLayout", () => ({
  ...jest.requireActual("../recyclerview/utils/measureLayout"),
  measureParentSize: jest.fn(() => ({ width: 399, height: 899 })),
  measureFirstChildLayout: jest.fn(),
  measureItemLayout: jest.fn(),
}));

const DATA = Array.from({ length: 200 }, (_, i) => i);

let itemHeight = 100;
let widthKeepsChanging = false;
let measurements = 0;

const list = (props: object = {}, data = DATA) => (
  <FlashList
    data={data}
    renderItem={({ item }) => <Text>{item}</Text>}
    {...props}
  />
);

describe("RecyclerView layout loops", () => {
  let warn: jest.SpyInstance;
  let modify: jest.SpyInstance | undefined;

  beforeEach(() => {
    jest.useFakeTimers();
    warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    itemHeight = 100;
    widthKeepsChanging = false;
    (measureFirstChildLayout as jest.Mock).mockImplementation(() => ({
      x: 0,
      y: 0,
      // Alternates between two widths, like a layout that never settles.
      width: widthKeepsChanging && measurements++ % 2 ? 379 : 399,
      height: 899,
    }));
    (measureItemLayout as jest.Mock).mockImplementation(() => ({
      x: 0,
      y: 0,
      width: 99,
      height: itemHeight,
    }));
  });

  afterEach(() => {
    warn.mockRestore();
    modify?.mockRestore();
  });

  it.each([
    ["a linear list", {}, 100],
    ["short rows that draw progressively", {}, 1],
    ["a horizontal list", { horizontal: true }, 100],
    ["a grid", { numColumns: 4 }, 100],
    ["a masonry list", { masonry: true, numColumns: 3 }, 100],
    ["sticky headers", { stickyHeaderIndices: [0, 10] }, 100],
    ["an initial scroll index", { initialScrollIndex: 150 }, 20],
  ])("survives a width that keeps changing in %s", (_, props, height) => {
    itemHeight = height;
    widthKeepsChanging = true;

    const result = render(list(props));

    expect(result.findAll(Text).length).toBeGreaterThan(0);
  });

  it.each([
    ["a linear list", {}],
    ["a grid", { numColumns: 4 }],
    ["a masonry list", { masonry: true, numColumns: 3 }],
    ["sticky headers", { stickyHeaderIndices: [0, 10] }],
  ])("takes one width per chain, so no loop starts in %s", (_, props) => {
    widthKeepsChanging = true;

    render(list(props));

    expect(warn).not.toHaveBeenCalled();
  });

  it("stops a layout that reports a change on every pass", () => {
    const original = RecyclerViewManager.prototype.modifyChildrenLayout;
    modify = jest
      .spyOn(RecyclerViewManager.prototype, "modifyChildrenLayout")
      .mockImplementation(function (
        this: RecyclerViewManager<unknown>,
        ...args
      ) {
        original.apply(this, args);
        return true;
      });

    const result = render(list());

    expect(result.findAll(Text).length).toBeGreaterThan(0);
    expect(warn).toHaveBeenCalled();
  });

  it("does not cut short rows that need many passes to draw", () => {
    itemHeight = 32;

    const result = render(
      list({ overrideProps: { initialDrawBatchSize: 1 }, drawDistance: 0 })
    );

    // All 29 rows of the viewport, one or so per pass.
    expect(result).toContainReactComponent(Text, { children: 28 });
    expect(warn).not.toHaveBeenCalled();
  });

  it("measures again once the width settles", () => {
    widthKeepsChanging = true;
    const result = render(list());

    widthKeepsChanging = false;
    result.setProps({ data: DATA.map((i) => i + 1000) });

    expect(result).toContainReactComponent(Text, { children: 1000 });
  });

  it("keeps up with many data changes in the same tick", () => {
    const result = render(list());

    for (let i = 1; i <= 40; i++) {
      result.setProps({ data: DATA.map((item) => item + i * 1000) });
    }

    expect(result).toContainReactComponent(Text, { children: 40000 });
  });

  it("can be unmounted in the middle of a loop", () => {
    widthKeepsChanging = true;
    const result = render(list());

    expect(() => result.unmount()).not.toThrow();
  });
});
