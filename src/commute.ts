// Sample points only. Sources and precision are documented in docs/guides/database.md.
export const places = [
  {
    id: 'mall-of-asia',
    latitude: 14.535,
    longitude: 120.98194,
    name: 'SM Mall of Asia',
    area: 'Pasay City',
  },
  {
    id: 'ayala-mrt',
    latitude: 14.54894,
    longitude: 121.02767,
    name: 'Ayala MRT Station',
    area: 'Makati City',
  },
  {
    id: 'up-diliman',
    latitude: 14.65493,
    longitude: 121.06485,
    name: 'UP Diliman',
    area: 'Quezon City',
  },
  {
    id: 'rizal-park',
    latitude: 14.5825,
    longitude: 120.97833,
    name: 'Rizal Park',
    area: 'Ermita, Manila',
  },
  {
    id: 'araneta-city',
    latitude: 14.6207,
    longitude: 121.0532,
    name: 'Araneta City',
    area: 'Cubao, Quezon City',
  },
  {
    id: 'bonifacio-high-street',
    latitude: 14.55056,
    longitude: 121.05139,
    name: 'Bonifacio High Street',
    area: 'BGC, Taguig',
  },
  {
    id: 'katipunan-lrt',
    latitude: 14.6311,
    longitude: 121.07296,
    name: 'Katipunan Station',
    area: 'Quezon City',
  },
  {
    id: 'manila-cathedral',
    latitude: 14.59147,
    longitude: 120.97356,
    name: 'Manila Cathedral',
    area: 'Intramuros, Manila',
  },
];
export const slots = ['Home', 'Work', 'School'] as const;
export type Shortcut = (typeof slots)[number];
export type Place = (typeof places)[number] & {
  icon?: Shortcut | 'Heart' | 'Star';
  shortcut?: Shortcut;
};
export type Sound = 'default' | 'chime' | 'pulse';
export type Alarm = {
  sound?: Sound;
  radius: number;
  vibration: boolean;
  repeat: boolean;
};
export const defaults: Alarm = { radius: 500, vibration: true, repeat: false };
export type TripRecord = {
  id?: number;
  place: Place;
  alarm: Alarm;
  status: 'Completed' | 'Cancelled';
  endedAt: number;
};
