import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_NAVIDROME_URL,
  buildSubsonicUrl,
  coverArtUrl,
  md5,
  normalizeServerUrl,
  pingNavidrome,
  scrobbleSong,
  streamUrl,
  type NavidromeConfig,
} from "@/lib/navidrome";

const sampleCfg: NavidromeConfig = {
  serverUrl: "http://192.168.1.123:4533/",
  username: "chrille",
  password: "secret",
  scrobble: true,
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("navidrome client", () => {
  it("defaults to the user's Navidrome LAN address", () => {
    expect(DEFAULT_NAVIDROME_URL).toBe("http://192.168.1.123:4533");
  });

  it("computes standard RFC 1321 MD5 hashes for Subsonic token auth", () => {
    expect(md5("")).toBe("d41d8cd98f00b204e9800998ecf8427e");
    expect(md5("sesamec19b2d")).toBe("26719a1196d2a940705a59634eb18eab");
  });

  it("normalizes server URLs and builds authenticated Subsonic URLs", () => {
    expect(normalizeServerUrl("192.168.1.123:4533/")).toBe("http://192.168.1.123:4533");
    const url = new URL(buildSubsonicUrl(sampleCfg, "ping.view", {}, "c19b2d"));
    expect(url.origin).toBe("http://192.168.1.123:4533");
    expect(url.pathname).toBe("/rest/ping.view");
    expect(url.searchParams.get("u")).toBe("chrille");
    expect(url.searchParams.get("s")).toBe("c19b2d");
    expect(url.searchParams.get("t")).toBe(md5("secretc19b2d"));
    expect(url.searchParams.get("c")).toBe("AmPly");
    expect(url.searchParams.get("f")).toBe("json");
  });

  it("builds stream and cover art URLs", () => {
    expect(streamUrl(sampleCfg, "song-42")).toContain("/rest/stream.view?");
    expect(streamUrl(sampleCfg, "song-42")).toContain("id=song-42");
    expect(coverArtUrl(sampleCfg, "al-9", 200)).toContain("/rest/getCoverArt.view?");
    expect(coverArtUrl(sampleCfg, "al-9", 200)).toContain("size=200");
  });

  it("verifies server connection via ping.view and scrobbles finished tracks", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ "subsonic-response": { status: "ok", serverVersion: "0.53.3", type: "navidrome" } }), { status: 200 }),
    ).mockResolvedValueOnce(
      new Response(JSON.stringify({ "subsonic-response": { status: "ok" } }), { status: 200 }),
    );

    const res = await pingNavidrome(sampleCfg);
    expect(res).toEqual({ ok: true, serverVersion: "0.53.3", type: "navidrome" });

    await scrobbleSong(sampleCfg, "song-42", true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("/rest/scrobble.view?");
  });
});