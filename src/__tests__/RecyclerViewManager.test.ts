import { RecyclerViewManager } from "../recyclerview/RecyclerViewManager";
import { WarningMessages } from "../errors/WarningMessages";
import { FlashListProps } from "../FlashListProps";

describe("RecyclerViewManager", () => {
  let consoleWarnSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleWarnSpy = jest.spyOn(console, "warn").mockImplementation();
  });

  afterEach(() => {
    consoleWarnSpy.mockRestore();
  });

  describe("keyExtractor warning with maintainVisibleContentPosition", () => {
    const createMockProps = (overrides = {}) =>
      ({
        data: [{ id: 1 }, { id: 2 }, { id: 3 }],
        renderItem: jest.fn(),
        ...overrides,
      } as FlashListProps<unknown>);

    const createManager = (props: FlashListProps<unknown>) => {
      return new RecyclerViewManager(props);
    };

    it("should warn when onStartReached is defined but keyExtractor is not", () => {
      const props = createMockProps({
        onStartReached: jest.fn(),
        keyExtractor: undefined,
      });

      createManager(props);

      expect(consoleWarnSpy).toHaveBeenCalledWith(
        WarningMessages.keyExtractorNotDefinedForMVCP
      );
    });

    it("should not warn when both onStartReached and keyExtractor are defined", () => {
      const props = createMockProps({
        onStartReached: jest.fn(),
        keyExtractor: (item: any) => item.id.toString(),
      });

      createManager(props);

      expect(consoleWarnSpy).not.toHaveBeenCalled();
    });

    it("should not warn when onStartReached is not defined", () => {
      const props = createMockProps({
        onStartReached: undefined,
        keyExtractor: undefined,
      });

      createManager(props);

      expect(consoleWarnSpy).not.toHaveBeenCalled();
    });

    it("should not warn when onStartReached is not defined but keyExtractor is", () => {
      const props = createMockProps({
        onStartReached: undefined,
        keyExtractor: (item: any) => item.id.toString(),
      });

      createManager(props);

      expect(consoleWarnSpy).not.toHaveBeenCalled();
    });
  });

  describe("data updates while disposed", () => {
    const createItems = (count: number) =>
      Array.from({ length: count }, (_, index) => ({ id: `item-${index}` }));

    const createProps = (data: { id: string }[]) =>
      ({
        data,
        renderItem: jest.fn(),
        keyExtractor: (item: { id: string }) => item.id,
      } as FlashListProps<{ id: string }>);

    // Renders until every visible item is measured, 5 items fit in the window
    const createRenderedManager = (data: { id: string }[]) => {
      const manager = new RecyclerViewManager(createProps(data));
      manager.updateLayoutParams({ width: 400, height: 500 }, 0);
      const layouts = data.map((_, index) => ({
        index,
        dimensions: { width: 400, height: 100 },
      }));
      manager.modifyChildrenLayout(layouts, data.length);
      manager.isFirstPaintOnUiComplete = true;
      manager.modifyChildrenLayout(layouts, data.length);
      return manager;
    };

    const updateData = (
      manager: RecyclerViewManager<{ id: string }>,
      data: { id: string }[]
    ) => {
      manager.updateProps(createProps(data));
      manager.processDataUpdate();
    };

    const getRenderedIndices = (manager: RecyclerViewManager<{ id: string }>) =>
      Array.from(manager.getRenderStack().values(), ({ index }) => index).sort(
        (first, second) => first - second
      );

    it("should only render existing items when data shrinks", () => {
      const manager = createRenderedManager(createItems(5));
      expect(getRenderedIndices(manager)).toEqual([0, 1, 2, 3, 4]);

      // A hidden <Activity> runs effect cleanups, which dispose the manager
      manager.dispose();

      expect(() => updateData(manager, createItems(2))).not.toThrow();
      expect(getRenderedIndices(manager)).toEqual([0, 1]);
      expect(manager.isDisposed).toBe(true);
    });

    it("should handle data becoming empty and growing again", () => {
      const manager = createRenderedManager(createItems(5));
      manager.dispose();

      updateData(manager, []);
      expect(getRenderedIndices(manager)).toEqual([]);

      manager.restoreIfNeeded();
      updateData(manager, createItems(3));
      expect(getRenderedIndices(manager)).toEqual([0, 1, 2]);
    });

    it("should still ignore scroll updates", () => {
      const manager = createRenderedManager(createItems(20));
      manager.dispose();

      expect(manager.updateScrollOffset(1000)).toBeUndefined();
      expect(manager.getAbsoluteLastScrollOffset()).toBe(0);
    });
  });
});
