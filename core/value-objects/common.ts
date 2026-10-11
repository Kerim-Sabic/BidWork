/**
 * Core Value Objects - Immutable primitives
 * Maximum file length: 200 lines
 */

// ============================================================================
// Branded Types for Type Safety
// ============================================================================

export type UUID = string & { readonly __brand: 'UUID' };
export type Timestamp = Date & { readonly __brand: 'Timestamp' };
export type Duration = number & { readonly __brand: 'Duration' }; // milliseconds
export type Money = number & { readonly __brand: 'Money' }; // cents

// ============================================================================
// Value Object Constructors
// ============================================================================

export const createUUID = (value: string): UUID => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(value)) {
    throw new Error(`Invalid UUID format: ${value}`);
  }
  return value as UUID;
};

export const createTimestamp = (value: Date | string | number): Timestamp => {
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) {
    throw new Error(`Invalid timestamp: ${String(value)}`);
  }
  return date as Timestamp;
};

export const createDuration = (milliseconds: number): Duration => {
  if (milliseconds < 0) {
    throw new Error(`Duration cannot be negative: ${milliseconds}`);
  }
  return milliseconds as Duration;
};

export const createMoney = (cents: number): Money => {
  if (!Number.isInteger(cents)) {
    throw new Error(`Money must be integer cents: ${cents}`);
  }
  if (cents < 0) {
    throw new Error(`Money cannot be negative: ${cents}`);
  }
  return cents as Money;
};

// ============================================================================
// Helper Functions
// ============================================================================

export const formatMoney = (money: Money): string => {
  const dollars = money / 100;
  return `$${dollars.toFixed(2)}`;
};

export const parseMoney = (dollarString: string): Money => {
  const cleaned = dollarString.replace(/[$,]/g, '');
  const dollars = parseFloat(cleaned);
  if (isNaN(dollars)) {
    throw new Error(`Invalid money format: ${dollarString}`);
  }
  return createMoney(Math.round(dollars * 100));
};

export const addMoney = (a: Money, b: Money): Money => {
  return createMoney(a + b);
};

export const subtractMoney = (a: Money, b: Money): Money => {
  return createMoney(Math.max(0, a - b));
};

export const multiplyMoney = (money: Money, factor: number): Money => {
  return createMoney(Math.round(money * factor));
};

export const formatDuration = (duration: Duration): string => {
  const seconds = Math.floor(duration / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  }
  return `${seconds}s`;
};

// ============================================================================
// Geographic Value Objects
// ============================================================================

export interface GeoPoint {
  readonly latitude: number;
  readonly longitude: number;
}

export const createGeoPoint = (lat: number, lng: number): GeoPoint => {
  if (lat < -90 || lat > 90) {
    throw new Error(`Invalid latitude: ${lat}`);
  }
  if (lng < -180 || lng > 180) {
    throw new Error(`Invalid longitude: ${lng}`);
  }
  return { latitude: lat, longitude: lng };
};

export interface Location {
  readonly city: string;
  readonly region: string;
  readonly coordinates: GeoPoint;
}

export const createLocation = (
  city: string,
  region: string,
  coordinates: GeoPoint
): Location => {
  if (city.trim().length === 0) {
    throw new Error('City cannot be empty');
  }
  if (region.trim().length === 0) {
    throw new Error('Region cannot be empty');
  }
  return { city: city.trim(), region: region.trim(), coordinates };
};

// ============================================================================
// Date Range Value Object
// ============================================================================

export interface DateRange {
  readonly start: Date;
  readonly end: Date;
}

export const createDateRange = (start: Date, end: Date): DateRange => {
  if (start >= end) {
    throw new Error('Start date must be before end date');
  }
  return { start, end };
};

export const isDateInRange = (date: Date, range: DateRange): boolean => {
  return date >= range.start && date <= range.end;
};

// ============================================================================
// Phone Number Value Object
// ============================================================================

export type PhoneNumber = string & { readonly __brand: 'PhoneNumber' };

export const createPhoneNumber = (value: string): PhoneNumber => {
  // Basic E.164 format validation (international format)
  const cleaned = value.replace(/[\s\-\(\)]/g, '');
  const e164Regex = /^\+[1-9]\d{1,14}$/;

  if (!e164Regex.test(cleaned)) {
    throw new Error(`Invalid phone number format: ${value}`);
  }

  return cleaned as PhoneNumber;
};
