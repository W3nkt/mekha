import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import QRCode from "qrcode";
import { Check, Download, ShieldCheck, X } from "lucide-react";

type VerifiedBadgeProps = { shopName: string; verifiedAt: string; profileUrl: string };
const SIZE = 1200;

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

const formatVerifiedDate = (value: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Vientiane",
  }).format(new Date(value)).replaceAll("/", "-");

export function VerifiedSealMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" role="img" aria-label="Mekha verified seller">
      <circle cx="50" cy="50" r="48" fill="#173c35" />
      <circle cx="50" cy="50" r="41" fill="#d7a928" />
      <circle cx="50" cy="50" r="36" fill="#fffef9" />
      <path d="M50 22 67 29v14c0 14-7 25-17 31-10-6-17-17-17-31V29z" fill="#173c35" />
      <path d="m41 43 6 6 12-14" fill="none" stroke="#f6c94b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <text x="50" y="84" textAnchor="middle" fill="#173c35" fontFamily="Arial, sans-serif" fontSize="8" fontWeight="800" letterSpacing="1">MEKHA</text>
    </svg>
  );
}

export function VerifiedBadgeTrigger(props: VerifiedBadgeProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", close);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", close);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <>
      <button
        className="verified-name-check"
        type="button"
        aria-label={`View Mekha verification badge for ${props.shopName}`}
        title="View verified badge"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen(true);
        }}
      >
        <Check aria-hidden="true" />
      </button>
      {open && createPortal(
        <div className="verified-badge-modal" role="presentation" onMouseDown={() => setOpen(false)}>
          <section
            className="verified-badge-modal__dialog"
            role="dialog"
            aria-modal="true"
            aria-label={`Verified badge for ${props.shopName}`}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button autoFocus className="verified-badge-modal__close" type="button" aria-label="Close badge" onClick={() => setOpen(false)}>
              <X aria-hidden="true" />
            </button>
            <VerifiedBadge {...props} />
          </section>
        </div>,
        document.body,
      )}
    </>
  );
}

export function VerifiedBadge({ shopName, verifiedAt, profileUrl }: VerifiedBadgeProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const pathId = useId().replaceAll(":", "");
  const [qrCode, setQrCode] = useState("");
  const [hash, setHash] = useState("");
  const date = formatVerifiedDate(verifiedAt);

  useEffect(() => {
    let active = true;
    void Promise.all([
      QRCode.toDataURL(profileUrl, {
        width: 360, margin: 2, errorCorrectionLevel: "H",
        color: { dark: "#173c35", light: "#ffffff" },
      }),
      sha256(`Verified by Mekha - ${shopName} - ${date}`),
    ]).then(([qr, digest]) => {
      if (active) { setQrCode(qr); setHash(digest); }
    });
    return () => { active = false; };
  }, [date, profileUrl, shopName]);

  const download = () => {
    const svg = svgRef.current;
    if (!svg || !qrCode || !hash) return;
    const url = URL.createObjectURL(new Blob(
      [new XMLSerializer().serializeToString(svg)],
      { type: "image/svg+xml;charset=utf-8" },
    ));
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = SIZE; canvas.height = SIZE;
      canvas.getContext("2d")?.drawImage(image, 0, 0, SIZE, SIZE);
      URL.revokeObjectURL(url);
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      const slug = shopName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      link.download = `mekha-verified-${slug || "shop"}.png`;
      link.click();
    };
    image.src = url;
  };

  return (
    <div className="verified-badge-tool">
      <div className="verified-badge-preview">
        <svg ref={svgRef} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img"
          aria-label={`Mekha verified badge for ${shopName}, verified ${date}`}
          xmlns="http://www.w3.org/2000/svg" xmlnsXlink="http://www.w3.org/1999/xlink">
          <defs>
            <path id={`${pathId}-hash`} d="M 190 600 A 410 410 0 0 1 1010 600" />
            <path id={`${pathId}-shop`} d="M 205 660 A 405 405 0 0 0 995 660" />
            <linearGradient id={`${pathId}-face`} x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#fffef9" /><stop offset="1" stopColor="#eaf0e8" />
            </linearGradient>
            <filter id={`${pathId}-shadow`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="20" stdDeviation="22" floodColor="#102d27" floodOpacity=".22" />
            </filter>
          </defs>
          <g filter={`url(#${pathId}-shadow)`}>
            <circle cx="600" cy="600" r="548" fill="#173c35" />
            <circle cx="600" cy="600" r="506" fill="#d7a928" />
            <circle cx="600" cy="600" r="482" fill={`url(#${pathId}-face)`} />
            <circle cx="600" cy="600" r="438" fill="none" stroke="#326957" strokeWidth="8" />
            <circle cx="600" cy="600" r="300" fill="#fff" stroke="#d7a928" strokeWidth="7" />
          </g>
          <text fill="#245846" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fontSize="25" letterSpacing="2.2">
            <textPath xlinkHref={`#${pathId}-hash`} startOffset="50%" textAnchor="middle">
              {hash || "Generating secure verification fingerprint…"}
            </textPath>
          </text>
          <g transform="translate(600 270)" textAnchor="middle">
            <path d="M0-76 65-50v55c0 52-27 92-65 115-38-23-65-63-65-115v-55z" fill="#173c35" />
            <path d="m-28 1 20 20 39-45" fill="none" stroke="#f6c94b" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
            <text y="166" fill="#173c35" fontFamily="Arial, sans-serif" fontSize="62" fontWeight="800" letterSpacing="5">VERIFIED</text>
            <text y="211" fill="#49806c" fontFamily="Arial, sans-serif" fontSize="26" fontWeight="700" letterSpacing="7">BY MEKHA</text>
          </g>
          {qrCode && <image href={qrCode} x="455" y="470" width="290" height="290" />}
          <text x="600" y="805" textAnchor="middle" fill="#5c6c64" fontFamily="Arial, sans-serif" fontSize="25" fontWeight="700" letterSpacing="3">DATE VERIFIED</text>
          <text x="600" y="850" textAnchor="middle" fill="#173c35" fontFamily="Arial, sans-serif" fontSize="38" fontWeight="800">{date}</text>
          <text fill="#173c35" fontFamily="Arial, sans-serif" fontSize={shopName.length > 34 ? "41" : "49"} fontWeight="800" letterSpacing="2">
            <textPath xlinkHref={`#${pathId}-shop`} startOffset="50%" textAnchor="middle">{shopName}</textPath>
          </text>
          <circle cx="600" cy="1085" r="6" fill="#d7a928" />
        </svg>
      </div>
      <div className="verified-badge-details">
        <span><ShieldCheck size={18} /> Cryptographically linked to this E-Trust profile</span>
        <code title={hash}>{hash || "Generating SHA-256…"}</code>
        <button className="mk-button mk-button--primary" type="button" onClick={download} disabled={!qrCode || !hash}>
          <Download size={17} /> Download verified badge
        </button>
      </div>
    </div>
  );
}
