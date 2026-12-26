import React, { createRef } from "react";
import { Animated, Text, View } from "react-native";
import "@quilted/react-testing/matchers";
import { render } from "@quilted/react-testing";

import { FlashListRef } from "../FlashListRef";
import { FlashList } from "..";
import { PlatformConfig } from "../native/config/PlatformHelper";

// Mock measureLayout to return fixed dimensions
jest.mock("../recyclerview/utils/measureLayout", () => {
  const originalModule = jest.requireActual(
    "../recyclerview/utils/measureLayout"
  );
  return {
    ...originalModule,
    measureParentSize: jest.fn().mockImplementation(() => ({
      width: 399,
      height: 899,
    })),
    measureFirstChildLayout: jest.fn().mockImplementation(() => ({
      x: 0,
      y: 0,
      width: 399,
      height: 899,
    })),
    measureItemLayout: jest.fn().mockImplementation(() => ({
      x: 0,
      y: 0,
      width: 100,
      height: 100,
    })),
  };
});

const renderRecyclerView = (args: {
  numColumns?: number;
  masonry?: boolean;
  horizontal?: boolean;
  ref?: React.Ref<FlashListRef<number>>;
  data?: number[];
}) => {
  const {
    numColumns = 1,
    masonry = false,
    horizontal = false,
    ref,
    data,
  } = args;
  return render(
    <FlashList
      ref={ref}
      data={
        data ?? [
          0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
        ]
      }
      masonry={masonry}
      overrideProps={{ initialDrawBatchSize: 1 }}
      drawDistance={0}
      numColumns={numColumns}
      horizontal={horizontal}
      renderItem={({ item }) => <Text>{item}</Text>}
    />
  );
};

