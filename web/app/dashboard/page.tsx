import { AppShell } from "@/components/AppShell";
import { DashboardOverview } from "@/components/DashboardOverview";
import { FirstTimeTour } from "@/components/FirstTimeTour";
import type { ProfileRecord } from "@/types/interview";

const emptyProfile = {
  headline: null,
  bio: null,
  target_role: null,
  experience_years: null,
  skills: null,
  location: null,
  avatar_url: null,
} as unknown as ProfileRecord;

export default function DashboardPage() {
  return (
    <AppShell>
      <FirstTimeTour />
      <DashboardOverview profile={emptyProfile} interviews={[]} />
    </AppShell>
  );
}
