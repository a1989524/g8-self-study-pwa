export type AppIconName =
  // 7 subjects
  | 'subj-bio'
  | 'subj-geo'
  | 'subj-history'
  | 'subj-physics'
  | 'subj-english'
  | 'subj-chinese'
  | 'subj-math'
  // 12 economy & quest navigation
  | 'coin'
  | 'star'
  | 'gacha'
  | 'chest'
  | 'boss-shield'
  | 'flame'
  | 'trophy'
  | 'celebrate'
  | 'map'
  | 'cabin'
  | 'lock'
  | 'lightning'
  // 19 micro-lesson & status indicators
  | 'open-book'
  | 'bulb'
  | 'traffic-light'
  | 'magnifier'
  | 'flask'
  | 'speaker'
  | 'pencil'
  | 'pin'
  | 'sparkle'
  | 'hourglass'
  | 'eye-rest'
  | 'think'
  | 'pointer'
  | 'calendar'
  | 'ruler'
  | 'check'
  | 'cross'
  | 'warn'
  | 'play'
  // 6 milestone badges
  | 'badge-first'
  | 'badge-streak3'
  | 'badge-station'
  | 'badge-revenge'
  | 'badge-boss'
  | 'badge-chest';

export const ICON_PATHS: Record<AppIconName, string> = {
  'subj-bio': './art/icons/subj-bio.webp',
  'subj-geo': './art/icons/subj-geo.webp',
  'subj-history': './art/icons/subj-history.webp',
  'subj-physics': './art/icons/subj-physics.webp',
  'subj-english': './art/icons/subj-english.webp',
  'subj-chinese': './art/icons/subj-chinese.webp',
  'subj-math': './art/icons/subj-math.webp',
  coin: './art/icons/coin.webp',
  star: './art/icons/star.webp',
  gacha: './art/icons/gacha.webp',
  chest: './art/icons/chest.webp',
  'boss-shield': './art/icons/boss-shield.webp',
  flame: './art/icons/flame.webp',
  trophy: './art/icons/trophy.webp',
  celebrate: './art/icons/celebrate.webp',
  map: './art/icons/map.webp',
  cabin: './art/icons/cabin.webp',
  lock: './art/icons/lock.webp',
  lightning: './art/icons/lightning.webp',
  'open-book': './art/icons/open-book.webp',
  bulb: './art/icons/bulb.webp',
  'traffic-light': './art/icons/traffic-light.webp',
  magnifier: './art/icons/magnifier.webp',
  flask: './art/icons/flask.webp',
  speaker: './art/icons/speaker.webp',
  pencil: './art/icons/pencil.webp',
  pin: './art/icons/pin.webp',
  sparkle: './art/icons/sparkle.webp',
  hourglass: './art/icons/hourglass.webp',
  'eye-rest': './art/icons/eye-rest.webp',
  think: './art/icons/think.webp',
  pointer: './art/icons/pointer.webp',
  calendar: './art/icons/calendar.webp',
  ruler: './art/icons/ruler.webp',
  check: './art/icons/check.webp',
  cross: './art/icons/cross.webp',
  warn: './art/icons/warn.webp',
  play: './art/icons/play.webp',
  'badge-first': './art/badges/badge-first.webp',
  'badge-streak3': './art/badges/badge-streak3.webp',
  'badge-station': './art/badges/badge-station.webp',
  'badge-revenge': './art/badges/badge-revenge.webp',
  'badge-boss': './art/badges/badge-boss.webp',
  'badge-chest': './art/badges/badge-chest.webp',
};

export const MASCOT_PATHS = {
  wave: './art/mascot/dango-wave.webp',
  base: './art/mascot/dango-cabin-base.webp',
  cheer: './art/mascot/dango-cheer.webp',
  think: './art/mascot/dango-think.webp',
  rest: './art/mascot/dango-rest.webp',
} as const;

export type MascotMood = keyof typeof MASCOT_PATHS;
