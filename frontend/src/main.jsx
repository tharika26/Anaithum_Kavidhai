import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const MOODS = ["Funny", "Romantic", "Joyful", "Sad", "Heroic"];
const STYLES = ["Poetic", "Classical", "Modern"];
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

function App() {
  const [chats, setChats] = useState(() => load("chats", []));
  const [current, setCurrent] = useState(null);
  const [text, setText] = useState("");
  const [moods, setMoods] = useState([]);
  const [note, setNote] = useState("");
  const [style, setStyle] = useState("Poetic");
  const [query, setQuery] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [wide, setWide] = useState(true);
  const [settings, setSettings] = useState(false);
  const [theme, setTheme] = useState(() => load("theme", "light"));
  const [english, setEnglish] = useState(() => load("english", false));
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [toast, setToast] = useState("");
  const rec = useRef(null), end = useRef(null), box = useRef(null);
  const chat = chats.find((c) => c.id === current);

  useEffect(() => save("chats", chats), [chats]);
  useEffect(() => save("english", english), [english]);
  useEffect(() => { document.documentElement.dataset.theme = theme; save("theme", theme); }, [theme]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [chat?.messages, busy]);
  useEffect(() => { const b = box.current; b.style.height = "auto"; b.style.height = Math.min(b.scrollHeight, 160) + "px"; }, [text]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 3000); return () => clearTimeout(t); }, [toast]);

  const update = (id, mid, patch) => setChats((all) => all.map((c) => c.id !== id ? c :
    { ...c, messages: c.messages.map((m) => m.id === mid ? { ...m, ...patch } : m) }));

  async function request(chatId, m) {
    setBusy(true);
    update(chatId, m.id, { error: "" });
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: m.text, emotions: m.moods, note: m.note, style: m.style }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) throw new Error(typeof data?.detail === "string" ? data.detail : "Could not reach the server. Try again.");
      update(chatId, m.id, { tamil: data.tamil, meaning: data.meaning });
    } catch (e) {
      update(chatId, m.id, { error: e.message });
    }
    setBusy(false);
  }

  function send() {
    const value = text.trim();
    if (!value || busy) return;
    rec.current?.stop();
    const m = { id: Date.now(), text: value, moods, note, style };
    const id = chat ? chat.id : m.id;
    setChats((all) => chat
      ? all.map((c) => c.id === id ? { ...c, messages: [...c.messages, m] } : c)
      : [{ id, title: value.slice(0, 40), messages: [m] }, ...all]);
    setCurrent(id);
    setText("");
    request(id, m);
  }

  function speak() {
    if (listening) return rec.current.stop();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return setToast("Voice input isn't supported in this browser. Try Chrome.");
    const r = new SR();
    r.lang = "en-IN";
    r.continuous = true;
    r.onresult = (e) => {
      let said = "";
      for (let i = e.resultIndex; i < e.results.length; i++) said += e.results[i][0].transcript;
      setText((t) => (t + " " + said).trim());
    };
    r.onerror = (e) => setToast("Mic problem: " + e.error);
    r.onend = () => setListening(false);
    rec.current = r;
    r.start();
    setListening(true);
  }

  const copy = (v) => navigator.clipboard.writeText(v).then(() => setToast("Copied"), () => setToast("Copy was blocked"));
  const paste = () => navigator.clipboard.readText().then((v) => setText((t) => (t + " " + v).trim()), () => setToast("Paste was blocked. Long-press the box instead."));
  const open = (id) => { setCurrent(id); setDrawer(false); };
  const toggleSide = () => window.innerWidth < 800 ? setDrawer(!drawer) : setWide(!wide);

  return (
    <div className={`app ${wide ? "" : "closed"}`}>
      {drawer && <div className="scrim" onClick={() => setDrawer(false)} />}
      <aside className={drawer ? "open" : ""}>
        <strong className="brand"><i>க</i> Kavidhai</strong>
        <button className="item" onClick={() => { open(null); setText(""); }}>＋ New chat</button>
        <input aria-label="Search conversations" placeholder="Search conversations" value={query} onChange={(e) => setQuery(e.target.value)} />
        <nav>
          <small>Recent</small>
          {chats.filter((c) => c.title.toLowerCase().includes(query.toLowerCase())).map((c) => (
            <button key={c.id} className={`item ${c.id === current ? "on" : ""}`} onClick={() => open(c.id)}>{c.title}</button>
          ))}
        </nav>
        {settings && (
          <div className="settings">
            <label><input type="checkbox" checked={english} onChange={(e) => setEnglish(e.target.checked)} /> Show English meaning</label>
            <button className="item" disabled={busy} onClick={() => { if (window.confirm("Delete all conversations?")) { setChats([]); setCurrent(null); } }}>Delete all conversations</button>
          </div>
        )}
        <button className="item" onClick={() => setSettings(!settings)}>Settings</button>
        <button className="item" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>{theme === "light" ? "Dark" : "Light"} theme</button>
        <div className="user"><i>T</i> கவிஞர் </div>
      </aside>

      <main>
        <header><button className="icon" aria-label="Toggle sidebar" onClick={toggleSide}>☰</button></header>
        <div className={`thread ${chat ? "" : "empty"}`}>
          {!chat && <div className="welcome"><h1>What would you like to turn into poetry?</h1><p>Write in English. Experience it as Tamil poetry.</p></div>}
          {chat?.messages.map((m) => (
            <article key={m.id}>
              <div className="me">{m.text}<small>{[m.style, ...m.moods, m.note].filter(Boolean).join(", ")}</small></div>
              {m.tamil && <>
                <p className="poem" lang="ta">{m.tamil}</p>
                {english && <p className="meaning">{m.meaning}</p>}
              </>}
              {m.error && <p className="error">{m.error}</p>}
              {!m.tamil && !m.error && (busy ? <p className="dots" aria-label="Writing your poem"><b/><b/><b/></p> : <p className="error">Interrupted. Tap regenerate.</p>)}
              <div className="actions">
                {m.tamil && <button onClick={() => copy(m.tamil)}>Copy Tamil</button>}
                <button onClick={() => copy(m.text)}>Copy English</button>
                {m.tamil && <button onClick={() => setEnglish(!english)}>{english ? "Hide" : "Show"} meaning</button>}
                <button disabled={busy} onClick={() => request(chat.id, m)}>Regenerate</button>
                <button onClick={() => { open(null); setText(""); }}>New poem</button>
              </div>
            </article>
          ))}
          <div ref={end} />
        </div>

        <div className="dock">
          {toast && <p className="toast" role="status">{toast}</p>}
          <div className="chips">
            {MOODS.map((x) => <button key={x} aria-pressed={moods.includes(x)} onClick={() => setMoods(moods.includes(x) ? moods.filter((y) => y !== x) : [...moods, x])}>{x}</button>)}
          </div>
          <div className="composer">
            <textarea ref={box} rows="1" maxLength="2000" aria-label="Your English" placeholder="Write or speak in English" value={text} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); send(); } }} />
            <input className="note" maxLength="300" aria-label="Describe the mood" placeholder="Describe the mood (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="tools">
              <select aria-label="Poetry style" value={style} onChange={(e) => setStyle(e.target.value)}>{STYLES.map((s) => <option key={s}>{s}</option>)}</select>
              <button onClick={paste}>Paste</button>
              {text && <button onClick={() => setText("")}>Clear</button>}
              <button className="mic" aria-pressed={listening} onClick={speak}>{listening ? "Stop" : "🎤 Speak"}</button>
              <button className="send" aria-label="Generate poem" disabled={busy || !text.trim()} onClick={send}>↑</button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);