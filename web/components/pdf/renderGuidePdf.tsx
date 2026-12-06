import React from "react";
import QRCode from "qrcode";
import { Circle, Document, Font, Image, Link, Page, Path, pdf, Rect, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import type { Confidence, Gate, Guide, Range, SourceIds, Step } from "@/lib/guide";
import { formatRange, GATE_LABEL, TIER_LABEL, toMinutes } from "@/lib/guide";

/**
 * Two-page, scan-first PDF built from the same Guide data as the web page.
 * Page 1: at a glance. Page 2: step checklist, blockers, scopes, sources.
 * One accent colour; every signal also works in grayscale (fills, outlines, text).
 * Long explanations stay on the web page, linked by URL and QR code.
 */

let fontsRegistered = false;
function registerFonts(origin: string) {
  if (fontsRegistered) return;
  Font.register({
    family: "Geist",
    fonts: [
      { src: `${origin}/fonts/geist-400.woff`, fontWeight: 400 },
      { src: `${origin}/fonts/geist-500.woff`, fontWeight: 500 },
      { src: `${origin}/fonts/geist-600.woff`, fontWeight: 600 },
    ],
  });
  Font.register({
    family: "JetBrains Mono",
    fonts: [
      { src: `${origin}/fonts/jetbrains-mono-400.woff`, fontWeight: 400 },
      { src: `${origin}/fonts/jetbrains-mono-500.woff`, fontWeight: 500 },
    ],
  });
  Font.registerHyphenationCallback((word) => (word.length > 24 ? word.split("") : [word]));
  fontsRegistered = true;
}

export async function renderGuidePdf(guide: Guide, origin: string): Promise<Blob> {
  registerFonts(origin);
  const url = `${origin}/guides/${guide.slug}`;
  const qr = await QRCode.toDataURL(url, { margin: 0, width: 220, errorCorrectionLevel: "M", color: { dark: "#000000", light: "#ffffff" } });
  return pdf(<GuidePdf guide={guide} url={url} qr={qr} />).toBlob();
}

/* ── tokens ─────────────────────────────────────────────── */

const C = {
  ink: "#0f0f0f",
  ink2: "#454545",
  ink3: "#6b6b6b",
  ink4: "#8f8f8f",
  line: "#dcdcdc",
  track: "#ececec",
  accent: "#0007cd",
};

const s = StyleSheet.create({
  page: { paddingTop: 38, paddingBottom: 46, paddingHorizontal: 44, fontFamily: "Geist", fontSize: 9, color: C.ink, lineHeight: 1.35 },
  label: { fontFamily: "JetBrains Mono", fontSize: 6.8, color: C.ink4, textTransform: "uppercase", letterSpacing: 0.4 },
  h2: { fontFamily: "JetBrains Mono", fontSize: 7.5, color: C.accent, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 },
  block: { marginTop: 18 },
  row: { flexDirection: "row" },
  tag: { fontFamily: "JetBrains Mono", fontSize: 6.3, textTransform: "uppercase", paddingHorizontal: 3.5, paddingTop: 2.3, paddingBottom: 1.3, lineHeight: 1, borderWidth: 0.75, borderColor: C.ink },
  footer: { position: "absolute", bottom: 22, left: 44, right: 44, fontFamily: "JetBrains Mono", fontSize: 6.3, color: C.ink4, textTransform: "uppercase" },
});

// Glyphs outside the embedded Latin subset.
function clean(t: string) {
  return t
    .replace(/→/g, "->")
    .replace(/↗/g, "")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/[✓✅❓📄💬]/gu, "")
    .replace(/\*\*/g, "");
}

