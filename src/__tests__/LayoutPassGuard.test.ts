import { LayoutPassGuard } from "../recyclerview/helpers/LayoutPassGuard";

const { maxStalledPasses } = LayoutPassGuard;
const data = [1];

const pass = (guard: LayoutPassGuard, times: number, rendered = 5) => {
  for (let i = 0; i < times; i++) guard.countPass(rendered, data);
};

describe("LayoutPassGuard", () => {
  it("stops asking for passes once rows stop being added", () => {
    const guard = new LayoutPassGuard();
    // The first pass adds the rows, the rest add nothing.
    pass(guard, maxStalledPasses + 1);
    expect(guard.canMeasureAgain()).toBe(true);

    pass(guard, 1);
    expect(guard.canMeasureAgain()).toBe(false);
    expect(guard.canCommit()).toBe(true);

    pass(guard, 1);
    expect(guard.canCommit()).toBe(false);
  });

  it("does not limit passes that keep adding rows", () => {
    const guard = new LayoutPassGuard();
    for (let rendered = 1; rendered <= 100; rendered++) {
      guard.countPass(rendered, data);
    }
    expect(guard.canMeasureAgain()).toBe(true);
  });

  it("starts again when the data changes", () => {
    const guard = new LayoutPassGuard();
    pass(guard, maxStalledPasses + 5);
    guard.countPass(5, [2]);
    expect(guard.canMeasureAgain()).toBe(true);
  });

  it("starts again after yielding, with fake timers too", async () => {
    jest.useFakeTimers();
    const guard = new LayoutPassGuard();
    pass(guard, maxStalledPasses + 5);
    await Promise.resolve();
    pass(guard, 1);
    expect(guard.canMeasureAgain()).toBe(true);
    jest.useRealTimers();
  });
});
