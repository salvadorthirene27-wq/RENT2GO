export type DriverSchedule = { bookingId: string; startDate: string; endDate: string; status: string };

export function schedulesOverlap(left: Pick<DriverSchedule, "startDate" | "endDate">, right: Pick<DriverSchedule, "startDate" | "endDate">) {
  return left.startDate <= right.endDate && left.endDate >= right.startDate;
}

export function findDriverConflict(candidate: Pick<DriverSchedule, "bookingId" | "startDate" | "endDate">, schedules: DriverSchedule[]) {
  return schedules.find((schedule) => schedule.bookingId !== candidate.bookingId && !["cancelled", "rejected", "completed"].includes(schedule.status) && schedulesOverlap(candidate, schedule));
}

\n