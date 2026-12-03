// localStorage with a prefix. Every browser keeps its own settings.
// Storage can be missing (private mode) or full, so nothing here ever throws.

const PREFIX = 'kelan-sahod:'

export function readSaved(key: string): unknown {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

export function writeSaved(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // The app keeps working, it just will not remember.
  }
}
