import { DashboardShell } from "@/components/dashboard-shell";
import { VehicleSubmissionForm } from "@/components/vehicle-submission-form";
import { requireUser } from "@/lib/auth";
export default async function NewVehiclePage() { await requireUser(["cosigner"]); return <DashboardShell eyebrow="Cosigner" title="Submit a fleet unit" description="Accurate details support a faster VSME inspection and ownership review."><div className="content-narrow"><VehicleSubmissionForm /></div></DashboardShell>; }
