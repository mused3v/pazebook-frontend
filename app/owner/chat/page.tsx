import { redirect } from "next/navigation";

/* The chat moved into the floating gomostha ai overlay (2026-12-03) —
   there is no separate Chat page any more. Old bookmarks land on the
   dashboard, where the overlay button rides. */
export default function OwnerChatPage() {
  redirect("/owner");
}
