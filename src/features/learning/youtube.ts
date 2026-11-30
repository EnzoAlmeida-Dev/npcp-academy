/**
 * Player do YouTube dentro da pagina (D62): so um iframe do dominio sem
 * cookies, sem API do YouTube. Links de outros sites abrem em nova aba.
 */

const ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
  "youtube-nocookie.com",
]);

/** Id do video a partir dos formatos comuns de link; nulo se nao for YouTube. */
export function youtubeVideoId(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    !HOSTS.has(parsed.hostname)
  ) {
    return null;
  }

  let id: string | null = null;
  if (parsed.hostname === "youtu.be") {
    id = parsed.pathname.split("/")[1] ?? null;
  } else if (parsed.pathname === "/watch") {
    id = parsed.searchParams.get("v");
  } else {
    const match = parsed.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/]+)/);
    id = match?.[1] ?? null;
  }
  return id && ID_PATTERN.test(id) ? id : null;
}

/** Inicio do video em segundos (t=90, t=1m30s ou start=90). */
function startSeconds(url: string): number | null {
  const params = new URL(url).searchParams;
  const raw = params.get("t") ?? params.get("start");
  if (!raw) {
    return null;
  }
  if (/^\d+$/.test(raw)) {
    return Number(raw);
  }
  const match = raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!match || !match[0]) {
    return null;
  }
  const [, h = "0", m = "0", s = "0"] = match;
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

/** Endereco do player embutido, ou nulo se o link nao for de um video do YouTube. */
export function youtubeEmbedUrl(url: string): string | null {
  const id = youtubeVideoId(url);
  if (!id) {
    return null;
  }
  const embed = new URL(`https://www.youtube-nocookie.com/embed/${id}`);
  embed.searchParams.set("rel", "0");
  const start = startSeconds(url);
  if (start) {
    embed.searchParams.set("start", String(start));
  }
  return embed.toString();
}
