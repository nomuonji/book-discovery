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
import new_barnes_sense_of_an_ending from "@/data/reading-library/barnes-sense-of-an-ending.json";
import new_murakami_novelist_as_a_vocation from "@/data/reading-library/murakami-novelist-as-a-vocation.json";
import new_mccullers_heart_is_a_lonely_hunter from "@/data/reading-library/mccullers-heart-is-a-lonely-hunter.json";
import new_fukuyama_end_of_history from "@/data/reading-library/fukuyama-end-of-history.json";
import new_kokubun_ethics_of_leisure_and_boredom from "@/data/reading-library/kokubun-ethics-of-leisure-and-boredom.json";
import new_anderson_imagined_communities from "@/data/reading-library/anderson-imagined-communities.json";
import new_achebe_things_fall_apart from "@/data/reading-library/achebe-things-fall-apart.json";
import new_maurya_running_lean from "@/data/reading-library/maurya-running-lean.json";
import new_vonnegut_mcconnell_pity_the_reader from "@/data/reading-library/vonnegut-mcconnell-pity-the-reader.json";
import new_minto_pyramid_principle from "@/data/reading-library/minto-pyramid-principle.json";
import new_weir_the_martian from "@/data/reading-library/weir-the-martian.json";
import new_fromm_escape_from_freedom from "@/data/reading-library/fromm-escape-from-freedom.json";
import new_makino_reading_arendt_origins from "@/data/reading-library/makino-reading-arendt-origins.json";
import new_chiang_stories_of_your_life from "@/data/reading-library/chiang-stories-of-your-life.json";
import new_udagawa_working_with_others from "@/data/reading-library/udagawa-working-with-others.json";
import new_petersen_jissen_nihonjin_no_eigo from "@/data/reading-library/petersen-jissen-nihonjin-no-eigo.json";
import new_kondo_okiyama_seisaku_zukai from "@/data/reading-library/kondo-okiyama-seisaku-zukai.json";
import new_hamilton_rapture from "@/data/reading-library/hamilton-rapture.json";
import new_cortazar_final_del_juego from "@/data/reading-library/cortazar-final-del-juego.json";
import new_enjoe_this_is_a_pen from "@/data/reading-library/enjoe-this-is-a-pen.json";
import goriot from "@/data/reading-library/goriot.json";
import frommArtOfLoving from "@/data/reading-library/fromm-art-of-loving.json";
import frommToHaveOrToBe from "@/data/reading-library/fromm-to-have-or-to-be.json";
import kunderaJoke from "@/data/reading-library/kundera-the-joke.json";
import mishimaPair from "@/data/reading-library/mishima-sade-hitler.json";
import frommHeartOfMan from "@/data/reading-library/fromm-heart-of-man.json";
import capekWhiteDisease from "@/data/reading-library/capek-white-disease.json";
import abeWomanInDunes from "@/data/reading-library/abe-woman-in-the-dunes.json";
import mishimaBeautifulStar from "@/data/reading-library/mishima-beautiful-star.json";
import dickElectricSheep from "@/data/reading-library/dick-electric-sheep.json";
import sartreIntimacy from "@/data/reading-library/sartre-intimacy-the-wall.json";
import kosakaInternationalPolitics from "@/data/reading-library/kosaka-international-politics.json";
import satoNewHorizons from "@/data/reading-library/sato-new-horizons-sociology.json";
import mitaIntroSociology from "@/data/reading-library/mita-introduction-to-sociology.json";
import asimovIRobot from "@/data/reading-library/asimov-i-robot.json";
import mishimaHagakure from "@/data/reading-library/mishima-hagakure-introduction.json";
import sakurabaLollypop from "@/data/reading-library/sakuraba-lollypop-or-a-bullet.json";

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
const allDossiers: ReadingDossier[] = [karatani, rur, gatsby, polano, quixote, new_buzzati_tartar_steppe, new_sade_justine, new_nakae_chomin_ichinen_yuhan, new_khayyam_rubaiyat, new_carr_what_is_history, new_freud_moses_and_monotheism, new_valery_degas_danse_dessin, new_hippocrates_ancient_medicine_nine, new_azuma_philosophy_of_the_tourist, new_jacobs_death_and_life, new_miyatake_gaikotsu_yo_wa_kiken_jinbutsu_nari, new_walser_poetenleben, new_barnes_sense_of_an_ending, new_murakami_novelist_as_a_vocation, new_mccullers_heart_is_a_lonely_hunter, new_fukuyama_end_of_history, new_kokubun_ethics_of_leisure_and_boredom, new_anderson_imagined_communities, new_achebe_things_fall_apart, new_maurya_running_lean, new_vonnegut_mcconnell_pity_the_reader, new_minto_pyramid_principle, new_weir_the_martian, new_fromm_escape_from_freedom, new_makino_reading_arendt_origins, new_chiang_stories_of_your_life, new_udagawa_working_with_others, new_petersen_jissen_nihonjin_no_eigo, new_kondo_okiyama_seisaku_zukai, new_hamilton_rapture, new_cortazar_final_del_juego, new_enjoe_this_is_a_pen, goriot, frommArtOfLoving, frommToHaveOrToBe, kunderaJoke, mishimaPair, frommHeartOfMan, capekWhiteDisease, abeWomanInDunes, mishimaBeautifulStar, dickElectricSheep, sartreIntimacy, kosakaInternationalPolitics, satoNewHorizons, mitaIntroSociology, asimovIRobot, mishimaHagakure, sakurabaLollypop];
export const readingLibrary = allDossiers.filter(book => isReadingLibraryPreview || book.status === "accepted" || book.status === "published");
export const hasReadingLibrary = readingLibrary.length > 0;
// Next static export requires a parameter even when the public library is empty.
// This reserved route renders only a generic noindex notice and is removed from the export.
export const EMPTY_LIBRARY_SLUG = "unpublished-library";
export const findReadingDossier = (slug: string): ReadingDossier | undefined => readingLibrary.find(book => book.slug === slug);
