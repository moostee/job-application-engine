import type { Page } from 'playwright';

export type DetectedField = {
  key: string;
  label: string;
  selector: string;
  kind: 'text' | 'textarea' | 'email' | 'tel' | 'select' | 'checkbox' | 'file';
  required: boolean;
};

export type DetectFormResult = {
  fields: DetectedField[];
  submitSelector?: string;
};

export type Suggestion = {
  key: string;
  value: string;
  evidence: string[];
};

export interface SiteAdapter {
  readonly key: string;
  readonly domains: string[];

  detectForm(page: Page): Promise<DetectFormResult>;

  suggestPrefill(params: {
    profile: unknown;
    job: unknown;
    fields: DetectedField[];
  }): Promise<{ suggestions: Suggestion[] }>;
}

