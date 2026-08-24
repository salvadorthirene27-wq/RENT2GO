import { BookingDetailWorkspace } from "@/components/booking-detail-workspace";
import { requireUser } from "@/lib/auth";

export default async function AdminBookingPage({ params }: { params: Promise<{ id: string }> }) { const user = await requireUser(["admin", "super_admin"]); const { id } = await params; return <BookingDetailWorkspace bookingId={id} viewer={user} />; }
