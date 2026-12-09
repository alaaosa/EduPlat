import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_SLUG_LENGTH = 60;

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

const description = process.argv.slice(2).join(' ').trim();

if (!description) {
  fail(
    'Migration description is required. Example: npm run migration:create -- add-users-table',
  );
}

const slug = description
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');

if (!slug) {
  fail('Description must contain at least one English letter or digit');
}
if (slug.length > MAX_SLUG_LENGTH) {
  fail(
    `Description is too long (max ${MAX_SLUG_LENGTH} characters after normalization)`,
  );
}

const timestamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
const name = `${timestamp}-${slug}`;

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const dbDirectory = path.resolve(currentDirectory, '../db');
const migrationsDirectory = path.join(dbDirectory, 'migrations'); // Path to the migrations directory
const filePath = path.join(migrationsDirectory, `${name}.ts`);

// Reject a timestamp that would sort before an existing migration.
const latestExisting = existsSync(migrationsDirectory)
  ? readdirSync(migrationsDirectory)
      .map((file) => /^(\d{14})-/.exec(file)?.[1])
      .filter(Boolean)
      .sort()
      .at(-1)
  : undefined;

if (latestExisting && timestamp <= latestExisting) {
  fail(
    `New timestamp ${timestamp} is not later than the latest existing migration (${latestExisting}). ` +
      'Check your system clock or rename the future-dated migration (only if it has never been executed).',
  );
}

const content = `'use strict';

module.exports = {
  name: '${name}',

  async up({ context }) {
    // Apply changes
  },

  async down({ context }) {
    // Revert changes
  },
};
`;

try {
  mkdirSync(migrationsDirectory, { recursive: true });
  writeFileSync(filePath, content, { flag: 'wx' });
} catch (error: any) {
  fail(`Could not create migration file: ${error.message}`);
}

console.log(`Created migration: ${filePath}`);
