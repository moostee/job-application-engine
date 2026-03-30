import type { Page } from 'playwright';
import type { SiteAdapter } from './adapter';

export const MockCareerSiteAdapter: SiteAdapter = {
  key: 'mock-career-site',
  domains: ['localhost'],

  async detectForm(page: Page) {
    await page.waitForSelector('form[action="/submit"]', { timeout: 10_000 });

    return {
      fields: [
        { key: 'fullName', label: 'Full name', selector: '#fullName', kind: 'text', required: true },
        { key: 'email', label: 'Email', selector: '#email', kind: 'email', required: true },
        { key: 'phone', label: 'Phone', selector: '#phone', kind: 'tel', required: false },
        { key: 'resume', label: 'Resume', selector: '#resume', kind: 'file', required: true },
        { key: 'coverLetter', label: 'Cover letter', selector: '#coverLetter', kind: 'textarea', required: false },
      ],
      submitSelector: '#submitBtn',
    };
  },

  async suggestPrefill({ fields }) {
    // For the fixture, we keep suggestions intentionally generic.
    return {
      suggestions: fields
        .filter((f) => f.kind !== 'file')
        .map((f) => ({ key: f.key, value: '', evidence: [] })),
    };
  },
};

