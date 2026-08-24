import { rentalDays } from "@/lib/booking-rules";

type UtilizationBooking = { startDate: string; endDate: string; status: string };

export function calculateFleetUtilization(rows: UtilizationBooking[], vehicleCount: number, windowDays = 90, asOf = new Date()) {
  const end = new Date(Date.UTC(asOf.getUTCFullYear(), asOf.getUTCMonth(), asOf.getUTCDate()));
  const start = new Date(end); start.setUTCDate(start.getUTCDate() - (windowDays - 1));
  const startText = start.toISOString().slice(0, 10); const endText = end.toISOString().slice(0, 10);
  const bookedDays = rows
    .filter((row) => !["cancelled", "rejected", "draft"].includes(row.status) && row.endDate >= startText && row.startDate <= endText)
    .reduce((sum, row) => sum + rentalDays(row.startDate < startText ? startText : row.startDate, row.endDate > endText ? endText : row.endDate), 0);
  const availableDays = Math.max(0, vehicleCount) * windowDays;
  return { bookedDays, availableDays, percent: availableDays ? Math.min(100, Math.round(bookedDays / availableDays * 100)) : 0, windowStart: startText, windowEnd: endText };
}
