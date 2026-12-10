import { createAvatar } from '@dicebear/core';
import { notionists } from '@dicebear/collection';

export type RoomId = 'sala' | 'marketing' | 'finanse' | 'zespol' | 'gabinet';

export interface Person {
  id: string;
  name: string;
  title: string;
  room: RoomId;
  seed: string;
  /** Optional real photo URL; when set it replaces the illustration. */
  photo?: string;
}

export const ROOMS: { id: RoomId; name: string; short: string; tint: string; accent: string }[] = [
  { id: 'sala', name: 'Sprzedaż i goście', short: 'Sprzedaż', tint: '#F4EEE6', accent: '#A8692F' },
  { id: 'gabinet', name: 'Gabinet szefa', short: 'Szef', tint: '#F3F0E4', accent: '#8A7329' },
  { id: 'marketing', name: 'Marketing', short: 'Marketing', tint: '#ECEFF6', accent: '#4A5F9E' },
  { id: 'finanse', name: 'Finanse i zakupy', short: 'Finanse', tint: '#ECF1E9', accent: '#4E7A45' },
  { id: 'zespol', name: 'Zespół i operacje', short: 'Operacje', tint: '#F1EDF3', accent: '#7A5A8C' },
];

export const TEAM: Person[] = [
  { id: 'szef', name: 'Vittorio', title: 'Szef zespołu', room: 'gabinet', seed: 'oa26' },
  { id: 'sprzedaz', name: 'Marco', title: 'Sprzedaż', room: 'sala', seed: 'oa3' },
  { id: 'menu', name: 'Giulia', title: 'Menu i ceny', room: 'sala', seed: 'oa2' },
  { id: 'rezerwacje', name: 'Sofia', title: 'Rezerwacje i eventy', room: 'sala', seed: 'oa31' },
  { id: 'goscie', name: 'Luca', title: 'Goście i opinie', room: 'sala', seed: 'oa17' },
  { id: 'marketing', name: 'Chiara', title: 'Marketing', room: 'marketing', seed: 'oa57' },
  { id: 'social', name: 'Nico', title: 'Instagram i Facebook', room: 'marketing', seed: 'oa44' },
  { id: 'ads', name: 'Leo', title: 'Google Ads', room: 'marketing', seed: 'oa43' },
  { id: 'rynek', name: 'Alba', title: 'Rynek i konkurencja', room: 'marketing', seed: 'oa47' },
  { id: 'zakupy', name: 'Paolo', title: 'Zakupy', room: 'finanse', seed: 'oa23' },
  { id: 'foodcost', name: 'Franco', title: 'Food cost i magazyn', room: 'finanse', seed: 'oa21' },
  { id: 'bar', name: 'Enzo', title: 'Bar', room: 'finanse', seed: 'oa27' },
  { id: 'finanse', name: 'Elena', title: 'Finanse i terminy', room: 'finanse', seed: 'oa12' },
  { id: 'kasa', name: 'Gino', title: 'Kasa i rozliczenia', room: 'finanse', seed: 'oa39' },
  { id: 'personel', name: 'Rosa', title: 'Personel', room: 'zespol', seed: 'oa1' },
  { id: 'poczta', name: 'Bianca', title: 'Poczta', room: 'zespol', seed: 'oa38' },
  { id: 'compliance', name: 'Dario', title: 'Sanepid i formalności', room: 'zespol', seed: 'oa33' },
  { id: 'sprzet', name: 'Tino', title: 'Sprzęt i serwis', room: 'zespol', seed: 'oa48' },
];

export const BY_ID: Record<string, Person> = Object.fromEntries(TEAM.map((p) => [p.id, p]));
export const roomOf = (id: RoomId) => ROOMS.find((r) => r.id === id)!;

const cache = new Map<string, string>();
export function avatarUri(p: Person): string {
  if (p.photo) return p.photo;
  const hit = cache.get(p.id);
  if (hit) return hit;
  const tint = roomOf(p.room).tint.replace('#', '');
  const uri = createAvatar(notionists, {
    seed: p.seed,
    backgroundColor: [tint],
    beardProbability: 20,
    glassesProbability: 15,
    bodyIconProbability: 0,
    gestureProbability: 0,
  }).toDataUri();
  cache.set(p.id, uri);
  return uri;
}

export const nameOf = (id?: string) => (id === 'ty' ? 'Ty' : (id && BY_ID[id]?.name) || id || '');

/** Older records name the department instead of the person: map them. */
const LEGACY: Record<string, string> = {
  'Szef': 'szef', 'Sprzedaż': 'sprzedaz', 'Menu i ceny': 'menu', 'Rezerwacje i eventy': 'rezerwacje', 'Goście i opinie': 'goscie',
  'Marketing': 'marketing', 'Zakupy': 'zakupy', 'Food cost i magazyn': 'foodcost', 'Bar': 'bar', 'Finanse i terminy': 'finanse',
  'Personel': 'personel', 'Kasa i rozliczenia': 'kasa', 'Poczta': 'poczta', 'Sanepid i formalności': 'compliance', 'Sprzęt i serwis': 'sprzet',
  'Rynek i konkurencja': 'rynek', 'Google Ads': 'ads', 'Instagram i Facebook': 'social',
};
export function personIdFrom(rec: Record<string, any>): string | undefined {
  if (rec.agentId && BY_ID[rec.agentId]) return rec.agentId;
  const k = rec.agent || rec.who || '';
  if (BY_ID[k]) return k;
  if (LEGACY[k]) return LEGACY[k];
  const byName = TEAM.find((p) => p.name === k);
  return byName?.id;
}
