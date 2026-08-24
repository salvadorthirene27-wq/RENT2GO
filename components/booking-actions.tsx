import Link from "next/link";

export function BookingActions({ bookingId }: { bookingId: string; status?: string }) {
  return <Link className="button button--ghost button--small" href={`/dashboard/admin/bookings/${bookingId}`}>Open booking</Link>;
}
