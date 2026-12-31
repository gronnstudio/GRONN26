// Zuivere hulp bij het Drive-scherm; het ophalen zelf staat in src/lib/beheer/drive.ts.
export type DriveBestand = { id: string; name: string; mimeType: string; modifiedTime?: string; webViewLink?: string }

export const MAP = "application/vnd.google-apps.folder"
/** Alleen namen, mappen en datums. Met dit recht kan de site niets openen, wijzigen of weggooien. */
export const DRIVE_RECHT = "https://www.googleapis.com/auth/drive.metadata.readonly"

const SOORTEN: [RegExp, string][] = [
  [/folder$/, "Map"],
  [/^image\//, "Foto"],
  [/^video\//, "Video"],
  [/^audio\//, "Geluid"],
  [/pdf$/, "PDF"],
  [/spreadsheet|excel|csv/, "Spreadsheet"],
  [/presentation|powerpoint/, "Presentatie"],
  [/document|word|^text\//, "Tekst"],
  [/zip|compressed/, "Zip"],
]
export const soortVan = (mime: string) => SOORTEN.find(([r]) => r.test(mime))?.[1] ?? "Bestand"

export const isDriveId = (id: string | undefined): id is string => !!id && /^[\w-]{4,120}$/.test(id)

/** De zoekvraag voor Google: de inhoud van een map, of alles met deze woorden in de naam. */
export function driveVraag(map: string, zoek = "") {
  const woorden = zoek.trim().slice(0, 80).split(/\s+/).filter(Boolean)
  const deel = woorden.length ? woorden.map((w) => `name contains '${w.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`).join(" and ") : `'${map}' in parents`
  return `${deel} and trashed = false`
}
