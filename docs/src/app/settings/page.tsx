import { redirect } from "next/navigation";

/** API credentials are configured locally through the terminal, never in the public web UI. */
export default function SettingsPage() {
  redirect("/");
}
