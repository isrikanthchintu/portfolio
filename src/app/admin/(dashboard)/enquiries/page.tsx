import type { Metadata } from "next";
import { ContactsManager } from "@/components/admin/ContactsManager";

export const metadata: Metadata = { title: "Enquiries" };

export default function AdminEnquiriesPage() {
  return <ContactsManager />;
}
