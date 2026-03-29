import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const LOCALES_ROOT = path.resolve(process.cwd(), 'public/locales');
const LANGUAGES = ['en', 'ru', 'hi'];

function flattenKeys(value, prefix = '') {
  return Object.entries(value).reduce((result, [key, child]) => {
    const nextKey = prefix ? `${prefix}.${key}` : key;

    if (child && typeof child === 'object' && !Array.isArray(child)) {
      return [...result, ...flattenKeys(child, nextKey)];
    }

    return [...result, nextKey];
  }, []);
}

describe('QA locale coverage', () => {
  it('keeps every locale file in sync with English', () => {
    const namespaces = fs.readdirSync(path.join(LOCALES_ROOT, 'en'));

    namespaces.forEach((namespaceFile) => {
      const englishKeys = flattenKeys(
        JSON.parse(fs.readFileSync(path.join(LOCALES_ROOT, 'en', namespaceFile), 'utf8'))
      ).sort();

      LANGUAGES.slice(1).forEach((language) => {
        const localeKeys = flattenKeys(
          JSON.parse(fs.readFileSync(path.join(LOCALES_ROOT, language, namespaceFile), 'utf8'))
        ).sort();

        expect(localeKeys, `${language}/${namespaceFile}`).toEqual(englishKeys);
      });
    });
  });

  it('defines the mobile report label in every language', () => {
    LANGUAGES.forEach((language) => {
      const common = JSON.parse(
        fs.readFileSync(path.join(LOCALES_ROOT, language, 'common.json'), 'utf8')
      );

      expect(common.nav.report, `${language} nav.report`).toBeTruthy();
    });
  });
});
