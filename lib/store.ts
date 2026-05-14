import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { nanoid } from "nanoid";
import type { Itinerary, Spot } from "./types";
import { localForageStorage } from "./storage";

type State = {
  itineraries: Record<string, Itinerary>;
  hydrated: boolean;
};

type Actions = {
  setHydrated: () => void;
  upsertItinerary: (it: Itinerary) => void;
  removeItinerary: (id: string) => void;
  renameItinerary: (id: string, title: string) => void;
  addSpot: (itineraryId: string, dayIndex: number, spot: Spot) => void;
  removeSpot: (itineraryId: string, dayIndex: number, spotId: string) => void;
  updateSpot: (
    itineraryId: string,
    dayIndex: number,
    spotId: string,
    patch: Partial<Spot>,
  ) => void;
  reorderSpots: (
    itineraryId: string,
    dayIndex: number,
    fromIndex: number,
    toIndex: number,
  ) => void;
  moveSpotToDay: (
    itineraryId: string,
    fromDay: number,
    toDay: number,
    spotId: string,
  ) => void;
};

export const useItineraryStore = create<State & Actions>()(
  persist(
    (set) => ({
      itineraries: {},
      hydrated: false,
      setHydrated: () => set({ hydrated: true }),

      upsertItinerary: (it) =>
        set((s) => ({
          itineraries: {
            ...s.itineraries,
            [it.id]: { ...it, updatedAt: Date.now() },
          },
        })),

      removeItinerary: (id) =>
        set((s) => {
          const next = { ...s.itineraries };
          delete next[id];
          return { itineraries: next };
        }),

      renameItinerary: (id, title) =>
        set((s) => {
          const it = s.itineraries[id];
          if (!it) return s;
          return {
            itineraries: {
              ...s.itineraries,
              [id]: { ...it, title, updatedAt: Date.now() },
            },
          };
        }),

      addSpot: (itineraryId, dayIndex, spot) =>
        set((s) => {
          const it = s.itineraries[itineraryId];
          if (!it) return s;
          const days = it.days.map((d, i) =>
            i === dayIndex ? { ...d, spots: [...d.spots, spot] } : d,
          );
          return {
            itineraries: {
              ...s.itineraries,
              [itineraryId]: { ...it, days, updatedAt: Date.now() },
            },
          };
        }),

      removeSpot: (itineraryId, dayIndex, spotId) =>
        set((s) => {
          const it = s.itineraries[itineraryId];
          if (!it) return s;
          const days = it.days.map((d, i) =>
            i === dayIndex
              ? { ...d, spots: d.spots.filter((sp) => sp.id !== spotId) }
              : d,
          );
          return {
            itineraries: {
              ...s.itineraries,
              [itineraryId]: { ...it, days, updatedAt: Date.now() },
            },
          };
        }),

      updateSpot: (itineraryId, dayIndex, spotId, patch) =>
        set((s) => {
          const it = s.itineraries[itineraryId];
          if (!it) return s;
          const days = it.days.map((d, i) =>
            i === dayIndex
              ? {
                  ...d,
                  spots: d.spots.map((sp) =>
                    sp.id === spotId ? { ...sp, ...patch } : sp,
                  ),
                }
              : d,
          );
          return {
            itineraries: {
              ...s.itineraries,
              [itineraryId]: { ...it, days, updatedAt: Date.now() },
            },
          };
        }),

      reorderSpots: (itineraryId, dayIndex, fromIndex, toIndex) =>
        set((s) => {
          const it = s.itineraries[itineraryId];
          if (!it) return s;
          const days = it.days.map((d, i) => {
            if (i !== dayIndex) return d;
            const spots = [...d.spots];
            const [moved] = spots.splice(fromIndex, 1);
            spots.splice(toIndex, 0, moved);
            return { ...d, spots };
          });
          return {
            itineraries: {
              ...s.itineraries,
              [itineraryId]: { ...it, days, updatedAt: Date.now() },
            },
          };
        }),

      moveSpotToDay: (itineraryId, fromDay, toDay, spotId) =>
        set((s) => {
          const it = s.itineraries[itineraryId];
          if (!it) return s;
          const spot = it.days[fromDay]?.spots.find((sp) => sp.id === spotId);
          if (!spot) return s;
          const days = it.days.map((d, i) => {
            if (i === fromDay)
              return { ...d, spots: d.spots.filter((sp) => sp.id !== spotId) };
            if (i === toDay) return { ...d, spots: [...d.spots, spot] };
            return d;
          });
          return {
            itineraries: {
              ...s.itineraries,
              [itineraryId]: { ...it, days, updatedAt: Date.now() },
            },
          };
        }),
    }),
    {
      name: "travel-planner-itineraries",
      storage: createJSONStorage(() => localForageStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    },
  ),
);

export const newId = () => nanoid(10);
