import { useCallback, useEffect, useState } from "react";
import { Disc3, ListMusic, Play, Plus, RefreshCw, Search, Server, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlayer, type RemoteTrackInput } from "./player-context";
import {
  coverArtUrl,
  getAlbumList,
  getAlbumSongs,
  getArtistAlbums,
  getArtists,
  getPlaylists,
  getPlaylistSongs,
  isNavidromeConfigured,
  loadNavidromeConfig,
  searchNavidrome,
  streamUrl,
  type AlbumListType,
  type NavidromeAlbum,
  type NavidromeArtist,
  type NavidromeConfig,
  type NavidromePlaylist,
  type NavidromeSong,
} from "@/lib/navidrome";
import { fmtTime } from "@/lib/winamp-logic";

type BrowseTab = "albums" | "artists" | "playlists" | "search";

export function NavidromeWindow() {
  const p = usePlayer();
  const [cfg, setCfg] = useState<NavidromeConfig>(() => loadNavidromeConfig());
  const [tab, setTab] = useState<BrowseTab>("albums");
  const [albumSort, setAlbumSort] = useState<AlbumListType>("newest");
  const [albums, setAlbums] = useState<NavidromeAlbum[]>([]);
  const [artists, setArtists] = useState<NavidromeArtist[]>([]);
  const [playlists, setPlaylists] = useState<NavidromePlaylist[]>([]);
  const [songs, setSongs] = useState<NavidromeSong[]>([]);
  const [selectedTitle, setSelectedTitle] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const configured = isNavidromeConfigured(cfg);

  const toRemote = useCallback(
    (s: NavidromeSong): RemoteTrackInput => ({
      url: streamUrl(cfg, s.id),
      title: s.artist ? `${s.artist} - ${s.title}` : s.title,
      duration: s.duration ?? 0,
      remoteId: s.id,
      source: "navidrome",
      ...(s.artist ? { artist: s.artist } : {}),
      ...(s.album ? { album: s.album } : {}),
      ...(s.coverArt ? { coverUrl: coverArtUrl(cfg, s.coverArt, 160) } : {}),
    }),
    [cfg],
  );

  const loadList = useCallback(async (activeCfg: NavidromeConfig, activeTab: BrowseTab, sort: AlbumListType) => {
    if (!isNavidromeConfigured(activeCfg)) return;
    setLoading(true);
    setError("");
    try {
      if (activeTab === "albums") {
        setAlbums(await getAlbumList(activeCfg, sort, 60));
      } else if (activeTab === "artists") {
        setArtists(await getArtists(activeCfg));
      } else if (activeTab === "playlists") {
        setPlaylists(await getPlaylists(activeCfg));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load from Navidrome.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const refresh = () => {
      const next = loadNavidromeConfig();
      setCfg(next);
      void loadList(next, tab, albumSort);
    };
    window.addEventListener("amply:navidrome-updated", refresh);
    return () => window.removeEventListener("amply:navidrome-updated", refresh);
  }, [albumSort, loadList, tab]);

  useEffect(() => {
    if (configured && tab !== "search") void loadList(cfg, tab, albumSort);
  }, [albumSort, cfg, configured, loadList, tab]);

  const openAlbum = async (album: NavidromeAlbum) => {
    setLoading(true);
    setError("");
    setSelectedTitle(album.artist ? `${album.artist} — ${album.name}` : album.name);
    try {
      setSongs(await getAlbumSongs(cfg, album.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load album tracks.");
    } finally {
      setLoading(false);
    }
  };

  const openArtist = async (artist: NavidromeArtist) => {
    setLoading(true);
    setError("");
    setSelectedTitle(artist.name);
    try {
      setAlbums(await getArtistAlbums(cfg, artist.id));
      setTab("albums");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load artist albums.");
    } finally {
      setLoading(false);
    }
  };

  const openPlaylist = async (pl: NavidromePlaylist) => {
    setLoading(true);
    setError("");
    setSelectedTitle(pl.name);
    try {
      setSongs(await getPlaylistSongs(cfg, pl.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load playlist.");
    } finally {
      setLoading(false);
    }
  };

  const runSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    setSelectedTitle(`Search: ${query.trim()}`);
    try {
      const res = await searchNavidrome(cfg, query.trim());
      setAlbums(res.albums);
      setSongs(res.songs);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed.");
    } finally {
      setLoading(false);
    }
  };

  const openSettings = () => window.dispatchEvent(new Event("amply:navidrome-settings"));

  if (!configured) {
    return (
      <div className="wa-body wa-lib" style={{ justifyContent: "center", alignItems: "center", gap: 8, padding: 16 }}>
        <Server className="h-6 w-6 opacity-80" />
        <div style={{ textAlign: "center" }}>Connect to your Navidrome server ({cfg.serverUrl}) to browse and stream your library.</div>
        <Button variant="retro" size="retro" onClick={openSettings}><Server />Connect Navidrome…</Button>
      </div>
    );
  }

  return (
    <div className="wa-body wa-lib" style={{ display: "flex", flexDirection: "column", gap: 4, height: "100%", minHeight: 0 }}>
      <div className="wa-lib-bar" style={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center" }}>
        <Button variant="retro" size="retro" className={tab === "albums" ? "wa-on" : ""} onClick={() => setTab("albums")}><Disc3 />Albums</Button>
        <Button variant="retro" size="retro" className={tab === "artists" ? "wa-on" : ""} onClick={() => setTab("artists")}><Users />Artists</Button>
        <Button variant="retro" size="retro" className={tab === "playlists" ? "wa-on" : ""} onClick={() => setTab("playlists")}><ListMusic />Playlists</Button>
        <Button variant="retro" size="retro" className={tab === "search" ? "wa-on" : ""} onClick={() => setTab("search")}><Search />Search</Button>
        {tab === "albums" && (
          <select className="wa-dialog-input" style={{ width: "auto", padding: "1px 4px", fontSize: 13 }} value={albumSort} onChange={(e) => setAlbumSort(e.target.value as AlbumListType)} aria-label="Album sort">
            <option value="newest">Newest</option>
            <option value="recent">Recently played</option>
            <option value="frequent">Most played</option>
            <option value="random">Random</option>
            <option value="alphabeticalByName">A–Z</option>
          </select>
        )}
        {tab === "search" && (
          <form style={{ display: "flex", gap: 4 }} onSubmit={(e) => { e.preventDefault(); void runSearch(); }}>
            <input className="wa-dialog-input" style={{ width: 160, fontSize: 13 }} placeholder="Search songs or albums…" value={query} onChange={(e) => setQuery(e.target.value)} />
            <Button variant="retro" size="retro" type="submit">Go</Button>
          </form>
        )}
        <div style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
          <Button variant="retro" size="retro" onClick={() => void loadList(cfg, tab, albumSort)} title="Refresh"><RefreshCw /></Button>
          <Button variant="retro" size="retro" onClick={openSettings} title="Navidrome server settings"><Server />Server</Button>
        </div>
      </div>

      {error && <div role="alert" style={{ padding: "2px 6px", color: "#ef4444", fontSize: 13 }}>{error}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "minmax(160px, 1fr) minmax(200px, 1.4fr)", gap: 6, flex: 1, minHeight: 0 }}>
        <div className="wa-pl-list" style={{ overflowY: "auto", minHeight: 0 }}>
          {loading && !albums.length && !artists.length && !playlists.length && <div className="wa-pl-empty">Loading…</div>}
          {tab === "albums" && albums.map((al) => (
            <button key={al.id} type="button" className="wa-pl-row" style={{ width: "100%", textAlign: "left", display: "flex", alignItems: "center", gap: 6 }} onClick={() => void openAlbum(al)}>
              {al.coverArt && <img src={coverArtUrl(cfg, al.coverArt, 48)} alt="" width={24} height={24} style={{ objectFit: "cover", flexShrink: 0 }} />}
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{al.name}{al.artist ? ` — ${al.artist}` : ""}</span>
            </button>
          ))}
          {tab === "artists" && artists.map((ar) => (
            <button key={ar.id} type="button" className="wa-pl-row" style={{ width: "100%", textAlign: "left", display: "flex", justifyContent: "space-between" }} onClick={() => void openArtist(ar)}>
              <span>{ar.name}</span>
              {ar.albumCount !== undefined && <span>{ar.albumCount}</span>}
            </button>
          ))}
          {tab === "playlists" && playlists.map((pl) => (
            <button key={pl.id} type="button" className="wa-pl-row" style={{ width: "100%", textAlign: "left", display: "flex", justifyContent: "space-between" }} onClick={() => void openPlaylist(pl)}>
              <span>{pl.name}</span>
              {pl.songCount !== undefined && <span>{pl.songCount}</span>}
            </button>
          ))}
          {tab === "search" && albums.map((al) => (
            <button key={al.id} type="button" className="wa-pl-row" style={{ width: "100%", textAlign: "left" }} onClick={() => void openAlbum(al)}>
              {al.name}{al.artist ? ` — ${al.artist}` : ""}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", minHeight: 0, gap: 4 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4, fontSize: 13 }}>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{selectedTitle || "Select an album or playlist"}</span>
            {songs.length > 0 && (
              <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                <Button variant="retro" size="retro" onClick={() => p.playRemoteTracks(songs.map(toRemote))}><Play />Play all</Button>
                <Button variant="retro" size="retro" onClick={() => p.appendRemoteTracks(songs.map(toRemote))}><Plus />Queue</Button>
              </div>
            )}
          </div>
          <div className="wa-pl-list" style={{ flex: 1, overflowY: "auto", minHeight: 0 }}>
            {!songs.length && <div className="wa-pl-empty">{loading ? "Loading tracks…" : "No tracks selected"}</div>}
            {songs.map((s, idx) => (
              <div key={s.id} className="wa-pl-row" style={{ display: "flex", justifyContent: "space-between", gap: 6, cursor: "pointer" }} onDoubleClick={() => p.playRemoteTracks([toRemote(s)])}>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {s.track ?? idx + 1}. {s.title}{s.artist ? ` — ${s.artist}` : ""}
                </span>
                <span style={{ flexShrink: 0 }}>{fmtTime(s.duration ?? 0)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}