const PARIS_DATE_FORMAT = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' });
const PARIS_OFFSET_FORMAT = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Paris', timeZoneName: 'longOffset' });

export const parisDateString = (date: Date): string => PARIS_DATE_FORMAT.format(date);

const parisOffsetMs = (instant: number): number => {
  const value = PARIS_OFFSET_FORMAT.formatToParts(instant).find((part) => part.type === 'timeZoneName')!.value;
  const [, hours, minutes] = /GMT\+(\d{2}):(\d{2})/.exec(value)!;

  return (Number(hours) * 60 + Number(minutes)) * 60_000;
};

export const parisStartOfDay = (date: string): number => {
  const utcMidnight = Date.parse(`${date}T00:00:00Z`);
  const guess = utcMidnight - parisOffsetMs(utcMidnight);

  return utcMidnight - parisOffsetMs(guess);
};
