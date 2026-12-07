export const NAVIDROME_KEY = "amply-navidrome";
export const DEFAULT_NAVIDROME_URL = "http://192.168.1.123:4533";
const SUBSONIC_VERSION = "1.16.1";
const CLIENT_NAME = "AmPly";

export type NavidromeConfig = {
  serverUrl: string;
  username: string;
  password: string;
  scrobble: boolean;
};

export type NavidromeArtist = { id: string; name: string; albumCount?: number };
export type NavidromeAlbum = {
  id: string;
  name: string;
  artist?: string;
  year?: number;
  songCount?: number;
  duration?: number;
  coverArt?: string;
};
export type NavidromeSong = {
  id: string;
  title: string;
  artist?: string;
  album?: string;
  duration?: number;
  track?: number;
  coverArt?: string;
  suffix?: string;
  bitRate?: number;
};
export type NavidromePlaylist = {
  id: string;
  name: string;
  songCount?: number;
  duration?: number;
};

export function normalizeServerUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `http://${trimmed}`;
}

export function loadNavidromeConfig(): NavidromeConfig {
  try {
    const raw = JSON.parse(localStorage.getItem(NAVIDROME_KEY) || "null");
    if (raw && typeof raw === "object") {
      return {
        serverUrl: typeof raw.serverUrl === "string" && raw.serverUrl.trim() ? normalizeServerUrl(raw.serverUrl) : DEFAULT_NAVIDROME_URL,
        username: typeof raw.username === "string" ? raw.username : "",
        password: typeof raw.password === "string" ? raw.password : "",
        scrobble: raw.scrobble !== false,
      };
    }
  } catch { /* ignore */ }
  return { serverUrl: DEFAULT_NAVIDROME_URL, username: "", password: "", scrobble: true };
}

export function saveNavidromeConfig(cfg: NavidromeConfig): NavidromeConfig {
  const normalized: NavidromeConfig = {
    serverUrl: normalizeServerUrl(cfg.serverUrl) || DEFAULT_NAVIDROME_URL,
    username: cfg.username.trim(),
    password: cfg.password,
    scrobble: cfg.scrobble !== false,
  };
  try {
    localStorage.setItem(NAVIDROME_KEY, JSON.stringify(normalized));
  } catch { /* ignore */ }
  return normalized;
}

export function isNavidromeConfigured(cfg: NavidromeConfig): boolean {
  return Boolean(normalizeServerUrl(cfg.serverUrl) && cfg.username.trim() && cfg.password);
}

