import type { LaoAddress } from "@mekha/types";

export function AddressDisplay({ address }: { address: LaoAddress }) {
  const hasCoordinates =
    address.gps_lat !== undefined && address.gps_lng !== undefined;
  const coordinates = hasCoordinates
    ? `${address.gps_lat},${address.gps_lng}`
    : "";
  const directionsUrl = hasCoordinates
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(coordinates)}`
    : "";
  const embedUrl = hasCoordinates
    ? `https://maps.google.com/maps?q=${encodeURIComponent(coordinates)}&z=16&output=embed`
    : "";

  return (
    <address className="mk-address">
      <strong>
        {address.province_name_lo} <span aria-hidden="true">›</span>{" "}
        {address.district_name_lo}
      </strong>
      <span>{address.village_landmark}</span>
      {hasCoordinates && (
        <div className="mk-address__map">
          <iframe
            src={embedUrl}
            title={`Map showing ${address.village_landmark}`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            tabIndex={-1}
          />
          <a
            className="mk-address__map-link"
            href={directionsUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={`Get directions to ${address.village_landmark}`}
          >
            <span className="mk-address__map-action">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M14 4 20 10 14 16M20 10H9a5 5 0 0 0-5 5v5" />
              </svg>
              Directions
            </span>
            <small>{coordinates}</small>
          </a>
        </div>
      )}
    </address>
  );
}
