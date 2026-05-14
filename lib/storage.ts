import type { StateStorage } from "zustand/middleware";

let lf: any = null;

async function getLF() {
  if (typeof window === "undefined") return null;
  if (!lf) {
    const mod = await import("localforage");
    lf = mod.default;
    lf.config({
      name: "travel-planner",
      storeName: "kv",
      description: "本地行程数据",
    });
  }
  return lf;
}

export const localForageStorage: StateStorage = {
  getItem: async (name) => {
    const store = await getLF();
    if (!store) return null;
    const v = (await store.getItem(name)) as string | null;
    return v ?? null;
  },
  setItem: async (name, value) => {
    const store = await getLF();
    if (!store) return;
    await store.setItem(name, value);
  },
  removeItem: async (name) => {
    const store = await getLF();
    if (!store) return;
    await store.removeItem(name);
  },
};
