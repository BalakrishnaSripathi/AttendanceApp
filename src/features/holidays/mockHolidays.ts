// ⚠️ MOCK DATA — there is no holidays API in the LMS backend yet.
// Replace getHolidays() with a real request once an endpoint exists; nothing else
// in the app needs to change. Screens show a "Sample data" notice while this is used.

export type Holiday = { date: string; name: string };

export const HOLIDAYS_ARE_MOCK = true;

const MOCK_HOLIDAYS: Holiday[] = [
  { date: '2026-01-01', name: "New Year's Day" },
  { date: '2026-01-26', name: 'Republic Day' },
  { date: '2026-08-15', name: 'Independence Day' },
  { date: '2026-10-02', name: 'Gandhi Jayanti' },
  { date: '2026-12-25', name: 'Christmas' },
  { date: '2027-01-01', name: "New Year's Day" },
  { date: '2027-01-26', name: 'Republic Day' },
];

export async function getHolidays(): Promise<Holiday[]> {
  return MOCK_HOLIDAYS;
}