/** RFC 1321 MD5 for Subsonic token authentication (t = md5(password + salt)). */
export function md5(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const len = bytes.length;
  const words = new Int32Array((((len + 8) >> 6) + 1) * 16);
  for (let i = 0; i < len; i++) words[i >> 2] = (words[i >> 2] ?? 0) | ((bytes[i] ?? 0) << ((i % 4) * 8));
  words[len >> 2] = (words[len >> 2] ?? 0) | (0x80 << ((len % 4) * 8));
  words[words.length - 2] = (len * 8) | 0;
  words[words.length - 1] = Math.floor((len * 8) / 0x100000000);

  let a = 1732584193, b = -271733879, c = -1732584194, d = 271733878;
  const add = (x: number, y: number) => (x + y) | 0;
  const rol = (v: number, s: number) => (v << s) | (v >>> (32 - s));
  const cmn = (q: number, a0: number, b0: number, x: number, s: number, t: number) =>
    add(rol(add(add(a0, q), add(x, t)), s), b0);
  const ff = (a0: number, b0: number, c0: number, d0: number, x: number, s: number, t: number) =>
    cmn((b0 & c0) | (~b0 & d0), a0, b0, x, s, t);
  const gg = (a0: number, b0: number, c0: number, d0: number, x: number, s: number, t: number) =>
    cmn((b0 & d0) | (c0 & ~d0), a0, b0, x, s, t);
  const hh = (a0: number, b0: number, c0: number, d0: number, x: number, s: number, t: number) =>
    cmn(b0 ^ c0 ^ d0, a0, b0, x, s, t);
  const ii = (a0: number, b0: number, c0: number, d0: number, x: number, s: number, t: number) =>
    cmn(c0 ^ (b0 | ~d0), a0, b0, x, s, t);

  for (let i = 0; i < words.length; i += 16) {
    const oa = a, ob = b, oc = c, od = d;
    const w = (k: number) => words[i + k] ?? 0;
    a = ff(a, b, c, d, w(0), 7, -680876936); d = ff(d, a, b, c, w(1), 12, -389564586); c = ff(c, d, a, b, w(2), 17, 606105819); b = ff(b, c, d, a, w(3), 22, -1044525330);
    a = ff(a, b, c, d, w(4), 7, -176418897); d = ff(d, a, b, c, w(5), 12, 1200080426); c = ff(c, d, a, b, w(6), 17, -1473231341); b = ff(b, c, d, a, w(7), 22, -45705983);
    a = ff(a, b, c, d, w(8), 7, 1770035416); d = ff(d, a, b, c, w(9), 12, -1958414417); c = ff(c, d, a, b, w(10), 17, -42063); b = ff(b, c, d, a, w(11), 22, -1990404162);
    a = ff(a, b, c, d, w(12), 7, 1804603682); d = ff(d, a, b, c, w(13), 12, -40341101); c = ff(c, d, a, b, w(14), 17, -1502002290); b = ff(b, c, d, a, w(15), 22, 1236535329);

    a = gg(a, b, c, d, w(1), 5, -165796510); d = gg(d, a, b, c, w(6), 9, -1069501632); c = gg(c, d, a, b, w(11), 14, 643717713); b = gg(b, c, d, a, w(0), 20, -373897302);
    a = gg(a, b, c, d, w(5), 5, -701558691); d = gg(d, a, b, c, w(10), 9, 38016083); c = gg(c, d, a, b, w(15), 14, -660478335); b = gg(b, c, d, a, w(4), 20, -405537848);
    a = gg(a, b, c, d, w(9), 5, 568446438); d = gg(d, a, b, c, w(14), 9, -1019803690); c = gg(c, d, a, b, w(3), 14, -187363961); b = gg(b, c, d, a, w(8), 20, 1163531501);
    a = gg(a, b, c, d, w(13), 5, -1444681467); d = gg(d, a, b, c, w(2), 9, -51403784); c = gg(c, d, a, b, w(7), 14, 1735328473); b = gg(b, c, d, a, w(12), 20, -1926607734);

    a = hh(a, b, c, d, w(5), 4, -378558); d = hh(d, a, b, c, w(8), 11, -2022574463); c = hh(c, d, a, b, w(11), 16, 1839030562); b = hh(b, c, d, a, w(14), 23, -35309556);
    a = hh(a, b, c, d, w(1), 4, -1530992060); d = hh(d, a, b, c, w(4), 11, 1272893353); c = hh(c, d, a, b, w(7), 16, -155497632); b = hh(b, c, d, a, w(10), 23, -1094730640);
    a = hh(a, b, c, d, w(13), 4, 681279174); d = hh(d, a, b, c, w(0), 11, -358537222); c = hh(c, d, a, b, w(3), 16, -722521979); b = hh(b, c, d, a, w(6), 23, 76029189);
    a = hh(a, b, c, d, w(9), 4, -640364487); d = hh(d, a, b, c, w(12), 11, -421815835); c = hh(c, d, a, b, w(15), 16, 530742520); b = hh(b, c, d, a, w(2), 23, -995338651);

    a = ii(a, b, c, d, w(0), 6, -198630844); d = ii(d, a, b, c, w(7), 10, 1126891415); c = ii(c, d, a, b, w(14), 15, -1416354905); b = ii(b, c, d, a, w(5), 21, -57434055);
    a = ii(a, b, c, d, w(12), 6, 1700485571); d = ii(d, a, b, c, w(3), 10, -1894986606); c = ii(c, d, a, b, w(10), 15, -1051523); b = ii(b, c, d, a, w(1), 21, -2054922799);
    a = ii(a, b, c, d, w(8), 6, 1873313359); d = ii(d, a, b, c, w(15), 10, -30611744); c = ii(c, d, a, b, w(6), 15, -1560198380); b = ii(b, c, d, a, w(13), 21, 1309151649);
    a = ii(a, b, c, d, w(4), 6, -145523070); d = ii(d, a, b, c, w(11), 10, -1120210379); c = ii(c, d, a, b, w(2), 15, 718787259); b = ii(b, c, d, a, w(9), 21, -343485551);
    a = add(a, oa); b = add(b, ob); c = add(c, oc); d = add(d, od);
  }
  const hex = (n: number) =>
    [0, 8, 16, 24].map((s) => ((n >>> s) & 0xff).toString(16).padStart(2, "0")).join("");
  return hex(a) + hex(b) + hex(c) + hex(d);
}

export function buildSubsonicUrl(
  cfg: NavidromeConfig,
  endpoint: string,
  extra: Record<string, string | number | boolean | undefined> = {},
  saltOverride?: string,
): string {
  const base = normalizeServerUrl(cfg.serverUrl);
  const salt = saltOverride ?? Math.random().toString(36).slice(2, 10);
  const token = md5(cfg.password + salt);
  const params = new URLSearchParams({
    u: cfg.username,
    t: token,
    s: salt,
    v: SUBSONIC_VERSION,
    c: CLIENT_NAME,
    f: "json",
  });
  for (const [k, v] of Object.entries(extra)) {
    if (v !== undefined) params.set(k, String(v));
  }
  return `${base}/rest/${endpoint}?${params.toString()}`;
}

