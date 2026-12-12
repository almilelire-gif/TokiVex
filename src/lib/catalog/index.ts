import "server-only";
import { serverConfig } from "@/lib/config";
import * as anilist from "./anilist";
import * as fixtures from "./fixtures";

/**
 * Punto de entrada del catálogo. Toda la app consume estas funciones y no
 * sabe si los datos vienen de AniList o de los datos de ejemplo.
 */
const source = serverConfig.catalogSource === "fixtures" ? fixtures : anilist;

export const getHome = source.getHome;
export const getMediaDetail = source.getMediaDetail;
export const searchMedia = source.searchMedia;
export const getSuggestions = source.getSuggestions;
export const getSchedule = source.getSchedule;
export { CatalogError } from "./anilist";
export type * from "./types";
