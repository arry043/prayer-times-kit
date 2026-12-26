// ---------------------------------------------------------------------------
// prayer-times-kit — Core Types
// ---------------------------------------------------------------------------

/** Geographic coordinates with optional elevation */
export interface Coordinates {
  latitude: number;
  longitude: number;
  /**
   * Height in meters above the surrounding horizon, NOT above sea level.
   * Moves sunrise earlier and sunset later. A city on a high plateau sees a
   * level horizon, so leave this out there.
   */
  elevation?: number;
}

/** Prayer name identifiers */
export type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'sunset' | 'maghrib' | 'isha';

/** Individual prayer time result */
export interface PrayerTime {
  name: PrayerName;
  time: Date;
}

/** All prayer times for a single day */
export interface PrayerTimesResult {
  date: Date;
  coordinates: Coordinates;
  method: CalculationMethodName;

  /** null when it cannot be worked out here */
  fajr: Date | null;
  sunrise: Date;
  dhuhr: Date;
  /** null when the sun is too low for an Asr between Dhuhr and Maghrib */
  asr: Date | null;
  sunset: Date;
  maghrib: Date;
  /** null when it cannot be worked out here */
  isha: Date | null;

  /**
   * The times that are estimates, and by which rule. A time that is not listed
   * and not null was worked out from the sun at this place. Empty on a normal day.
   */
  estimated: Partial<Record<PrayerName, EstimateRule>>;

  /** Get the current prayer based on a given time (defaults to now) */
  currentPrayer(date?: Date): PrayerName | 'none';

  /** Get the next prayer based on a given time (defaults to now). Never 'sunrise'. */
  nextPrayer(date?: Date): PrayerName | 'none';

  /** Get the time for a specific prayer, or null if it cannot be worked out */
  timeForPrayer(prayer: PrayerName): Date | null;
}

/** Madhab for Asr calculation */
export type Madhab = 'shafi' | 'hanafi';

/** High latitude rule for Fajr/Isha at extreme latitudes */
export type HighLatitudeRule = 'middle-of-the-night' | 'seventh-of-the-night' | 'twilight-angle';

/**
 * Why a time is an estimate.
 * - The three night rules: the twilight angle was not reached, or came too far
 *   from sunrise or sunset, so a share of the night was used.
 * - 'season-adjusted-twilight': the Moonsighting Committee season table, used
 *   where the twilight angle is never reached.
 * - 'latitude-45': the sun does not rise or set at this place, so the whole day
 *   is that of latitude 45 on the same longitude and hemisphere.
 */
export type EstimateRule = HighLatitudeRule | 'season-adjusted-twilight' | 'latitude-45';

/** What happens where the sun does not rise or set */
export type PolarCircleResolution = 'latitude-45';

/** How to round calculated minutes */
export type Rounding = 'nearest' | 'up' | 'none';

/** Shafaq type for MoonsightingCommittee Isha */
export type Shafaq = 'general' | 'ahmer' | 'abyad';

/**
 * All supported calculation methods.
 * 27 presets, plus 'Custom'.
 */
export type CalculationMethodName =
  // Original adhan-js methods (12)
  | 'MuslimWorldLeague'
  | 'Egyptian'
  | 'Karachi'
  | 'UmmAlQura'
  | 'Dubai'
  | 'MoonsightingCommittee'
  | 'NorthAmerica'
  | 'Kuwait'
  | 'Qatar'
  | 'Singapore'
  | 'Tehran'
  | 'Turkey'
  // Additional methods (12+)
  | 'JAKIM'            // Malaysia (Jabatan Kemajuan Islam Malaysia)
  | 'Kementerian'      // Indonesia (Kementerian Agama)
  | 'UOIF'             // France (Union des Organisations Islamiques de France)
  | 'France15'         // France — 15 degree angle
  | 'France18'         // France — 18 degree angle
  | 'Algeria'          // Algerian Ministry of Religious Affairs
  | 'Tunisia'          // Tunisian Ministry of Religious Affairs
  | 'Morocco'          // Moroccan Ministry of Habous and Islamic Affairs
  | 'Russia'           // Spiritual Administration of Muslims of Russia
  | 'Gulf'             // Gulf region (19.5° Fajr, 90min Isha)
  | 'Jordan'           // Jordan Ministry of Awqaf
  | 'Oman'             // Oman Ministry of Awqaf
  | 'UAE'              // UAE General Authority of Islamic Affairs
  | 'UmmAlQuraRamadan'  // Umm Al-Qura with Ramadan Isha (120min)
  | 'ShiaIthnaAshari'  // Shia Ithna-Ashari (Leva Institute, Qum)
  | 'Custom';          // User-defined angles

/** Minute adjustments per prayer */
export interface PrayerAdjustments {
  fajr?: number;
  sunrise?: number;
  dhuhr?: number;
  asr?: number;
  sunset?: number;
  maghrib?: number;
  isha?: number;
}

/** Full calculation parameters */
export interface CalculationParameters {
  method: CalculationMethodName;
  fajrAngle: number;
  ishaAngle: number;
  ishaInterval: number;      // minutes after maghrib (0 = use angle)
  maghribAngle: number;      // 0 = sunset

  madhab: Madhab;
  highLatitudeRule: HighLatitudeRule;
  polarCircleResolution: PolarCircleResolution;
  rounding: Rounding;
  shafaq: Shafaq;

  /** User minute adjustments added on top of method defaults */
  adjustments: Required<PrayerAdjustments>;
  /** Method-specific minute adjustments (set automatically) */
  methodAdjustments: Required<PrayerAdjustments>;
}

// ---------------------------------------------------------------------------
// Hijri Types
// ---------------------------------------------------------------------------

export interface HijriDate {
  year: number;
  month: number;
  day: number;
  monthName: string;
  monthNameArabic: string;
}

export interface IslamicEvent {
  name: string;
  nameArabic: string;
  hijriMonth: number;
  hijriDay: number;
  description: string;
}

// ---------------------------------------------------------------------------
// Extended time types
// ---------------------------------------------------------------------------

/** Night portions, sunset to the next Fajr. null when that Fajr is null. */
export interface SunnahTimes {
  middleOfTheNight: Date | null;
  lastThirdOfTheNight: Date | null;
  tahajjudStart: Date | null;
}

/** Makruh (forbidden/disliked) prayer periods */
export interface MakruhTimes {
  /** null when Fajr is null */
  afterFajr: { start: Date; end: Date } | null;
  sunrise: { start: Date; end: Date };
  zenith: { start: Date; end: Date };
  /** null when Asr is null */
  afterAsr: { start: Date; end: Date } | null;
  sunset: { start: Date; end: Date };
}

/** Duha/Ishraq prayer window */
export interface DuhaTimes {
  ishraqStart: Date;   // ~15-20 min after sunrise
  duhaEnd: Date;       // ~10-15 min before Dhuhr
}

/** Fasting times */
export interface FastingTimes {
  /** The fast is counted from Fajr. null when Fajr cannot be worked out. */
  fajr: Date | null;
  /** An optional caution margin before Fajr. null unless asked for. */
  imsak: Date | null;
  /** Maghrib time */
  iftar: Date;
  /** Set when a time is an estimate, and by which rule */
  estimated: { fajr?: EstimateRule; iftar?: EstimateRule };
}

/** Jumu'ah information */
export interface JumuahInfo {
  isFriday: boolean;
  label: string;
  labelArabic: string;
}
