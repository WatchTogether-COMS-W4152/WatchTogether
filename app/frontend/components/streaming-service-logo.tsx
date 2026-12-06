import { useState } from "react";

const SERVICE_LOGOS: Record<string, string> = {
  Netflix: "netflix",
  "Amazon Prime Video": "amazon-prime-video",
  "Disney Plus": "disney-plus",
  Hulu: "hulu",
  Max: "max",
  "Apple TV Plus": "apple-tv-plus",
  Peacock: "peacock",
  "Paramount Plus": "paramount-plus",
  Crunchyroll: "crunchyroll",
};

export default function StreamingServiceLogo({
  name,
  src,
  small = false,
}: {
  name: string;
  src?: string;
  small?: boolean;
}) {
  const [failedSource, setFailedSource] = useState<string>();
  const slug = Object.hasOwn(SERVICE_LOGOS, name) ? SERVICE_LOGOS[name] : undefined;
  const source = src ?? (slug ? `/streaming-logos/${slug}.png` : undefined);
  const className = `service-logo${small ? " is-small" : ""}`;

  if (!source || source === failedSource) {
    return (
      <span className={`${className} is-placeholder`} aria-hidden="true">
        {name.trim().charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      className={className}
      src={source}
      alt=""
      aria-hidden="true"
      width={small ? 24 : 32}
      height={small ? 24 : 32}
      decoding="async"
      onError={() => setFailedSource(source)}
    />
  );
}
