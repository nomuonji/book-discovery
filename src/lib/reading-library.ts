import karatani from "@/data/reading-library/karatani.json";
import rur from "@/data/reading-library/capek-rur.json";
import gatsby from "@/data/reading-library/gatsby.json";
import polano from "@/data/reading-library/polano.json";
import quixote from "@/data/reading-library/quixote.json";
import goriot from "@/data/reading-library/goriot.json";

// The common dossier contract is independent of the imported JSON union.
// Optional modules are checked against their actual data structure.
export type ReadingDossier = Omit<typeof karatani, "concepts" | "quiz"> & {
  concepts: Array<(typeof karatani.concepts)[number] & {sectionIds?: string[]}>;
  quiz: Array<(typeof karatani.quiz)[number] & {id?: string; level?: string; sectionIds?: string[]}>;
  workScope?: typeof quixote.workScope;
  frontMatterReading?: typeof quixote.frontMatterReading;
  themeGroups?: typeof quixote.themeGroups;
  timeline?: typeof rur.timeline;
  timelineSummary?: Array<{part:string;text:string;refs:string[]}>;
  comparisons?: Array<(typeof rur.comparisons)[number] & {sectionIds?: string[]}>;
  claimEvidence?: typeof rur.claimEvidence;
  relationGroups?: typeof rur.relationGroups;
};
// Drafts are available only in an explicitly requested local/CI preview.
export const isReadingLibraryPreview = process.env.READING_LIBRARY_PREVIEW === "1";
const allDossiers: ReadingDossier[] = [karatani, rur, gatsby, polano, quixote, goriot];
export const readingLibrary = allDossiers.filter(book => isReadingLibraryPreview || book.status === "accepted");
export const hasReadingLibrary = readingLibrary.length > 0;
// Next static export requires a parameter even when the public library is empty.
// This reserved route renders only a generic noindex notice and is removed from the export.
export const EMPTY_LIBRARY_SLUG = "unpublished-library";
export const findReadingDossier = (slug: string): ReadingDossier | undefined => readingLibrary.find(book => book.slug === slug);
