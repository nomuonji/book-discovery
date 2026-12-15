import { getAllBooks, getBookBySlug } from "@/lib/data";
import { readingLibrary, type ReadingDossier } from "@/lib/reading-library";

// Work-level identity, not an assertion that two editions have the same cover or ISBN.
const catalogAliases: Record<string, string> = {
  "cervantes-don-quixote": "don-quixote",
  "fitzgerald-great-gatsby": "the-great-gatsby",
  "achebe-things-fall-apart": "things-fall-apart",
  "weir-the-martian": "the-martian",
};
const normalized = (s: string) => s.normalize("NFKC").replace(/[\s・･、。，．「」『』（）()\[\]［］:：;；!！?？\-—–_]/g, "").toLowerCase();
export function catalogBookForDossier(dossier: ReadingDossier) {
  const explicit = catalogAliases[dossier.slug];
  if (explicit) return getBookBySlug(explicit);
  const title = normalized(dossier.title);
  const author = normalized(dossier.author);
  const matches = getAllBooks().filter(book => normalized(book.titleJa) === title &&
    (normalized(book.authorJa) === author || (author.length >= 4 && normalized(book.authorJa).includes(author))));
  return matches.length === 1 ? matches[0] : undefined;
}
export function dossiersForCatalogBook(slug: string) {
  return readingLibrary.filter(dossier => catalogBookForDossier(dossier)?.slug === slug);
}
export function dossierBookRecord(dossier: ReadingDossier) {
  const catalog = catalogBookForDossier(dossier);
  const isbn = dossier.workScope?.volumes[0]?.isbn || dossier.isbn;
  const validIsbn = /^(?:\d{13}|\d{9}[\dX])$/.test(isbn);
  const editionCover = validIsbn ? "https://covers.openlibrary.org/b/isbn/" + isbn + "-M.jpg?default=false" : undefined;
  return { catalog, isbn, editionCover,
    bibliography: "https://ndlsearch.ndl.go.jp/search?keyword=" + encodeURIComponent(validIsbn ? isbn : dossier.title + " " + dossier.author),
  };
}
