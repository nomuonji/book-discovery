import karatani from "@/data/reading-library/karatani.json";
import rur from "@/data/reading-library/capek-rur.json";
import gatsby from "@/data/reading-library/gatsby.json";
import polano from "@/data/reading-library/polano.json";
import quixote from "@/data/reading-library/quixote.json";
import new_buzzati_tartar_steppe from "@/data/reading-library/buzzati-tartar-steppe.json";
import new_sade_justine from "@/data/reading-library/sade-justine.json";
import new_nakae_chomin_ichinen_yuhan from "@/data/reading-library/nakae-chomin-ichinen-yuhan.json";
import new_khayyam_rubaiyat from "@/data/reading-library/khayyam-rubaiyat.json";
import new_carr_what_is_history from "@/data/reading-library/carr-what-is-history.json";
import new_freud_moses_and_monotheism from "@/data/reading-library/freud-moses-and-monotheism.json";
import new_valery_degas_danse_dessin from "@/data/reading-library/valery-degas-danse-dessin.json";
import new_hippocrates_ancient_medicine_nine from "@/data/reading-library/hippocrates-ancient-medicine-nine.json";
import new_azuma_philosophy_of_the_tourist from "@/data/reading-library/azuma-philosophy-of-the-tourist.json";
import new_jacobs_death_and_life from "@/data/reading-library/jacobs-death-and-life.json";
import new_miyatake_gaikotsu_yo_wa_kiken_jinbutsu_nari from "@/data/reading-library/miyatake-gaikotsu-yo-wa-kiken-jinbutsu-nari.json";
import new_walser_poetenleben from "@/data/reading-library/walser-poetenleben.json";

// The common dossier contract is independent of the imported JSON union.
// Optional modules are checked against their actual data structure.
export type ReadingDossier = Omit<typeof karatani, "concepts" | "quiz"> & {
  concepts: Array<(typeof karatani.concepts)[number] & {sectionIds?: string[]}>;
  quiz: Array<(typeof karatani.quiz)[number] & {id?: string; level?: string; sectionIds?: string[]}>;
  workScope?: typeof quixote.workScope;
  frontMatterReading?: typeof quixote.frontMatterReading;
  themeGroups?: typeof quixote.themeGroups;
  timeline?: typeof rur.timeline;
  timelineMode?: "collection";
  timelineSummary?: Array<{part:string;text:string;refs:string[]}>;
  comparisons?: Array<(typeof rur.comparisons)[number] & {sectionIds?: string[]}>;
  claimEvidence?: typeof rur.claimEvidence;
  relationGroups?: typeof rur.relationGroups;
};
// Editorial publication is separate from formal acceptance. Unpublished drafts remain preview-only.
export const isReadingLibraryPreview = process.env.READING_LIBRARY_PREVIEW === "1";
const allDossiers: ReadingDossier[] = [karatani, rur, gatsby, polano, quixote, new_buzzati_tartar_steppe, new_sade_justine, new_nakae_chomin_ichinen_yuhan, new_khayyam_rubaiyat, new_carr_what_is_history, new_freud_moses_and_monotheism, new_valery_degas_danse_dessin, new_hippocrates_ancient_medicine_nine, new_azuma_philosophy_of_the_tourist, new_jacobs_death_and_life, new_miyatake_gaikotsu_yo_wa_kiken_jinbutsu_nari, new_walser_poetenleben];
export const readingLibrary = allDossiers.filter(book => isReadingLibraryPreview || book.status === "accepted" || book.status === "published");
export const hasReadingLibrary = readingLibrary.length > 0;
// Next static export requires a parameter even when the public library is empty.
// This reserved route renders only a generic noindex notice and is removed from the export.
export const EMPTY_LIBRARY_SLUG = "unpublished-library";
export const findReadingDossier = (slug: string): ReadingDossier | undefined => readingLibrary.find(book => book.slug === slug);