export function streamUrl(cfg: NavidromeConfig, songId: string): string {
  return buildSubsonicUrl(cfg, "stream.view", { id: songId });
}

export function coverArtUrl(cfg: NavidromeConfig, coverArtId: string, size = 160): string {
  return buildSubsonicUrl(cfg, "getCoverArt.view", { id: coverArtId, size });
}

async function subsonicGet<T>(
  cfg: NavidromeConfig,
  endpoint: string,
  extra: Record<string, string | number | boolean | undefined> = {},
): Promise<T> {
  if (!isNavidromeConfigured(cfg)) throw new Error("Navidrome server is not configured.");
  const url = buildSubsonicUrl(cfg, endpoint, extra);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Server returned HTTP ${res.status}`);
  const data = (await res.json()) as { "subsonic-response"?: T & { status?: string; error?: { message?: string } } };
  const body = data["subsonic-response"];
  if (!body) throw new Error("Invalid Subsonic response from server.");
  if (body.status !== "ok") throw new Error(body.error?.message || "Navidrome request failed.");
  return body;
}

export async function pingNavidrome(cfg: NavidromeConfig): Promise<{ ok: true; serverVersion: string; type: string }> {
  const body = await subsonicGet<{ serverVersion?: string; version?: string; type?: string }>(cfg, "ping.view");
  return {
    ok: true,
    serverVersion: body.serverVersion || body.version || "unknown",
    type: body.type || "Navidrome",
  };
}

export async function getArtists(cfg: NavidromeConfig): Promise<NavidromeArtist[]> {
  const body = await subsonicGet<{ artists?: { index?: Array<{ artist?: NavidromeArtist[] }> } }>(cfg, "getArtists.view");
  const groups = body.artists?.index ?? [];
  return groups.flatMap((g) => g.artist ?? []);
}

export async function getArtistAlbums(cfg: NavidromeConfig, artistId: string): Promise<NavidromeAlbum[]> {
  const body = await subsonicGet<{ artist?: { album?: NavidromeAlbum[] } }>(cfg, "getArtist.view", { id: artistId });
  return body.artist?.album ?? [];
}

export type AlbumListType = "newest" | "recent" | "frequent" | "random" | "alphabeticalByName";

export async function getAlbumList(cfg: NavidromeConfig, type: AlbumListType = "newest", size = 60): Promise<NavidromeAlbum[]> {
  const body = await subsonicGet<{ albumList2?: { album?: NavidromeAlbum[] } }>(cfg, "getAlbumList2.view", { type, size });
  return body.albumList2?.album ?? [];
}

export async function getAlbumSongs(cfg: NavidromeConfig, albumId: string): Promise<NavidromeSong[]> {
  const body = await subsonicGet<{ album?: { song?: NavidromeSong[] } }>(cfg, "getAlbum.view", { id: albumId });
  return body.album?.song ?? [];
}

export async function getPlaylists(cfg: NavidromeConfig): Promise<NavidromePlaylist[]> {
  const body = await subsonicGet<{ playlists?: { playlist?: NavidromePlaylist[] } }>(cfg, "getPlaylists.view");
  return body.playlists?.playlist ?? [];
}

export async function getPlaylistSongs(cfg: NavidromeConfig, playlistId: string): Promise<NavidromeSong[]> {
  const body = await subsonicGet<{ playlist?: { entry?: NavidromeSong[] } }>(cfg, "getPlaylist.view", { id: playlistId });
  return body.playlist?.entry ?? [];
}

export async function searchNavidrome(
  cfg: NavidromeConfig,
  query: string,
): Promise<{ artists: NavidromeArtist[]; albums: NavidromeAlbum[]; songs: NavidromeSong[] }> {
  const body = await subsonicGet<{
    searchResult3?: { artist?: NavidromeArtist[]; album?: NavidromeAlbum[]; song?: NavidromeSong[] };
  }>(cfg, "search3.view", { query, artistCount: 20, albumCount: 20, songCount: 50 });
  return {
    artists: body.searchResult3?.artist ?? [],
    albums: body.searchResult3?.album ?? [],
    songs: body.searchResult3?.song ?? [],
  };
}

export async function scrobbleSong(cfg: NavidromeConfig, songId: string, submission = true): Promise<void> {
  if (!cfg.scrobble || !isNavidromeConfigured(cfg)) return;
  await subsonicGet(cfg, "scrobble.view", { id: songId, submission });
}