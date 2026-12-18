import { Navigation } from "lucide-react";
import { googleMapsDirections, wazeNavigate } from "@/lib/sightingRules";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

/**
 * "Want to visit this sighting?" — real links to Google Maps directions and Waze navigation, always to the
 * sighting's own saved coordinates (never the visitor's location). On phones with the apps installed the
 * operating system opens the app; otherwise the service opens in the browser.
 */
export function NavigateToSighting({ coords, approximate, className }: { coords: [number, number]; approximate?: boolean; className?: string }) {
  return (
    <section className={cx("rounded-2xl border border-line bg-white p-3.5", className)} aria-labelledby="visit-sighting">
      <h3 id="visit-sighting" className="flex items-center gap-2 text-[14px] font-semibold text-ink">
        <Navigation className="h-4 w-4 text-terra-600" /> {tx("Want to visit this sighting?")}
      </h3>
      {approximate && <p className="mt-1 text-[12.5px] text-ink-2">{tx("This leads to the general area only, to protect wildlife.")}</p>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <a href={googleMapsDirections(coords)} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-3 text-[13.5px] font-semibold text-ink hover:bg-sand-50">
          <GoogleMapsMark /> {tx("Google Maps")}
        </a>
        <a href={wazeNavigate(coords)} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-3 text-[13.5px] font-semibold text-ink hover:bg-sand-50">
          <WazeMark /> {tx("Waze")}
        </a>
      </div>
      <p className="mt-2 text-[11.5px] text-ink-3" dir="ltr">
        {coords[0].toFixed(5)}, {coords[1].toFixed(5)}
      </p>
    </section>
  );
}

/** Simple generic marks (not the services' logos). */
function GoogleMapsMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z" fill="#c2643f" />
      <circle cx="12" cy="10" r="2.6" fill="#fff" />
    </svg>
  );
}
function WazeMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path d="M4 13a8 7 0 1 1 3.5 5.8L5 20l.6-2.7A6.8 6.8 0 0 1 4 13Z" fill="#4b7b8a" />
      <circle cx="9.5" cy="11.5" r="1.1" fill="#fff" />
      <circle cx="14.5" cy="11.5" r="1.1" fill="#fff" />
    </svg>
  );
}