/** Inline `code` -> mono. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function Rich({ text, style }: { text: string; style?: any }) {
  const parts = clean(text).split(/(`[^`]+`)/g);
  return (
    <Text style={style}>
      {parts.map((p, i) =>
        p.startsWith("`") && p.endsWith("`") ? (
          <Text key={i} style={{ fontFamily: "JetBrains Mono", fontSize: 7.6 }}>
            {p.slice(1, -1)}
          </Text>
        ) : (
          <Text key={i}>{p}</Text>
        ),
      )}
    </Text>
  );
}

function shortUrl(u: string, max = 46) {
  const x = u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  return x.length > max ? x.slice(0, max - 1) + "…" : x;
}

/** "15 min to 1 day (DNS)" -> "15 min–1 d" */
function shortTime(t: string) {
  let x = clean(t).split(/[,(;]/)[0].trim();
  if (!/^\d/.test(x) && !/^(yearly|annual)/i.test(x)) return "varies";
  x = x
    .replace(/ to /g, "–")
    .replace(/ minutes?\b/g, " min")
    .replace(/ hours?\b/g, " h")
    .replace(/ days?\b/g, " d")
    .replace(/ weeks?\b/g, " wk")
    .replace(/ months?\b/g, " mo");
  return x.length > 12 ? x.slice(0, 11) + "…" : x;
}

function shortAnswer(text: string) {
  const first = text.split(/[.:;,]/)[0].trim();
  return first.length <= 10 ? first : "Partly";
}

/* ── icons (vector, grayscale-safe) ─────────────────────── */

function ConfIcon({ c, size = 7 }: { c: Confidence; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 10 10">
      {c === "tested" && <Path d="M1.5 5.2 L4 7.6 L8.6 2.4" stroke={C.ink} strokeWidth={1.6} fill="none" />}
      {c === "documented" && <Rect x={1.5} y={1} width={7} height={8} stroke={C.ink} strokeWidth={1.1} fill="none" />}
      {c === "documented" && <Path d="M3.3 3.8 H6.7 M3.3 6 H6.7" stroke={C.ink} strokeWidth={1} />}
      {c === "community" && <Path d="M1.2 1.5 H8.8 V6.5 H4.6 L2.4 8.6 V6.5 H1.2 Z" stroke={C.ink} strokeWidth={1.1} fill="none" />}
      {c === "inferred" && <Circle cx={5} cy={5} r={4.2} stroke={C.ink} strokeWidth={0.9} fill="none" />}
      {c === "inferred" && <Path d="M3.7 3.9 A1.3 1.3 0 1 1 5.6 5 C5.2 5.2 5 5.5 5 5.9 V6.2" stroke={C.ink} strokeWidth={1} fill="none" />}
      {c === "inferred" && <Circle cx={5} cy={7.6} r={0.55} fill={C.ink} />}
    </Svg>
  );
}

/* ── time bar on a log scale: 5 min … 6 months ──────────── */

const SCALE_MIN = Math.log10(5);
const SCALE_MAX = Math.log10(toMinutes(26, "weeks"));
const pos = (minutes: number) => Math.min(1, Math.max(0, (Math.log10(Math.max(minutes, 5)) - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)));
const TICKS: [string, number][] = [
  ["1 h", 60],
  ["1 d", 1440],
  ["1 wk", 10080],
  ["1 mo", 43200],
  ["3 mo", 129600],
];

function TimeBar({ label, range, width }: { label: string; range: Range; width: number }) {
  const none = range.max === 0;
  const a = none || range.min === 0 ? 0 : pos(toMinutes(range.min, range.unit));
  const b = none ? 0 : pos(toMinutes(range.max, range.unit));
  return (
    <View style={{ marginTop: 8 }}>
      <View style={[s.row, { justifyContent: "space-between", alignItems: "flex-end" }]}>
        <Text style={s.label}>{label}</Text>
        <Text style={{ fontSize: 13 }}>{none ? "None" : formatRange(range)}</Text>
      </View>
      <View style={{ position: "relative", height: 7, marginTop: 4, backgroundColor: C.track }}>
        {!none && <View style={{ position: "absolute", left: a * width, width: Math.max(4, (b - a) * width), top: 0, height: 7, backgroundColor: C.accent }} />}
      </View>
      <View style={{ position: "relative", height: 9, marginTop: 2 }}>
        {TICKS.map(([t, m]) => (
          <Text key={t} style={[s.label, { position: "absolute", left: pos(m) * width - 8, fontSize: 5.8 }]}>
            {t}
          </Text>
        ))}
      </View>
    </View>
  );
}

/* ── document ───────────────────────────────────────────── */

const SEV = { "hard-stop": 0, common: 1, gotcha: 2 } as const;
const CONTENT_W = 595.28 - 88;

function GuidePdf({ guide, url, qr }: { guide: Guide; url: string; qr: string }) {
  const idx = new Map(guide.sources.map((x, i) => [x.id, i + 1]));
  const refs = (ids: SourceIds, n = 2) =>
    ids
      .filter((id) => idx.has(id))
      .slice(0, n)
      .map((id) => `[${idx.get(id)}]`)
      .join("");
  const phases: { phase: string; steps: (Step & { n: number })[] }[] = [];
  guide.steps.forEach((st, i) => {
    let g = phases.find((p) => p.phase === st.phase);
    if (!g) phases.push((g = { phase: st.phase, steps: [] }));
    g.steps.push({ ...st, n: i + 1 });
  });
  const blockers = [...guide.blockers].sort((a, b) => SEV[a.severity] - SEV[b.severity]).slice(0, 5);
  const agentAll = guide.steps.filter((x) => x.owner !== "you");
  const youAll = guide.steps.filter((x) => x.owner === "you");
  const gates = (Object.keys(GATE_LABEL) as (keyof Guide["gates"])[]).map((k) => [k, guide.gates[k]] as const);

  return (
    <Document title={`${guide.name} OAuth app setup`} author="OAuth Field Guide" subject="OAuth app setup at a glance" creator="OAuth Field Guide">
      {/* ───────── Page 1: at a glance ───────── */}
      <Page size="A4" style={s.page}>
        <Text style={s.footer} fixed>
          OAuth/Field Guide · {guide.name} · verified {guide.lastVerified} · independent, not an official Composio document
        </Text>
        <View style={[s.row, { justifyContent: "space-between" }]}>
          <Text style={[s.label, { color: C.ink }]}>OAuth/Field Guide</Text>
          <Text style={s.label}>At a glance</Text>
        </View>

        <View style={[s.row, { marginTop: 14, alignItems: "center" }]}>
          <Text style={{ fontSize: 24, letterSpacing: -0.5, lineHeight: 1.1 }}>{guide.name}</Text>
          <View style={[s.row, { marginLeft: 10, alignItems: "center", borderWidth: 1, borderColor: C.ink, paddingHorizontal: 6, paddingVertical: 3 }]}>
            {[1, 2, 3, 4].map((i) => (
              <View key={i} style={{ width: 5, height: 5, marginRight: 1.5, backgroundColor: i <= guide.tier.level ? C.ink : "#cfcfcf" }} />
            ))}
            <Text style={{ fontFamily: "JetBrains Mono", fontSize: 7, textTransform: "uppercase", marginLeft: 4, lineHeight: 1 }}>
              Tier {guide.tier.level} of 4 · {TIER_LABEL[guide.tier.level]}
            </Text>
          </View>
        </View>
        <Rich text={guide.tier.reason.text} style={{ fontSize: 10, color: C.ink2, marginTop: 6, maxWidth: 440 }} />
        {guide.origin === "generated" && (
          <Text style={[s.label, { marginTop: 4, color: C.ink }]}>
            {guide.sources.length
              ? `Agent-generated from ${guide.sources.length} sources. Not reviewed by a person yet.`
              : "Demo output from a template. Not research. Do not follow it."}
          </Text>
        )}

        {/* Time */}
        <View style={s.block}>
          <Text style={s.h2}>How long</Text>
          <TimeBar label="Your effort" range={guide.time.activeEffort} width={CONTENT_W} />
          <TimeBar label="Approval wait" range={guide.time.approvalWait} width={CONTENT_W} />
          <Text style={{ fontSize: 8, color: C.ink3, marginTop: 4 }}>
            Can you test before approval? <Text style={{ color: C.ink, fontWeight: 600 }}>{shortAnswer(guide.time.canTestBeforeApproval.text)}</Text>
          </Text>
        </View>

        {/* Gates */}
        <View style={s.block}>
          <Text style={s.h2}>What needs approval</Text>
          <View style={[s.row, { borderWidth: 0.75, borderColor: C.line }]}>
            {gates.map(([k, g], i) => (
              <GateCell key={k} label={GATE_LABEL[k]} gate={g} last={i === gates.length - 1} />
            ))}
          </View>
        </View>

        {/* You'll need */}
        <View style={s.block}>
          <Text style={s.h2}>You&apos;ll need</Text>
          <View style={[s.row, { flexWrap: "wrap" }]}>
            {guide.requirements.slice(0, 6).map((r) => (
              <View key={r.id} style={[s.row, { width: "50%", marginBottom: 4, paddingRight: 10 }]}>
                <View style={{ width: 7, height: 7, borderWidth: 0.75, borderColor: C.ink3, marginRight: 6, marginTop: 2 }} />
                <Text style={{ flex: 1, fontSize: 9 }}>{clean(r.title)}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Agent vs you */}
        <View style={s.block}>
          <Text style={s.h2}>Who does what</Text>
          <View style={[s.row, { borderWidth: 0.75, borderColor: C.line }]}>
            <OwnerCol title="Agent can do" items={agentAll.slice(0, 5).map((x) => (x.owner === "agent+you" ? `${x.title} (with you)` : x.title))} total={agentAll.length} dark />
            <View style={{ width: 0.75, backgroundColor: C.line }} />
            <OwnerCol title="You must do" items={youAll.slice(0, 5).map((x) => x.title)} total={youAll.length} />
          </View>
        </View>

        {/* Next step */}
        <View style={[s.block, { borderWidth: 1.25, borderColor: C.accent, padding: 10 }]}>
          <Text style={[s.h2, { marginBottom: 3 }]}>Next step</Text>
          <Rich text={guide.nextSteps.headline} style={{ fontSize: 10, fontWeight: 500 }} />
        </View>
      </Page>

      {/* ───────── Page 2: checklist + tables ───────── */}
      <Page size="A4" style={s.page}>
        <Text style={s.footer} fixed>
          OAuth/Field Guide · {guide.name} · verified {guide.lastVerified} · independent, not an official Composio document
        </Text>
        <View style={[s.row, { justifyContent: "space-between" }]}>
          <Text style={[s.label, { color: C.ink }]}>OAuth/Field Guide · {guide.name}</Text>
          <Text style={s.label}>Checklist</Text>
        </View>

        <View style={{ marginTop: 12 }}>
          <Text style={s.h2}>Steps · {guide.steps.length}</Text>
          {phases.map((p) => (
            <View key={p.phase} style={{ marginBottom: 1 }}>
              <Text style={[s.label, { color: C.ink2, marginTop: 2, marginBottom: 1, fontSize: 6.3 }]}>{clean(p.phase)}</Text>
              {p.steps.map((st) => (
                <View key={st.id} wrap={false} style={[s.row, { alignItems: "center", borderTopWidth: 0.5, borderColor: C.line, paddingVertical: 1.7 }]}>
                  <View style={{ width: 7, height: 7, borderWidth: 0.75, borderColor: C.ink3, marginRight: 6 }} />
                  <Text style={{ fontFamily: "JetBrains Mono", fontSize: 7, color: C.ink4, width: 15 }}>{String(st.n).padStart(2, "0")}</Text>
                  <Text style={{ flex: 1, fontSize: 8.6 }}>{clean(st.title)}</Text>
                  <OwnerTag owner={st.owner} />
                  <Text style={[s.label, { width: 58, textAlign: "right" }]}>{shortTime(st.time)}</Text>
                  <View style={[s.row, { width: 34, justifyContent: "flex-end", alignItems: "center" }]}>
                    <ConfIcon c={st.confidence} />
                    <Text style={{ fontFamily: "JetBrains Mono", fontSize: 5.8, color: C.ink4, marginLeft: 2 }}>{refs(st.sourceIds, 1)}</Text>
                  </View>
                </View>
              ))}
            </View>
          ))}
        </View>

        {/* Blockers */}
        <View style={{ marginTop: 10 }} wrap={false}>
          <Text style={s.h2}>Blockers -&gt; fix</Text>
          <View style={[s.row, { borderBottomWidth: 0.75, borderColor: C.ink, paddingBottom: 2 }]}>
            <Text style={[s.label, { width: "40%" }]}>Blocker</Text>
            <Text style={[s.label, { flex: 1 }]}>Fix</Text>
          </View>
          {blockers.map((b) => (
            <View key={b.id} style={[s.row, { borderBottomWidth: 0.5, borderColor: C.line, paddingVertical: 2.4 }]}>
              <View style={[s.row, { width: "40%", paddingRight: 8 }]}>
                {b.severity === "hard-stop" && <Text style={[s.tag, { backgroundColor: C.ink, color: "#fff", marginRight: 4, alignSelf: "flex-start" }]}>Stop</Text>}
                <Rich text={b.title} style={{ flex: 1, fontSize: 8.2, fontWeight: 500 }} />
              </View>
              <Rich text={b.fix} style={{ flex: 1, fontSize: 8.2, color: C.ink2 }} />
              <View style={[s.row, { width: 30, justifyContent: "flex-end", alignItems: "center" }]}>
                <ConfIcon c={b.confidence} />
                <Text style={{ fontFamily: "JetBrains Mono", fontSize: 5.8, color: C.ink4, marginLeft: 2 }}>{refs(b.sourceIds, 1)}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Scopes */}
        {guide.scopes.items.length > 0 && (
          <View style={{ marginTop: 10 }} wrap={false}>
            <Text style={s.h2}>Scopes -&gt; needs review?{guide.scopes.items.some((x) => x.scope.startsWith("https://www.googleapis.com/auth/")) ? "  (prefix: googleapis.com/auth/)" : ""}</Text>
            <View style={[s.row, { flexWrap: "wrap" }]}>
            {guide.scopes.items.map((sc, i) => (
              <View key={sc.scope} style={[s.row, { width: "50%", alignItems: "center", borderBottomWidth: 0.5, borderColor: C.line, paddingVertical: 1.8, paddingRight: i % 2 === 0 ? 10 : 0, paddingLeft: i % 2 === 1 ? 10 : 0 }]}>
                <Text style={{ flex: 1, fontFamily: "JetBrains Mono", fontSize: 6.8 }}>{sc.scope.replace("https://www.googleapis.com/auth/", "")}</Text>
                <Text style={[s.tag, sc.needsReview ? { backgroundColor: C.ink, color: "#fff" } : { color: C.ink }, { width: 26, textAlign: "center" }]}>
                  {sc.needsReview ? "Yes" : "No"}
                </Text>
              </View>
            ))}
            </View>
          </View>
        )}

        {/* Sources, legend, link + QR */}
        <View style={[s.row, { marginTop: 10, borderTopWidth: 1, borderColor: C.ink, paddingTop: 6 }]} wrap={false}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[s.label, { marginBottom: 3 }]}>Sources</Text>
            <View style={[s.row, { flexWrap: "wrap" }]}>
              {guide.sources.map((src, i) => (
                <Link key={src.id} src={src.url} style={{ width: "33.3%", fontSize: 5.6, color: C.ink3, textDecoration: "none", marginBottom: 0.8, paddingRight: 5 }}>
                  [{i + 1}] {shortUrl(src.url, 34)}
                </Link>
              ))}
            </View>
            <View style={[s.row, { marginTop: 6, alignItems: "center", flexWrap: "wrap" }]}>
              {(["tested", "documented", "community", "inferred"] as Confidence[]).map((c) => (
                <View key={c} style={[s.row, { alignItems: "center", marginRight: 10 }]}>
                  <ConfIcon c={c} size={7} />
                  <Text style={[s.label, { marginLeft: 3, color: C.ink2 }]}>{c === "community" ? "community-reported" : c}</Text>
                </View>
              ))}
              <Text style={[s.label, { color: C.ink2 }]}>verified {guide.lastVerified}</Text>
            </View>
            {guide.openQuestions.length > 0 && (
              <Text style={{ fontSize: 7, color: C.ink3, marginTop: 4 }}>{guide.openQuestions.length} open questions are listed in the full guide.</Text>
            )}
          </View>
          <View style={{ width: 130, alignItems: "flex-end" }}>
            <Image src={qr} style={{ width: 56, height: 56 }} />
            <Link src={url} style={{ fontSize: 6, color: C.accent, textDecoration: "none", marginTop: 3, textAlign: "right" }}>
              {shortUrl(url)}
            </Link>
            <Text style={[s.label, { fontSize: 5.6, marginTop: 1 }]}>Full guide</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}

function GateCell({ label, gate, last }: { label: string; gate: Gate; last: boolean }) {
  const fill =
    gate.status === "gated"
      ? { backgroundColor: C.ink, color: "#fff" }
      : gate.status === "review"
        ? { backgroundColor: "#d6d6d6", color: C.ink }
        : gate.status === "n/a"
          ? { borderColor: C.ink4, color: C.ink4 }
          : { color: C.ink };
  return (
    <View style={{ flex: 1, padding: 7, borderRightWidth: last ? 0 : 0.75, borderColor: C.line }}>
      <Text style={[s.label, { fontSize: 6.2 }]}>{label}</Text>
      <View style={[s.row, { marginTop: 4 }]}>
        <Text style={[s.tag, fill]}>{gate.status}</Text>
      </View>
      <Rich text={gate.note} style={{ fontSize: 7.4, color: C.ink2, marginTop: 4, lineHeight: 1.3 }} />
    </View>
  );
}

function OwnerTag({ owner }: { owner: Step["owner"] }) {
  return (
    <Text style={[s.tag, { marginLeft: 6 }, owner === "you" ? { color: C.ink } : { backgroundColor: C.ink, color: "#fff" }]}>
      {owner === "agent+you" ? "agent+you" : owner}
    </Text>
  );
}

function OwnerCol({ title, items, total, dark }: { title: string; items: string[]; total: number; dark?: boolean }) {
  return (
    <View style={{ flex: 1, padding: 8 }}>
      <View style={[s.row, { alignItems: "center", marginBottom: 4 }]}>
        <Text style={[s.tag, dark ? { backgroundColor: C.ink, color: "#fff" } : { color: C.ink }]}>{dark ? "Agent" : "You"}</Text>
        <Text style={{ fontSize: 9, fontWeight: 600, marginLeft: 5 }}>{title}</Text>
      </View>
      {items.map((t, i) => (
        <View key={i} style={[s.row, { marginTop: 2 }]}>
          <Text style={{ width: 8, color: C.ink4, fontSize: 8 }}>-</Text>
          <Text style={{ flex: 1, fontSize: 8.5, color: C.ink2 }}>{clean(t)}</Text>
        </View>
      ))}
      {total > items.length && <Text style={[s.label, { marginTop: 3 }]}>+ {total - items.length} more in the checklist</Text>}
    </View>
  );
}
