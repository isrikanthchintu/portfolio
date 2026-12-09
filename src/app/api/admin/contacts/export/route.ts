import type { NextRequest } from "next/server";
import { EXPORT_BATCH_SIZE, EXPORT_MAX_ROWS, listContacts, parseContactFilters } from "@/lib/server/contactQueries";
import { toCsv } from "@/lib/server/csv";
import { handleRouteError, isPermissionError, requireAdmin } from "@/lib/server/guards";
import { jsonError } from "@/lib/server/http";
import { CONTACT_STATUS_LABELS, type ContactRequest } from "@/types/admin";

const HEADERS = ["ID", "Submitted at (UTC)", "Name", "Email", "Phone", "Subject", "Message", "Status", "Email notification"] as const;

function toRow(contact: ContactRequest): unknown[] {
  return [
    contact.id,
    new Date(contact.created_at).toISOString(),
    contact.name,
    contact.email,
    contact.phone,
    contact.subject,
    contact.message,
    CONTACT_STATUS_LABELS[contact.status] ?? contact.status,
    contact.email_status,
  ];
}

export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (admin instanceof Response) return admin;

    const filters = parseContactFilters(request.nextUrl.searchParams);
    const contacts: ContactRequest[] = [];

    for (let offset = 0; offset < EXPORT_MAX_ROWS; offset += EXPORT_BATCH_SIZE) {
      const { rows } = await listContacts(admin.supabase, filters, EXPORT_BATCH_SIZE, offset);
      contacts.push(...rows);
      if (rows.length < EXPORT_BATCH_SIZE) break;
    }

    const date = new Date().toISOString().slice(0, 10);
    return new Response(toCsv(HEADERS, contacts.map(toRow)), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="contact-requests-${date}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (isPermissionError(error as { code?: string })) {
      return jsonError(403, "forbidden", "This account does not have admin access.");
    }
    return handleRouteError(error, "admin-contacts-export");
  }
}
