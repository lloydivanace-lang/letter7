export interface LetterState {
  envelopeTitle: string;
  envelopeSubtitle: string;
  letterDate: string;
  letterGreeting: string;
  letterText: string;
  mediaUrl: string;
  imageUrls: string[];
  lastUpdated: string;
  isEditing?: boolean;
}

export interface LetterConfig {
  cloudEndpointUrl: string;
  sseEndpointUrl: string;
  saveMethod: 'PUT' | 'POST';
  pollIntervalMs: number;
  ownerPassword: string;
  localStorageKey: string;
  defaultState: LetterState;
}
