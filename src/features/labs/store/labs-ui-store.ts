import { create } from 'zustand';

interface LabsUIState {
  /** Scan lab report is open while this is true. */
  scanOpen: boolean;
  /** Import lab report is open while this is true. */
  importOpen: boolean;
  /** Text read by Scan lab report, waiting for the import sheet to open and read it. */
  pendingImportText: string | null;
  openScan: () => void;
  closeScan: () => void;
  openImport: () => void;
  closeImport: () => void;
  setPendingImportText: (text: string | null) => void;
}

/** Not persisted: which Medical overlay is open and the text handed from Scan to Import. */
export const useLabsUIStore = create<LabsUIState>()((set) => ({
  scanOpen: false,
  importOpen: false,
  pendingImportText: null,
  openScan: () => set({ scanOpen: true }),
  closeScan: () => set({ scanOpen: false }),
  openImport: () => set({ importOpen: true }),
  closeImport: () => set({ importOpen: false }),
  setPendingImportText: (text) => set({ pendingImportText: text }),
}));
