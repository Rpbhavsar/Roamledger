export const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN' },
  { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US' },
  { code: 'EUR', symbol: '€', name: 'Euro', locale: 'en-IE' },
  { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', locale: 'ja-JP' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', locale: 'en-AE' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', locale: 'en-AU' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', locale: 'en-CA' },
];

export const CURRENCY_MAP = Object.fromEntries(CURRENCIES.map((c) => [c.code, c]));

export const AVATAR_COLORS = [
  { id: 'pine', bg: '#0F6E56', text: '#FFFFFF', label: 'Emerald' },
  { id: 'terra', bg: '#C85A32', text: '#FFFFFF', label: 'Terracotta' },
  { id: 'cobalt', bg: '#2558B0', text: '#FFFFFF', label: 'Cobalt' },
  { id: 'plum', bg: '#6E3B7B', text: '#FFFFFF', label: 'Plum' },
  { id: 'amber', bg: '#B87216', text: '#FFFFFF', label: 'Ochre' },
  { id: 'slate', bg: '#2C3A47', text: '#FFFFFF', label: 'Slate' },
];

export const TRIP_ACCENTS = [
  { id: 'terra', color: '#C85A32', soft: '#FCEEE8', label: 'Terracotta' },
  { id: 'pine', color: '#0F6E56', soft: '#E6F4EF', label: 'Pine' },
  { id: 'cobalt', color: '#2558B0', soft: '#EBF1FB', label: 'Ocean' },
  { id: 'amber', color: '#B87216', soft: '#FDF4E4', label: 'Desert' },
  { id: 'plum', color: '#6E3B7B', soft: '#F4ECF6', label: 'Dusk' },
];

export const PERSONAL_CATEGORIES = [
  { id: 'dining', label: 'Food & Dining', color: '#C85A32' },
  { id: 'shopping', label: 'Shopping', color: '#6E3B7B' },
  { id: 'transport', label: 'Transport & Commute', color: '#2558B0' },
  { id: 'health', label: 'Health & Wellness', color: '#0F6E56' },
  { id: 'entertainment', label: 'Entertainment', color: '#B87216' },
  { id: 'education', label: 'Learning & Books', color: '#3B6E8C' },
  { id: 'gifts', label: 'Gifts & Treats', color: '#B5486E' },
  { id: 'travel', label: 'Travel', color: '#2558B0' },
  { id: 'accommodation', label: 'Accommodation', color: '#2C3A47' },
  { id: 'healthcare', label: 'Healthcare', color: '#0F6E56' },
  { id: 'bills', label: 'Bills', color: '#3B6E8C' },
  { id: 'personal_other', label: 'Other Personal', color: '#5C6470' },
];

export const GENERAL_CATEGORIES = [
  { id: 'rent', label: 'Rent & Housing', color: '#2C3A47' },
  { id: 'groceries', label: 'Groceries', color: '#0F6E56' },
  { id: 'utilities', label: 'Utilities & Bills', color: '#2558B0' },
  { id: 'subscriptions', label: 'Subscriptions', color: '#6E3B7B' },
  { id: 'internet', label: 'Internet & Mobile', color: '#3B6E8C' },
  { id: 'household', label: 'Household & Supplies', color: '#B87216' },
  { id: 'insurance', label: 'Insurance & Taxes', color: '#8A5236' },
  { id: 'healthcare', label: 'Healthcare', color: '#0F6E56' },
  { id: 'bills', label: 'Bills', color: '#3B6E8C' },
  { id: 'general_other', label: 'Other General', color: '#5C6470' },
];

export const TRIP_CATEGORIES = [
  { id: 'stay', label: 'Stay & Hotels', color: '#2558B0' },
  { id: 'flights', label: 'Flights & Transit', color: '#2C3A47' },
  { id: 'trip_food', label: 'Food & Cafes', color: '#C85A32' },
  { id: 'activities', label: 'Activities & Entry', color: '#0F6E56' },
  { id: 'local_travel', label: 'Cabs & Local Travel', color: '#B87216' },
  { id: 'trip_shopping', label: 'Souvenirs & Gear', color: '#6E3B7B' },
  { id: 'trip_misc', label: 'Misc & Tips', color: '#5C6470' },
];

export const INCOME_CATEGORIES = [
  { id: 'salary', label: 'Salary', color: '#0F6E56' },
  { id: 'freelance', label: 'Freelance', color: '#2558B0' },
  { id: 'refund', label: 'Refund / Reimburse', color: '#3B6E8C' },
  { id: 'gift_in', label: 'Gift / Allowance', color: '#B87216' },
  { id: 'income_other', label: 'Other Income', color: '#5C6470' },
];

export const ALL_CATEGORIES = [
  ...PERSONAL_CATEGORIES,
  ...GENERAL_CATEGORIES,
  ...TRIP_CATEGORIES,
  ...INCOME_CATEGORIES,
];

export const CATEGORY_MAP = Object.fromEntries(ALL_CATEGORIES.map((c) => [c.id, c]));

export const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI' },
  { id: 'card', label: 'Credit / Debit Card' },
  { id: 'cash', label: 'Cash' },
  { id: 'bank', label: 'Bank Transfer' },
  { id: 'wallet', label: 'Digital Wallet' },
];

export const PAYMENT_MAP = Object.fromEntries(PAYMENT_METHODS.map((p) => [p.id, p]));

export const TRIP_STATUSES = [
  { id: 'ongoing', label: 'Ongoing', badgeBg: '#E6F4EF', badgeText: '#0F6E56' },
  { id: 'upcoming', label: 'Upcoming', badgeBg: '#EBF1FB', badgeText: '#2558B0' },
  { id: 'completed', label: 'Completed', badgeBg: '#F1EFE9', badgeText: '#5C6470' },
];

export const TRIP_STATUS_MAP = {
  ...Object.fromEntries(TRIP_STATUSES.map((s) => [s.id, s])),
  active: { id: 'ongoing', label: 'Ongoing', badgeBg: '#E6F4EF', badgeText: '#0F6E56' },
  planning: { id: 'upcoming', label: 'Upcoming', badgeBg: '#EBF1FB', badgeText: '#2558B0' },
};

export function getTripDisplayStatus(trip) {
  if (!trip) return 'upcoming';
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  if (trip.endDate && trip.endDate < todayKey) return 'completed';
  if (trip.startDate && trip.startDate > todayKey) return 'upcoming';
  if (trip.startDate || trip.endDate) return 'ongoing';
  if (trip.status === 'completed') return 'completed';
  if (trip.status === 'planning' || trip.status === 'upcoming') return 'upcoming';
  return 'ongoing';
}

export function getCategoriesForScope(scope) {
  if (scope === 'personal') return PERSONAL_CATEGORIES;
  if (scope === 'general') return GENERAL_CATEGORIES;
  if (scope === 'trip') return TRIP_CATEGORIES;
  if (scope === 'income') return INCOME_CATEGORIES;
  return ALL_CATEGORIES;
}

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
