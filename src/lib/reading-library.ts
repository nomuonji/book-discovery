import karatani from "@/data/reading-library/karatani.json";
import rur from "@/data/reading-library/capek-rur.json";

// The common dossier contract is independent of the imported JSON union.
// Optional modules are checked against their actual data structure.
export type ReadingDossier = typeof karatani & {
  timeline?: typeof rur.timeline;
  comparisons?: typeof rur.comparisons;
  claimEvidence?: typeof rur.claimEvidence;
  relationGroups?: typeof rur.relationGroups;
};
export const readingLibrary: ReadingDossier[] = [karatani, rur];
export const findReadingDossier = (slug: string): ReadingDossier | undefined => readingLibrary.find(book => book.slug === slug);
