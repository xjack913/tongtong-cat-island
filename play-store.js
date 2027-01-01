// Old cached modules must reload before they can access the shared island.
export const PLAY_KEY = 'retired-mini';
export function readPlay() { return null; }
export function writePlay() { return false; }
location.replace('./play.html?v=shared1');