describe("RecyclerView", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });
  describe("Linear Layout", () => {
    it("renders items ", () => {
      const result = renderRecyclerView({});

      expect(result).toContainReactComponent(Text, { children: 0 });
      expect(result).not.toContainReactComponent(Text, { children: 11 });
    });
  });

  describe("Sticky header config", () => {
    it("applies configured sticky header zIndex", () => {
      const result = render(
        <FlashList
          data={[0, 1, 2]}
          renderItem={({ item }) => <Text>{item}</Text>}
          stickyHeaderIndices={[0]}
          stickyHeaderConfig={{ zIndex: 0 }}
          overrideProps={{ initialDrawBatchSize: 1 }}
          drawDistance={0}
        />
      );

      const animatedView = result.find(Animated.View);
      expect(animatedView).toHaveReactProps({
        style: expect.objectContaining({
          zIndex: 0,
        }),
      });
    });
  });

  describe("Masonry Layout", () => {
    it("renders items with masonry", () => {
      const result = renderRecyclerView({ masonry: true });

      expect(result).toContainReactComponent(Text, { children: 0 });
    });
    it("should not render item 18, 19 with numColumns 2", () => {
      const result = renderRecyclerView({ numColumns: 2, masonry: true });

      expect(result).toContainReactComponent(Text, {
        children: 17,
      });
      expect(result).not.toContainReactComponent(Text, {
        children: 18,
      });

      expect(result).not.toContainReactComponent(Text, {
        children: 19,
      });
    });
  });

  describe("Grid Layout", () => {
    it("renders items with numColumns 2", () => {
      const result = renderRecyclerView({ numColumns: 2 });

      expect(result).toContainReactComponent(Text, { children: 0 });
    });
    it("should not render item 18, 19 with numColumns 2", () => {
      const result = renderRecyclerView({ numColumns: 2 });

      expect(result).toContainReactComponent(Text, {
        children: 17,
      });
      expect(result).not.toContainReactComponent(Text, {
        children: 18,
      });

      expect(result).not.toContainReactComponent(Text, {
        children: 19,
      });
    });
  });

  describe("Horizontal Layout", () => {
    it("renders items with horizontal", () => {
      const result = renderRecyclerView({ horizontal: true });

      expect(result).toContainReactComponent(Text, { children: 0 });
      expect(result).not.toContainReactComponent(Text, { children: 4 });
    });
  });

  describe("RecyclerView ref", () => {
    it("check if ref has updated props after re-renders", () => {
      const ref = createRef<FlashListRef<number>>();
      const result = renderRecyclerView({ ref, data: [0, 1, 2] });
      result.setProps({ data: [0, 1, 2, 3] });
      expect(ref.current?.props.data).toEqual([0, 1, 2, 3]);
    });
  });

  describe("Item separators in grid mode", () => {
    const Separator = () => <View style={{ height: 10 }} />;

    it("should not render separators for items in the last row with numColumns > 1", () => {
      const result = render(
        <FlashList
          data={[0, 1, 2, 3]}
          numColumns={2}
          overrideProps={{ initialDrawBatchSize: 1 }}
          drawDistance={0}
          renderItem={({ item }) => <Text>{item}</Text>}
          ItemSeparatorComponent={Separator}
        />
      );
      // Row 1: items 0, 1 → separators (not last row)
      // Row 2: items 2, 3 → no separators (last row)
      const separators = result.findAll(Separator);
      expect(separators.length).toBe(2);
    });

    it("should render separators normally with numColumns=1", () => {
      const result = render(
        <FlashList
          data={[0, 1, 2, 3]}
          overrideProps={{ initialDrawBatchSize: 1 }}
          drawDistance={0}
          renderItem={({ item }) => <Text>{item}</Text>}
          ItemSeparatorComponent={Separator}
        />
      );
      // Items 0, 1, 2 → separators; item 3 → no separator (last item)
      const separators = result.findAll(Separator);
      expect(separators.length).toBe(3);
    });

    it("should handle incomplete last row with numColumns > 1", () => {
      const result = render(
        <FlashList
          data={[0, 1, 2, 3, 4]}
          numColumns={3}
          overrideProps={{ initialDrawBatchSize: 1 }}
          drawDistance={0}
          renderItem={({ item }) => <Text>{item}</Text>}
          ItemSeparatorComponent={Separator}
        />
      );
      // Row 1: items 0, 1, 2 → separators (not last row)
      // Row 2: items 3, 4 → no separators (last row, incomplete)
      const separators = result.findAll(Separator);
      expect(separators.length).toBe(3);
    });

    it("should not render separators when all items fit in a single row", () => {
      const result = render(
        <FlashList
          data={[0, 1]}
          numColumns={2}
          overrideProps={{ initialDrawBatchSize: 1 }}
          drawDistance={0}
          renderItem={({ item }) => <Text>{item}</Text>}
          ItemSeparatorComponent={Separator}
        />
      );
      // Single row: items 0, 1 → no separators (only row = last row)
      const separators = result.findAll(Separator);
      expect(separators.length).toBe(0);
    });
  });

  describe("Viewability with initialScrollIndex", () => {
    const scrollTo = (root: ReturnType<typeof render>, y: number) => {
      const scrollable = root.findWhere((node: any) => node.props.onScroll);
      if (!scrollable) throw new Error("Could not find scrollable component");

      const onScroll: any = scrollable.prop("onScroll" as never);
      root.act(() => {
        onScroll({
          nativeEvent: {
            contentOffset: { x: 0, y },
            contentSize: { width: 399, height: 2000 },
            layoutMeasurement: { width: 399, height: 899 },
          },
        });
      });
    };

    it("should not fire onViewableItemsChanged on mount when waitForInteraction is true and initialScrollIndex is set", () => {
      const onViewableItemsChanged = jest.fn();
      const result = render(
        <FlashList
          data={[
            0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18,
            19,
          ]}
          initialScrollIndex={5}
          viewabilityConfig={{ waitForInteraction: true }}
          onViewableItemsChanged={onViewableItemsChanged}
          overrideProps={{ initialDrawBatchSize: 1 }}
          drawDistance={0}
          renderItem={({ item }) => <Text>{item}</Text>}
        />
      );

      // Simulate scroll event from initialScrollIndex programmatic scroll
      scrollTo(result, 500);
      jest.runAllTimers();

      // Should NOT have fired despite items being visible
      expect(onViewableItemsChanged).not.toHaveBeenCalled();
    });

    it("should fire onViewableItemsChanged after real user interaction even with initialScrollIndex", () => {
      const onViewableItemsChanged = jest.fn();
      const ref = createRef<FlashListRef<number>>();
      const result = render(
        <FlashList
          ref={ref}
          data={[
            0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18,
            19,
          ]}
          initialScrollIndex={5}
          viewabilityConfig={{ waitForInteraction: true }}
          onViewableItemsChanged={onViewableItemsChanged}
          overrideProps={{ initialDrawBatchSize: 1 }}
          drawDistance={0}
          renderItem={({ item }) => <Text>{item}</Text>}
        />
      );

      // Initial scroll - no callback
      scrollTo(result, 500);
      jest.runAllTimers();
      expect(onViewableItemsChanged).not.toHaveBeenCalled();

      // Clear the initial scroll flag (simulating the 100ms timeout completing)
      jest.advanceTimersByTime(200);

      // Real user interaction via ref
      ref.current?.recordInteraction();

      // User scroll simulation
      scrollTo(result, 600);
      jest.runAllTimers();

      // NOW callback should fire
      expect(onViewableItemsChanged).toHaveBeenCalled();
    });
  });

  describe("Sticky headers with content above FlashList", () => {
    // Each item is 100px tall (from measureItemLayout mock).
    // With stickyHeaderIndices=[0, 5, 10, 15], header 5 sits at y=500.
    //
    // On Fabric, measureParentSize returns the view's position in its parent
    // instead of (0,0). The old code subtracted this from firstItemOffset,
    // making sticky headers activate prematurely.
    //
    // These tests simulate Fabric by mocking measureParentSize to return
    // non-zero y, then scroll just before header 5 and assert it hasn't
    // activated yet.
    const { measureParentSize } = jest.requireMock(
      "../recyclerview/utils/measureLayout"
    ) as { measureParentSize: jest.Mock };

    afterEach(() => {
      measureParentSize.mockImplementation(() => ({
        width: 399,
        height: 899,
      }));
    });

    const renderFlashListWithStickyHeaders = (parentViewY: number) => {
      measureParentSize.mockImplementation(() => ({
        x: 0,
        y: parentViewY,
        width: 399,
        height: 899,
      }));

      const onChangeStickyIndex = jest.fn();
      const result = render(
        <FlashList
          data={[
            0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18,
            19,
          ]}
          renderItem={({ item }) => <Text>{item}</Text>}
          stickyHeaderIndices={[0, 5, 10, 15]}
          onChangeStickyIndex={onChangeStickyIndex}
          overrideProps={{ initialDrawBatchSize: 1 }}
          drawDistance={0}
        />
      );

      return { result, onChangeStickyIndex };
    };

    const scrollTo = (root: ReturnType<typeof render>, y: number) => {
      const scrollable = root.findWhere((node: any) => node.props.onScroll);
      if (!scrollable) throw new Error("Could not find scrollable component");

      const onScroll: any = scrollable.prop("onScroll" as never);
      root.act(() => {
        onScroll({
          nativeEvent: {
            contentOffset: { x: 0, y },
            contentSize: { width: 399, height: 2000 },
            layoutMeasurement: { width: 399, height: 899 },
          },
        });
      });
    };

    it("no content above - header 5 should not activate before y=500", () => {
      const { result, onChangeStickyIndex } =
        renderFlashListWithStickyHeaders(0);
      scrollTo(result, 450);
      expect(onChangeStickyIndex).toHaveBeenLastCalledWith(0, -1);
    });

    it("50px content above - header 5 should not activate before y=500", () => {
      const { result, onChangeStickyIndex } =
        renderFlashListWithStickyHeaders(50);
      scrollTo(result, 450);
      expect(onChangeStickyIndex).toHaveBeenLastCalledWith(0, -1);
    });

    it("100px content above - header 5 should not activate before y=500", () => {
      const { result, onChangeStickyIndex } =
        renderFlashListWithStickyHeaders(100);
      scrollTo(result, 400);
      expect(onChangeStickyIndex).toHaveBeenLastCalledWith(0, -1);
    });
  });

  describe("autoscrolling to bottom is suppressed while offset projection is disabled", () => {
    const scrollTo = (root: ReturnType<typeof render>, y: number) => {
      const scrollable = root.findWhere((node: any) => node.props.onScroll);
      if (!scrollable) throw new Error("Could not find scrollable component");

      const onScroll: any = scrollable.prop("onScroll" as never);
      root.act(() => {
        onScroll({
          nativeEvent: {
            contentOffset: { x: 0, y },
            contentSize: { width: 399, height: 2000 },
            layoutMeasurement: { width: 399, height: 899 },
          },
        });
      });
    };

    const renderChatList = (data: number[]) => {
      const ref = createRef<FlashListRef<number>>();
      const result = render(
        <FlashList
          ref={ref}
          data={data}
          renderItem={({ item }) => <Text>{item}</Text>}
          maintainVisibleContentPosition={{
            autoscrollToBottomThreshold: 1,
            animateAutoScrollToBottom: false,
            startRenderingFromBottom: true,
          }}
        />
      );
      return { result, ref };
    };

    const { measureItemLayout } = jest.requireMock(
      "../recyclerview/utils/measureLayout"
    ) as { measureItemLayout: jest.Mock };

    it("does not fire scrollToEnd from the autoscroll path while scrollToIndex is in flight", () => {
      const data = Array.from({ length: 20 }, (_, i) => i);
      const { result, ref } = renderChatList(data);

      const scrollToEndSpy = jest.fn();
      const nativeScrollRef = ref.current?.getNativeScrollRef() as any;
      expect(nativeScrollRef).toBeTruthy();
      nativeScrollRef.scrollToEnd = scrollToEndSpy;

      // 1. Load the target message into memory: scroll up so index 5
      //    renders and is laid out at least once. After this, FlashList
      //    has measurements for the target.
      scrollTo(result, 200);
      jest.runAllTimers();

      // 2. Return to the bottom to arm MVCP autoscroll. The momentum-end
      //    path in onScrollHandler refreshes firstVisibleItemKey /
      //    firstVisibleItemLayout to a snapshot of the current anchor.
      scrollTo(result, 1101);
      jest.runAllTimers();

      // 3. Sit still past useBoundDetection's 100ms checkBounds guard.
      jest.advanceTimersByTime(150);
      scrollToEndSpy.mockClear();

      // 4. Simulate the background remeasurement that drifts the cached
      //    anchor layout in an app. We change the mock so the next
      //    measurement pass produces different item heights than the ones
      //    cached in firstVisibleItemLayout.current. In production this
      //    drift is a bunch  of estimates resolving into measurements
      //    while the user sits still; in jest, we make it coarse so the
      //    cascade is observable.
      measureItemLayout.mockImplementation(() => ({
        x: 0,
        y: 0,
        width: 100,
        height: 50,
      }));

      // 5. Programmatic scrollToIndex on the already rendered target.
      //    Internally: setOffsetProjectionEnabled(false), then drives the
      //    scroll via setRenderId++. The upcoming rerender runs the
      //    layout measurement useLayoutEffect, which absorbs the new
      //    (drifted) heights via modifyChildrenLayout. contentHeight
      //    therefore shifts between renders, which is exactly the
      //    misalignment that fires useBoundDetection's second useEffect
      //    in an actual app.
      result.act(() => {
        ref.current?.scrollToIndex({
          index: 5,
          animated: false,
          viewPosition: 0.5,
        });
      });
      jest.advanceTimersByTime(50);

      expect(scrollToEndSpy).not.toHaveBeenCalled();
    });

    it("fires scrollToEnd from the autoscroll path when isOffsetProjectionEnabled is true", () => {
      const data = Array.from({ length: 20 }, (_, i) => i);
      const { result, ref } = renderChatList(data);

      const scrollToEndSpy = jest.fn();
      const nativeScrollRef = ref.current?.getNativeScrollRef() as any;
      expect(nativeScrollRef).toBeTruthy();
      nativeScrollRef.scrollToEnd = scrollToEndSpy;

      scrollTo(result, 1101);
      jest.runAllTimers();
      scrollToEndSpy.mockClear();

      result.setProps({ data: [...data, 100] });
      jest.runAllTimers();

      expect(scrollToEndSpy).toHaveBeenCalled();
    });
  });

  describe.each([
    ["with offset correction (iOS/Android)", true],
    ["without offset correction (web)", false],
  ])(
    "maintainVisibleContentPosition when the ListHeaderComponent height changes %s",
    (_name, supportsOffsetCorrection) => {
      // measureFirstChildLayout reports where the first item starts, which
      // is the header height in these tests.
      const { measureFirstChildLayout, measureItemLayout } = jest.requireMock(
        "../recyclerview/utils/measureLayout"
      ) as { measureFirstChildLayout: jest.Mock; measureItemLayout: jest.Mock };
      const originalSupportsOffsetCorrection =
        PlatformConfig.supportsOffsetCorrection;

      const setHeaderHeight = (height: number) => {
        measureFirstChildLayout.mockImplementation(() => ({
          x: 0,
          y: height,
          width: 399,
          height: 899,
        }));
      };

      beforeEach(() => {
        PlatformConfig.supportsOffsetCorrection = supportsOffsetCorrection;
        measureItemLayout.mockImplementation(() => ({
          x: 0,
          y: 0,
          width: 100,
          height: 100,
        }));
      });

      afterEach(() => {
        PlatformConfig.supportsOffsetCorrection =
          originalSupportsOffsetCorrection;
        setHeaderHeight(0);
      });

      const scrollTo = (root: ReturnType<typeof render>, y: number) => {
        const scrollable = root.findWhere((node: any) => node.props.onScroll);
        if (!scrollable) throw new Error("Could not find scrollable component");

        const onScroll: any = scrollable.prop("onScroll" as never);
        root.act(() => {
          onScroll({
            nativeEvent: {
              contentOffset: { x: 0, y },
              contentSize: { width: 399, height: 2620 },
              layoutMeasurement: { width: 399, height: 899 },
            },
          });
        });
      };

      // The scroll anchor is an absolutely positioned view whose `top` moves
      // by the amount the native list has to scroll.
      const getAnchorTop = (root: ReturnType<typeof render>) => {
        const anchor = root.findWhere(
          (node: any) =>
            node.props.style?.position === "absolute" &&
            node.props.style?.height === 0
        );
        if (!anchor) throw new Error("Could not find scroll anchor");
        return (anchor.prop("style" as never) as any).top as number;
      };

      const renderList = (
        ref: React.Ref<FlashListRef<number>>,
        data: number[],
        showHeader: boolean
      ) => (
        <FlashList
          ref={ref}
          data={data}
          keyExtractor={(item) => String(item)}
          renderItem={({ item }) => <Text>{item}</Text>}
          ListHeaderComponent={
            showHeader ? <View style={{ height: 120 }} /> : undefined
          }
          maintainVisibleContentPosition={{}}
        />
      );

      // Renders the list, scrolls to `scrollOffset`, applies the update and
      // returns how far the list scrolled to compensate for it.
      const measureCorrection = (args: {
        scrollOffset: number;
        headerBefore: boolean;
        headerAfter: boolean;
        prependCount?: number;
      }) => {
        const {
          scrollOffset,
          headerBefore,
          headerAfter,
          prependCount = 0,
        } = args;
        const ref = createRef<FlashListRef<number>>();
        const data = Array.from({ length: 20 }, (_, i) => i + 100);
        setHeaderHeight(headerBefore ? 120 : 0);
        const result = render(renderList(ref, data, headerBefore));
        scrollTo(result, scrollOffset);
        jest.runAllTimers();

        const scrollToSpy = jest.fn();
        (ref.current?.getNativeScrollRef() as any).scrollTo = scrollToSpy;
        const anchorTopBefore = getAnchorTop(result);

        setHeaderHeight(headerAfter ? 120 : 0);
        const newData = [
          ...Array.from({ length: prependCount }, (_, i) => i),
          ...data,
        ];
        result.setProps(renderList(ref, newData, headerAfter).props);
        jest.runAllTimers();

        if (supportsOffsetCorrection) {
          return getAnchorTop(result) - anchorTopBefore;
        }
        const lastCall = scrollToSpy.mock.calls.at(-1);
        return lastCall ? lastCall[0].y - scrollOffset : 0;
      };

      it("scrolls up by the header height when the header is removed", () => {
        expect(
          measureCorrection({
            scrollOffset: 620,
            headerBefore: true,
            headerAfter: false,
          })
        ).toBe(-120);
      });

      it("scrolls down by the header height when the header appears", () => {
        expect(
          measureCorrection({
            scrollOffset: 620,
            headerBefore: false,
            headerAfter: true,
          })
        ).toBe(120);
      });

      it("keeps rows in place when items are prepended and the header is removed", () => {
        // 5 prepended items of 100px push the rows down by 500, removing the
        // header moves them up by 120.
        expect(
          measureCorrection({
            scrollOffset: 620,
            headerBefore: true,
            headerAfter: false,
            prependCount: 5,
          })
        ).toBe(380);
        expect(
          measureCorrection({
            scrollOffset: 0,
            headerBefore: true,
            headerAfter: false,
            prependCount: 5,
          })
        ).toBe(380);
      });

      it("keeps a header that appears at the start of the list in view", () => {
        expect(
          measureCorrection({
            scrollOffset: 0,
            headerBefore: false,
            headerAfter: true,
          })
        ).toBe(0);
      });

      it("does not scroll past the start of the list when the header shrinks", () => {
        expect(
          measureCorrection({
            scrollOffset: 50,
            headerBefore: true,
            headerAfter: false,
          })
        ).toBe(-50);
      });
    }
  );
});
