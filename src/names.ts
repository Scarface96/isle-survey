/** Invents place names from syllables, so no real places turn up on purpose. */
import { rng } from './noise.ts';

const START = ['Bre', 'Cal', 'Dor', 'El', 'Fen', 'Gal', 'Hes', 'Il', 'Jor', 'Kel', 'Lun', 'Mar', 'Nes', 'Or', 'Pel', 'Quil', 'Ros', 'Sel', 'Tam', 'Ul', 'Ver', 'Wen', 'Yar', 'Zel', 'Ska', 'Tro', 'Bly', 'Fro'];
const MIDDLE = ['a', 'e', 'i', 'o', 'an', 'en', 'il', 'or', 'um', 'av', 'es', '', '', '', '', ''];
const END = ['dra', 'lin', 'mey', 'noa', 'rick', 'sund', 'tha', 'vane', 'wick', 'by', 'mor', 'ness', 'rell', 'sey', 'don', 'lo'];
const PEAK = ['Mount %', '% Tor', '% Crag', 'The %', '% Head', '% Beacon'];
const VILLAGE = ['Port %', '%haven', '% Landing', '%stead', '% Quay', 'Little %', '%ford'];
const LAKE = ['Lake %', '% Water', '% Tarn'];

export interface NameMaker {
  peak(): string;
  village(): string;
  lake(): string;
}

function word(random: () => number): string {
  const pick = (list: readonly string[]): string => list[Math.floor(random() * list.length)]!;
  return (pick(START) + pick(MIDDLE) + pick(END)).replace(/([aeiou])\1+/g, '$1').replace(/(.)\1\1/g, '$1$1');
}

export const islandName = (key: number): string => word(rng(key ^ 0x1515));

export function nameMaker(key: number): NameMaker {
  const random = rng(key ^ 0x2b2b);
  const used = new Set([islandName(key)]);
  const fresh = (forms: readonly string[]): string => {
    let w = word(random);
    while (used.has(w)) w = word(random);
    used.add(w);
    return forms[Math.floor(random() * forms.length)]!.replace('%', w);
  };
  return { peak: () => fresh(PEAK), village: () => fresh(VILLAGE), lake: () => fresh(LAKE) };
}

const SEEDS_A = ['amber', 'brisk', 'copper', 'distant', 'early', 'fabled', 'gentle', 'hidden', 'idle', 'jagged', 'lantern', 'misty', 'northern', 'olive', 'quiet', 'salt', 'tidal', 'windy'];
const SEEDS_B = ['anchor', 'bramble', 'compass', 'dune', 'ember', 'ferry', 'gannet', 'harbour', 'kelp', 'lagoon', 'marsh', 'otter', 'pebble', 'reef', 'sparrow', 'thistle', 'voyage', 'willow'];

/** Two words to grow an island from. */
export function randomSeed(random: () => number = Math.random): string {
  const pick = (list: readonly string[]): string => list[Math.floor(random() * list.length)]!;
  return `${pick(SEEDS_A)} ${pick(SEEDS_B)}`;
}
