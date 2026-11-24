import { readdir } from 'node:fs/promises';

import { JAVASCRIPT_FILE_EXTENSION } from '../constants/settings.js';

export async function collectModuleFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      if (entry.isDirectory()) {
        return collectModuleFiles(new URL(`${entry.name}/`, directory));
      }

      if (entry.isFile() && entry.name.endsWith(JAVASCRIPT_FILE_EXTENSION)) {
        return [new URL(entry.name, directory)];
      }

      return [];
    }),
  );

  return files.flat();
}
