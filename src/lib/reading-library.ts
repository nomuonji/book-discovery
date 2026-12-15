import karatani from "@/data/reading-library/karatani.json";

import rur from "@/data/reading-library/capek-rur.json";

export const readingLibrary = [karatani, rur];
export type ReadingDossier = (typeof readingLibrary)[number];
export const findReadingDossier = (slug: string) => readingLibrary.find((book) => book.slug === slug);
