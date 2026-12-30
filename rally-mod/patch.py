import re, shutil
def edit(path, old, new):
    s = open(path).read()
    s, n = re.subn(old, lambda m: new, s, count=1, flags=re.S)
    assert n == 1, f"could not change {path}: the original game has changed"
    open(path, "w").write(s)

# World leaderboard on Firebase Realtime Database
edit("src/net/scores.ts", r"export const server: Table = \{.*?\n\};", """const DB = 'https://friendsgame-872f5-default-rtdb.firebaseio.com/rally';
const call = async (path: string, o: RequestInit = {}): Promise<{ body: any } | null> => {
  try { const r = await fetch(DB + path, { ...o, signal: AbortSignal.timeout(8000) }); return r.ok ? { body: await r.json() } : null; } catch { return null; }
};
export const server: Table = {
  async get(board) {
    const r = await call('/' + board + '.json'); if (!r) return null;
    const rows = (Object.values(r.body ?? {}) as any[]).sort((a, b) => a.time - b.time);
    return { board, n: rows.length, top: rows.slice(0, TOP), hist: [] };
  },
  async post(run) {
    const tag = tagOf(run.id, run.name), path = '/' + run.board + '/' + tag + '.json', old = await call(path); if (!old) return null;
    if (!old.body || run.time < old.body.time) {
      const { name, time, splits, pen, top, gear, help } = run;
      if (!await call(path, { method: 'PUT', body: JSON.stringify({ name, time, splits, pen, top, gear, help, tag, day: Math.floor(Date.now() / 864e5), ok: false }) })) return null;
    }
    return this.get(run.board);
  },
  async remove() { return false; },
};""")

edit("index.html", r"if \(isHandheld\(\) && !forced\(\)\) import\('/src/ui/handheld.ts'\); else if", "if")
edit("index.html", r"import \{ forced, isHandheld \} from '/src/ui/device.ts';\n", "")
edit("index.html", r"<title>.*?</title>", "<title>STGAMES Rally: Trollvei 84</title>")
edit("index.html", r"</body>", '<script src="./st.js" defer vite-ignore></script>\n<script type="module" src="./fb.js" vite-ignore></script>\n</body>')
s = open("index.html").read().replace("https://rallybenchbymatthewabides.xyz/", "https://stgames.online/game/rally/")
open("index.html", "w").write(s)
shutil.copy("../mod/st.js", "public/st.js"); shutil.copy("../mod/fb.js", "public/fb.js")
