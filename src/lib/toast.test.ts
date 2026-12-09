import { beforeEach, describe, expect, it, vi } from "vitest";

async function loadStore() {
  vi.resetModules();
  return import("./toast");
}

describe("toast store", () => {
  let store: Awaited<ReturnType<typeof loadStore>>;

  beforeEach(async () => {
    store = await loadStore();
  });

  it("adds a toast and notifies subscribers", () => {
    const listener = vi.fn();
    store.subscribeToToasts(listener);

    store.showToast({ tone: "success", title: "Message sent", message: "Thanks!" });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getToasts()).toMatchObject([{ tone: "success", title: "Message sent", message: "Thanks!" }]);
  });

  it("stops notifying after unsubscribe", () => {
    const listener = vi.fn();
    const unsubscribe = store.subscribeToToasts(listener);
    unsubscribe();

    store.showToast({ tone: "success", title: "Sent", message: "Thanks!" });

    expect(listener).not.toHaveBeenCalled();
  });

  it("dismisses a toast by id and ignores unknown ids", () => {
    const listener = vi.fn();
    const id = store.showToast({ tone: "error", title: "Failed", message: "Offline" });
    store.subscribeToToasts(listener);

    store.dismissToast(id + 100);
    expect(listener).not.toHaveBeenCalled();

    store.dismissToast(id);
    expect(store.getToasts()).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("replaces a duplicate toast instead of stacking it", () => {
    const first = store.showToast({ tone: "error", title: "Failed", message: "Offline" });
    const second = store.showToast({ tone: "error", title: "Failed", message: "Offline" });

    expect(store.getToasts()).toHaveLength(1);
    expect(store.getToasts()[0].id).toBe(second);
    expect(second).not.toBe(first);
  });

  it("keeps the same message with a different tone as separate toasts", () => {
    store.showToast({ tone: "error", title: "A", message: "Same" });
    store.showToast({ tone: "success", title: "B", message: "Same" });

    expect(store.getToasts()).toHaveLength(2);
  });

  it("keeps only the three most recent toasts", () => {
    for (const message of ["one", "two", "three", "four"]) {
      store.showToast({ tone: "success", title: "Sent", message });
    }

    expect(store.getToasts().map((toast) => toast.message)).toEqual(["two", "three", "four"]);
  });

  it("returns a stable empty list for server rendering", () => {
    store.showToast({ tone: "success", title: "Sent", message: "Thanks!" });

    expect(store.getServerToasts()).toEqual([]);
    expect(store.getServerToasts()).toBe(store.getServerToasts());
  });
});
