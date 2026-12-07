import { useState } from 'react';

import { PanelSheet } from '@/features/labs/components/panel-sheet';
import { PinMarkerSheet } from '@/features/labs/components/pin-marker-sheet';
import { ResultSheet } from '@/features/labs/components/result-sheet';
import { RetakeSheet } from '@/features/labs/components/retake-sheet';
import type { PanelID } from '@/features/labs/types/labs';

interface Entry {
  panelID: PanelID;
  editID?: string;
}

/** One place that owns which lab sheet is open, so a Lab panels list on any screen opens the same flow. */
export function usePanelSheets() {
  const [panel, setPanel] = useState<PanelID | null>(null);
  const [entry, setEntry] = useState<Entry | null>(null);
  const [pinFor, setPinFor] = useState<PanelID | null>(null);
  const [retakeFor, setRetakeFor] = useState<PanelID | null>(null);
  return {
    open: setPanel,
    pin: setPinFor,
    retake: setRetakeFor,
    sheets: (
      <>
        <PanelSheet
          panelID={panel}
          onClose={() => setPanel(null)}
          onAddResult={(id) => {
            setPanel(null);
            setEntry({ panelID: id });
          }}
          onEditResult={(id, resultID) => {
            setPanel(null);
            setEntry({ panelID: id, editID: resultID });
          }}
        />
        <ResultSheet panelID={entry?.panelID ?? null} editID={entry?.editID} onClose={() => setEntry(null)} />
        <PinMarkerSheet panelID={pinFor} onClose={() => setPinFor(null)} />
        <RetakeSheet panelID={retakeFor} onClose={() => setRetakeFor(null)} />
      </>
    ),
  };
}
