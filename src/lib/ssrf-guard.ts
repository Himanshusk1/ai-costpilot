import dns from "dns/promises";
import net from "net";

export function isPrivateOrBlockedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase();

  // Strip IPv6-mapped IPv4 prefix (::ffff:127.0.0.1)
  if (clean.startsWith("::ffff:")) {
    return isPrivateOrBlockedIp(clean.slice(7));
  }

  const version = net.isIP(clean);
  if (version === 4) {
    const octets = clean.split(".").map(Number);
    if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = octets;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8 (RFC1918)
    if (a === 127) return true; // 127.0.0.0/8 (loopback)
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local & cloud metadata!)
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 (RFC1918)
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 (RFC1918)
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (version === 6) {
    if (clean === "::1" || clean === "::" || clean === "0:0:0:0:0:0:0:1") return true;
    if (clean.startsWith("fc") || clean.startsWith("fd")) return true; // ULA fc00::/7
    if (clean.startsWith("fe80:")) return true; // link-local fe80::/10
    if (clean.startsWith("ff")) return true; // multicast
    return false;
  }

  return true; // unknown format -> block
}

export function validateUrlSyntax(rawUrl: string): {
  ok: true;
  url: URL;
} | {
  ok: false;
  reason: string;
} {
  let trimmed = rawUrl.trim();
  if (!trimmed) return { ok: false, reason: "Please enter a website URL." };
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
    if (!/^https?:\/\//i.test(trimmed)) {
      return { ok: false, reason: "Only http:// and https:// URLs are allowed." };
    }
  } else {
    trimmed = `https://${trimmed}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: "Invalid URL format." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, reason: "Only http:// and https:// URLs are allowed." };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: "URLs containing credentials are blocked." };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "metadata.google.internal"
  ) {
    return { ok: false, reason: "Scanning internal or localhost addresses is blocked." };
  }

  if (net.isIP(host) && isPrivateOrBlockedIp(host)) {
    return { ok: false, reason: "Scanning private, loopback, or metadata IP addresses is blocked." };
  }

  return { ok: true, url: parsed };
}

export async function validateSafePublicUrl(rawUrl: string): Promise<
  | { ok: true; url: URL; resolvedIps: string[] }
  | { ok: false; reason: string }
> {
  const syntax = validateUrlSyntax(rawUrl);
  if (!syntax.ok) return syntax;

  const host = syntax.url.hostname;
  if (net.isIP(host)) {
    if (isPrivateOrBlockedIp(host)) {
      return { ok: false, reason: "Target IP address is private or reserved." };
    }
    return { ok: true, url: syntax.url, resolvedIps: [host] };
  }

  try {
    const records = await dns.lookup(host, { all: true, verbatim: true });
    if (records.length === 0) {
      return { ok: false, reason: "Domain could not be resolved." };
    }
    for (const rec of records) {
      if (isPrivateOrBlockedIp(rec.address)) {
        return {
          ok: false,
          reason: "Target domain resolves to a private, loopback, or metadata IP address (blocked for SSRF safety).",
        };
      }
    }
    return {
      ok: true,
      url: syntax.url,
      resolvedIps: records.map((r) => r.address),
    };
  } catch {
    return { ok: false, reason: "Could not resolve domain DNS record." };
  }
}
