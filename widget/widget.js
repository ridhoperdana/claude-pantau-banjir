// Pantau banjir: Kali Cipinang dan Kali Sunter dari hulu ke hilir, plus peringatan hujan BMKG di daerah hulu.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, design: "rounded", ...FULL } }; };

const P = (light, dark) => ({ light, dark });
const GROUND = P("#0F4C81", "#0B2E4F"), INK = "#FFFFFF", SOFT = "#FFFFFFC2", MUTED = "#FFFFFF94", TRACK = "#FFFFFF3D", WATER = "#8FD3F4";
const ALERT = { 3: "#FFD166", 2: "#FFAA5C", 1: "#FF9A9A" };   // Siaga 3 (Waspada), Siaga 2, Siaga 1 (Bahaya)
const TMA = "https://poskobanjir.dsdadki.web.id/datatmalaststatus.json", NOWCAST = "https://www.bmkg.go.id/alerts/nowcast/id/rss.xml";
// The source sends water levels in mm. The index of each pos stays as before, so saved values keep their meaning.
const ST = [
  { k: "kampung rambutan", name: "Kp. Rambutan", river: "Cipinang" },
  { k: "kaja", name: "Ciracas", river: "Cipinang" },
  { k: "tipala", name: "Tipala", river: "Cipinang" },
  { k: "sunter hulu", name: "Hulu", river: "Sunter" },
  { k: "pulo gadung", name: "P. Gadung", river: "Sunter" },
  { k: "katulampa", name: "Katulampa", river: "Ciliwung" },
  { k: "depok", name: "Depok", river: "Ciliwung" },
  { k: "raya tapos", name: "Tapos", river: "Sunter" },
  { k: "jati cimel", name: "Cimel", river: "Sunter" },
];
// Hulu to hilir, by the latitude of each pos: Waduk Kaja Ciracas lies upstream of Waduk Kampung Rambutan.
const CIPINANG = [1, 0, 2], SUNTER = [7, 3, 8, 4], CILIWUNG = [5, 6];
const UPSTREAM = ["CIMANGGIS", "TAPOS", "SUKMAJAYA", "CILODONG", "CIBINONG", "GUNUNG PUTRI", "CILEUNGSI", "CITEUREUP", "BOJONGGEDE", "BOGOR TIMUR", "BOGOR SELATAN", "BOGOR UTARA"];
const levelOf = s => { const w = String(s || "").toLowerCase(), n = w.match(/siaga\s*([123])/); return n ? +n[1] : w.includes("bahaya") ? 1 : w.includes("waspada") ? 3 : 4; };
const WORD = { 1: "Siaga 1", 2: "Siaga 2", 3: "Siaga 3", 4: "Normal" };
const tag = (s, name) => { const m = s.match(new RegExp("<" + name + ">([\\s\\S]*?)</" + name + ">")); return m ? m[1] : ""; };
const trendOf = d => (!d || !isFinite(d.pv) ? 0 : d.lv - d.pv >= 1 ? 1 : d.lv - d.pv <= -1 ? -1 : 0);
const clock = d => (d && d.at.length >= 16 ? d.at.slice(11, 16).replace(":", ".") : "");

function verdict(s, rain) {
  const all = s.map((d, i) => ({ d, st: ST[i] })).filter(x => x.d && x.st.river !== "Ciliwung");
  const top = all.reduce((m, x) => Math.min(m, x.d.st), 4);
  if (top < 4) { const at = all.filter(x => x.d.st === top).map(x => x.st.river === "Sunter" ? "Sunter " + x.st.name : x.st.name); return { word: WORD[top], why: "Di " + at.slice(0, 2).join(" dan ") + (at.length > 2 ? " dan lainnya" : ""), level: top }; }
  const up = i => trendOf(s[i]) > 0, cip = up(1) || up(0);
  if (cip || up(7) || up(3)) return { word: "Hulu naik", why: (cip ? "Cipinang" : "Sunter") + " naik di hulu", level: 4 };
  if (rain && rain.hulu) return { word: "Hujan di hulu", why: "Pantau Ciracas dan Tapos", level: 4 };
  if (up(2) || up(8) || up(4)) return { word: "Kiriman lewat", why: "Hulu tenang, hilir masih naik", level: 4 };
  if (all.length && all.every(x => trendOf(x.d) <= 0) && all.some(x => trendOf(x.d) < 0)) return { word: "Mulai surut", why: "Air turun di pos sungaimu", level: 4 };
  return { word: all.length ? "Stabil" : "Memuat", why: all.length ? "Tak ada kenaikan berarti" : "Menunggu data sungai", level: 4 };
}
const rainLine = r => (!r ? "Peringatan BMKG tak terbaca" : r.hulu ? "Hujan lebat di hulu" : r.jkt ? "Hujan lebat di Jakarta" : "Tak ada peringatan hujan");

