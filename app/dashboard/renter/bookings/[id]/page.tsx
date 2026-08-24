import { BookingDetailWorkspace } from "@/components/booking-detail-workspace";
import { requireUser } from "@/lib/auth";

export default async function RenterBookingPage({ params }: { params: Promise<{ id: string }> }) { const user = await requireUser(["renter"]); const { id } = await params; return <BookingDetailWorkspace bookingId={id} viewer={user} />; }
