import { trpc } from "@/lib/trpc";
import { CABINET, SERVICES, openingHoursLines } from "@shared/booking";

/** Built-in values, used until the live configuration arrives (and if the request fails). */
const FALLBACK = {
  contact: {
    phone: CABINET.phone, whatsapp: CABINET.whatsapp, email: CABINET.email,
    streetAddress: CABINET.streetAddress, mapsUrl: CABINET.mapsUrl, showHours: CABINET.showHours,
  },
  whatsapp: CABINET.whatsapp,
  horizonDays: CABINET.horizonDays,
  services: SERVICES.map(s => ({ ...s, active: true })),
  hoursLines: CABINET.showHours ? openingHoursLines() : [],
};

/** Contact details, bookable services and opening hours as set from the dashboard. */
export function useSiteConfig() {
  const q = trpc.booking.config.useQuery(undefined, { staleTime: 60_000, retry: 1 });
  return q.data ?? FALLBACK;
}
