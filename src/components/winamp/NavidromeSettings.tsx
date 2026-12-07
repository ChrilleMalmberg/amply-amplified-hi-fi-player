import { useEffect, useState } from "react";
import { CheckCircle2, Plug, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  DEFAULT_NAVIDROME_URL,
  loadNavidromeConfig,
  pingNavidrome,
  saveNavidromeConfig,
  type NavidromeConfig,
} from "@/lib/navidrome";

export function NavidromeSettings() {
  const [open, setOpen] = useState(false);
  const [cfg, setCfg] = useState<NavidromeConfig>(() => loadNavidromeConfig());
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const show = () => {
      setCfg(loadNavidromeConfig());
      setStatus(null);
      setOpen(true);
    };
    window.addEventListener("amply:navidrome-settings", show);
    return () => window.removeEventListener("amply:navidrome-settings", show);
  }, []);

  const testConnection = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const res = await pingNavidrome(cfg);
      setStatus({ ok: true, text: `Connected · ${res.type} ${res.serverVersion}` });
    } catch (e) {
      setStatus({ ok: false, text: e instanceof Error ? e.message : "Could not reach Navidrome server." });
    } finally {
      setBusy(false);
    }
  };

  const handleSave = () => {
    const saved = saveNavidromeConfig(cfg);
    setCfg(saved);
    window.dispatchEvent(new Event("amply:navidrome-updated"));
    setOpen(false);
  };

  const handleClear = () => {
    const cleared = saveNavidromeConfig({ serverUrl: DEFAULT_NAVIDROME_URL, username: "", password: "", scrobble: true });
    setCfg(cleared);
    setStatus(null);
    window.dispatchEvent(new Event("amply:navidrome-updated"));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogTitle>Navidrome Server</DialogTitle>
        <DialogDescription>Connect AmPly to your Navidrome music server (Subsonic API).</DialogDescription>
        <div className="flex flex-col gap-3">
          <div>
            <label className="text-sm font-medium" htmlFor="nd-url">Server URL</label>
            <Input id="nd-url" placeholder="http://192.168.1.123:4533" value={cfg.serverUrl} onChange={(e) => setCfg({ ...cfg, serverUrl: e.target.value })} />
          </div>
          <div>
            <label className="text-sm font-medium" htmlFor="nd-user">Username</label>
            <Input id="nd-user" autoComplete="username" value={cfg.username} onChange={(e) => setCfg({ ...cfg, username: e.target.value })} />
          </div>
          <div>
            <label className="text-sm font-medium" htmlFor="nd-pass">Password</label>
            <Input id="nd-pass" type="password" autoComplete="current-password" value={cfg.password} onChange={(e) => setCfg({ ...cfg, password: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={cfg.scrobble} onChange={(e) => setCfg({ ...cfg, scrobble: e.target.checked })} />
            Scrobble finished tracks back to Navidrome
          </label>
          {status && (
            <p role="alert" className={`flex items-center gap-1.5 text-sm ${status.ok ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}>
              {status.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              {status.text}
            </p>
          )}
          <div className="flex flex-wrap justify-between gap-2 pt-1">
            <Button variant="outline" disabled={busy} onClick={() => void testConnection()}>
              <RefreshCw className={busy ? "animate-spin" : ""} />Test connection
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClear} title="Clear credentials"><Trash2 />Clear</Button>
              <Button onClick={handleSave}><Plug />Save</Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}