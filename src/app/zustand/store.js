import { create } from 'zustand'

export const useRoll = create((set) => ({
  myScore: 0,
  enemyScore: 0,
  balance: 0,
  accessToken: '',
  setMyScore: (value) => set({ myScore: value }),
  setEnemyScore: (value) => set({ enemyScore: value }),
  setBalance: (value) => set({ balance: value }),
  setToken: (value) => set({ accessToken: value }),
}))
