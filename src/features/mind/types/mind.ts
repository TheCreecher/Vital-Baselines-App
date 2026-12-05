export type JournalSlot = 'morning' | 'midday' | 'evening' | 'night' | 'shift' | 'anytime';

export interface JournalEntry {
  id: string;
  profileID: string;
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  slot: JournalSlot;
  text: string;
  /** Tag labels saved as text, so an entry keeps its tags after a custom tag is deleted. */
  tags: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface CustomTag {
  id: string;
  profileID: string;
  label: string;
}

export interface MindState {
  entries: JournalEntry[];
  customTags: CustomTag[];
  /** Condition-tag labels the person turned on, per profile. */
  activeTags: Record<string, string[]>;
  addEntry: (e: Omit<JournalEntry, 'id' | 'createdAt'>) => void;
  updateEntry: (id: string, patch: Pick<JournalEntry, 'slot' | 'text' | 'tags'>) => void;
  deleteEntry: (id: string) => void;
  toggleTag: (profileID: string, label: string) => void;
  /** Returns false when a tag with the same name (any case) already exists. */
  addCustomTag: (profileID: string, label: string) => boolean;
  deleteCustomTag: (id: string) => void;
}
