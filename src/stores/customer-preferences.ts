"use client";

import { create } from "zustand";

type PreferenceState = { favorites: string[]; setFavorites: (favorites: string[]) => void; toggleFavorite: (slug: string) => void };
export const useCustomerPreferences = create<PreferenceState>(set => ({
  favorites: [],
  setFavorites: favorites => set({ favorites: [...new Set(favorites)] }),
  toggleFavorite: slug => set(state => ({ favorites: state.favorites.includes(slug) ? state.favorites.filter(item => item !== slug) : [...state.favorites, slug] })),
}));
