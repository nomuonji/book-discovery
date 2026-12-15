import karatani from "@/data/reading-library/karatani.json";

export const readingLibrary = [karatani];
export type ReadingDossier = (typeof readingLibrary)[number];
export const findReadingDossier = (slug: string) => readingLibrary.find((book) => book.slug === slug);
