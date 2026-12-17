const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const compactNumber = (value: number) => compact.format(value);
export const formatDate = (iso: string) => date.format(new Date(iso));