widget = {
  layout: 2,
  initialState: { s: null, rain: null, loaded: 0 },
  refreshMinutes: 30,
  async load(ctx) {
    const r = await fetch(TMA);
    if (!r.ok) throw new Error("HTTP " + r.status + " for tinggi muka air: " + (await r.text()).slice(0, 200));
    const list = await r.json();
    if (!Array.isArray(list)) throw new Error("bad shape of tinggi muka air");
    const s = ST.map(d => { const x = list.find(o => String(o.NAMA_PINTU_AIR || "").toLowerCase().includes(d.k)); return x && x.TINGGI_AIR != null ? { lv: +x.TINGGI_AIR / 10, pv: x.TINGGI_AIR_SEBELUMNYA == null ? NaN : +x.TINGGI_AIR_SEBELUMNYA / 10, st: levelOf(x.STATUS_SIAGA), at: String(x.TANGGAL || "") } : null; });
    if (!s.some(Boolean)) throw new Error("no station of Cipinang or Sunter");
    let rain = null;
    try {
      const q = await fetch(NOWCAST);
      if (q.ok) {
        rain = { hulu: false, jkt: false };
        for (const item of (await q.text()).split("<item>").slice(1)) {
          const head = tag(item, "title"), body = tag(item, "description").toUpperCase();
          if (/DKI Jakarta/i.test(head)) rain.jkt = true;
          if (/Jawa Barat/i.test(head) && UPSTREAM.some(n => new RegExp("\\b" + n + "\\b").test(body))) rain.hulu = true;
        }
      }
    } catch (e) { rain = null; }
    ctx.state.s = s; ctx.state.rain = rain; ctx.state.loaded = ctx.now;
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  leftOut: { small: ["refresh"] },
  render(ctx) {
    const f = ctx.family, W = ctx.width - 40, s = ST.map((_, i) => (ctx.state.s || [])[i] ?? null), v = verdict(s, ctx.state.rain), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const { t, second, round, root } = system({ ground: GROUND, well: TRACK, ink: INK, gray: SOFT, accent: "#FFD166", muted: MUTED });
    const num = d => (d ? String(Math.round(d.lv)) : "—");
    const arrow = d => { const k = trendOf(d); return Icon(k > 0 ? "arrow-up" : "arrow-down", { font: 17, weight: "bold", color: INK, hidden: k === 0, label: k > 0 ? "naik" : "turun" }); };
    // A pos on the river: a drop when normal, a warning sign in its color when siaga.
    const mark = d => Icon(d && d.st < 4 ? "warning" : "drop", { font: 17, style: "fill", color: d && d.st < 4 ? ALERT[d.st] : d ? WATER : TRACK, width: 24, height: 24, background: GROUND, clip: "circle", label: d ? WORD[d.st] : "Tanpa data" });
    // The motif: a thin river line from hulu (left) to hilir (right), 1 mark per pos.
    const river = (idx, w, big) => { const col = w / idx.length;
      return ZStack({ align: "topLeading", width: w },
        Capsule({ fill: "#8FD3F466", width: w - col, height: 3, offset: { x: col / 2, y: 10.5 } }),
        HStack({ spacing: 0 }, idx.map(i => VStack({ spacing: big ? 6 : 4, width: col },
          mark(s[i]),
          HStack({ spacing: 2 }, t(num(s[i]), 15, "semibold", { contentTransition: "numericText", monospacedDigit: true }), arrow(s[i])),
          big ? second(ST[i].name, 13) : null)))); };
    const block = (name, idx, w) => VStack({ align: "leading", spacing: 6, width: w }, HStack({ spacing: 6 }, t(name, 15, "semibold"), second("cm", 15)), river(idx, w, true));
    const at = clock(s[2]) || clock(s[1]), stale = ctx.state.loaded && ctx.now - ctx.state.loaded > 3600000;
    const meta = HStack({ spacing: 4, ...LEFT }, second("Data " + (at || "—") + " WIB · Dinas SDA", 13, { color: MUTED, fixedSize: true }), stale ? Text({ date: ctx.state.loaded, style: "relative", font: 13, color: MUTED, lineLimit: 1 }) : null);
    const again = round("arrow-clockwise", "Muat ulang", "refresh", {}, { frameAlign: "topTrailing" });
    const word = font => t(v.word, font, "bold", { accentable: true, color: v.level < 4 ? ALERT[v.level] : INK });
    const head = (btn = true) => ZStack({ align: "topTrailing", ...LEFT }, VStack({ align: "leading", spacing: 0, ...LEFT, padding: { trailing: btn ? 36 : 0 } }, btn ? null : second("Pantau banjir", 15), word(28), Spacer({ height: 6 }), second(v.why, 15), Spacer({ height: 6 }), second(rainLine(ctx.state.rain), 15)), btn ? again : null);

    if (f === "small") return VStack({ ...root, align: "leading", spacing: 0 },
      second("Kali Cipinang hilir", 13), t(s[2] ? num(s[2]) + " cm" : "—", 28, "bold", { contentTransition: "numericText", accentable: true }),
      second(trendOf(s[2]) > 0 ? "Sedang naik" : trendOf(s[2]) < 0 ? "Sedang turun" : "Tetap", 13),
      Spacer({ minLength: 0 }),
      t(v.word, 15, "semibold", { color: v.level < 4 ? ALERT[v.level] : INK }),
      second(ctx.state.rain ? (ctx.state.rain.hulu ? "Hujan di hulu" : ctx.state.rain.jkt ? "Hujan di Jakarta" : "Hulu tanpa hujan") : "Hujan: —", 13, { padding: { top: 4 } }));

    if (f === "medium") { const cw = W / 5, lab = (n, k) => second(n, 15, { width: cw * k, frameAlign: "leading", padding: { leading: 4 } });
      return VStack({ ...root, align: "leading", spacing: 0 },
        ZStack({ align: "topTrailing", ...LEFT }, HStack({ spacing: 10, ...LEFT, padding: { trailing: 36 } }, Icon("waves", { font: 34, style: "fill", color: WATER, label: "Sungai" }), word(28)), again),
        Spacer({ minLength: 8 }),
        HStack({ spacing: 0, ...LEFT }, lab("Cipinang, cm", 3), lab("Sunter, cm", 2)),
        Spacer({ height: 4 }),
        HStack({ align: "top", spacing: 0 }, river(CIPINANG, cw * 3, false), river([3, 8], cw * 2, false)));
    }
    if (f === "extraWide") { const half = (W - 32) / 2;
      return HStack({ ...root, align: "top", spacing: 32 },
        VStack({ align: "leading", spacing: 0, width: half, maxHeight: "infinity" }, head(false), Spacer({ minLength: 12 }), block("Kali Cipinang", CIPINANG, half), Spacer({ minLength: 0 }), meta),
        ZStack({ align: "topTrailing", width: half, maxHeight: "infinity" }, VStack({ align: "leading", spacing: 16, width: half, maxHeight: "infinity" }, block("Kali Sunter", SUNTER, half), block("Ciliwung, hulu Bogor", CILIWUNG, half), Spacer({ minLength: 0 })), again));
    }
    const xl = f === "extraLarge";
    return VStack({ ...root, align: "leading", spacing: 0 },
      head(),
      Spacer({ minLength: 8 }), block("Kali Cipinang", CIPINANG, W),
      Spacer({ minLength: 8 }), block("Kali Sunter", SUNTER, W),
      xl ? Spacer({ minLength: 12 }) : null, xl ? block("Ciliwung, hulu Bogor", CILIWUNG, W) : null,
      xl ? Spacer({ minLength: 12 }) : null, xl ? VStack({ align: "leading", spacing: 8, ...LEFT }, t("Cara membaca", 15, "semibold"), second("Kiri hulu, kanan hilir. Tetes biru berarti normal, segitiga berarti siaga.", 13, { lineLimit: 4, fixedSize: { horizontal: false, vertical: true } })) : null,
      Spacer({ minLength: 8 }), meta);
  },
  lockScreen: {
    circular: ctx => { const d = ctx.state.s ? ctx.state.s[2] : null; return VStack({ spacing: 0 }, Icon("waves", { font: 15, label: "Kali Cipinang" }), Text(d ? String(Math.round(d.lv)) : "—", { font: 17, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const s = ST.map((_, i) => (ctx.state.s || [])[i] ?? null), d = s[2], v = verdict(s, ctx.state.rain); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text("Kali Cipinang", { font: 15, weight: "semibold", lineLimit: 1 }), Text("Hilir " + (d ? Math.round(d.lv) + " cm" : "—"), { font: 15, lineLimit: 1, minScale: 0.6 }), Text(v.word, { font: 15, lineLimit: 1, color: "secondary" })); },
    inline: ctx => { const d = ctx.state.s ? ctx.state.s[2] : null; return Text("Cipinang " + (d ? Math.round(d.lv) + " cm" : "—") + (trendOf(d) > 0 ? " naik" : trendOf(d) < 0 ? " turun" : "")); },
  },
  extraWide: ctx => widget.render(ctx),
};
