export type TermsAndConditions = {
  key: "TERMS_AND_CONDITIONS";
  /** Rich text HTML from the dashboard editor. */
  content: string;
  /** Null while the built-in default text is in use. */
  updatedAt: string | null;
  isDefault: boolean;
};

export type BatchTermsStatus = {
  batchId: string;
  /** Sent by newer backends; lets the modal name a batch opened by id/slug. */
  batchTitle?: string;
  requiresAcceptance: boolean;
};
