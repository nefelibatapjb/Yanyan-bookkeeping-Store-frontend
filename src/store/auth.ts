import { create } from "zustand";

interface Ledger {
  id: number;
  name: string;
  type: string;
  role: string;
}

interface AuthState {
  token: string | null;
  nickname: string | null;
  permissions: string[];
  ledgers: Ledger[];
  currentLedgerId: number | null;
  isSwitchingLedger: boolean // 新增
  setAuth: (token: string, nickname: string, permissions: string[]) => void;
  setLedgers: (ledgers: Ledger[]) => void;
  setCurrentLedger: (id: number) => void;
  setSwitchingLedger: (val: boolean) => void // 新增
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem("token"),
  nickname: localStorage.getItem("nickname"),
  permissions: JSON.parse(localStorage.getItem("permissions") || "[]"),
  ledgers: [],
  currentLedgerId: Number(localStorage.getItem("current_ledger_id")) || null,
  isSwitchingLedger: false,

  setAuth: (token, nickname, permissions) => {
    localStorage.setItem("token", token);
    localStorage.setItem("nickname", nickname);
    localStorage.setItem("permissions", JSON.stringify(permissions));
    set({ token, nickname, permissions });
  },

  setLedgers: (ledgers) => {
    set({ ledgers });
    // 如果没有选中的账本，默认选第一个
    const savedId = localStorage.getItem("current_ledger_id");
    if (!savedId && ledgers.length > 0) {
      localStorage.setItem("current_ledger_id", ledgers[0].id.toString());
      set({ currentLedgerId: ledgers[0].id });
    }
  },

  setCurrentLedger: (id) => {
    localStorage.setItem("current_ledger_id", id.toString());
    set({ currentLedgerId: id });
  },

  setSwitchingLedger: (val) => set({ isSwitchingLedger: val }),

  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("nickname");
    localStorage.removeItem("permissions");
    localStorage.removeItem("current_ledger_id");
    set({
      token: null,
      nickname: null,
      permissions: [],
      ledgers: [],
      currentLedgerId: null,
    });
  },
}));
