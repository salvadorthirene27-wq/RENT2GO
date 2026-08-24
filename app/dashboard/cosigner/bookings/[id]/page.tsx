import { BookingDetailWorkspace } from "@/components/booking-detail-workspace";
import { requireUser } from "@/lib/auth";

export default async function CosignerBookingPage({ params }: { params: Promise<{ id: string }> }) { const user = await requireUser(["cosigner"]); const { id } = await params; return <BookingDetailWorkspace bookingId={id} viewer={user} />; }
