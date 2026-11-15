import type { Modulo } from '../types/antenna';

/**
 * Carica dinamicamente tutti i file JSON presenti in `src/data/`
 * tramite Vite `import.meta.glob` e li ordina in modo naturale.
 */
export function loadModules(): Modulo[] {
  const modulesGlob = import.meta.glob<{ default: Modulo } | Modulo>(
    '../data/*.json',
    { eager: true }
  );

  return Object.entries(modulesGlob)
    .sort(([pathA], [pathB]) =>
      pathA.localeCompare(pathB, undefined, { numeric: true, sensitivity: 'base' })
    )
    .map(([filePath, mod]) => {
      const data = 'default' in mod ? mod.default : mod;
      const fileName = filePath.split('/').pop() ?? filePath;
      return {
        ...data,
        fileName,
      };
    });
}
