"use client";

import { useEffect, useState } from "react";

// Live ontology visualization on the main website (owner directive
// 2026-12-14: ontology shown on the website too, not buried).
// Data: /open/ontology-graph.json (hourly cron anicca-intervention-loop-open).
type Node = { id: string; type: string; name: string; status?: string };
type Platform = {
  id: string;
  name: string;
  connection_status: string;
  channels: number;
  observations: number;
  fresh: number;
  stale: number;
  disconnected: number;
};
type Graph = {
  updated_at: string;
  ontology_built_at: string;
  totals: {
    objects: number;
    links: number;
    objects_by_type: Record<string, number>;
    fully_connected_surfaces?: number;
    fully_connected_pct?: number;
  };
  nodes: Node[];
  edges: unknown[];
  platforms: Platform[];
};

const STATUS_COLOR: Record<string, string> = {
  live: "#2e9e5b",
  connected: "#2e9e5b",
  alive: "#2e9e5b",
  fresh: "#2e9e5b",
  stale: "#d99a26",
  "browser-only": "#d99a26",
  disconnected: "#c0392b",
  blocked: "#c0392b",
};

function color(status?: string) {
  return STATUS_COLOR[(status || "").toLowerCase()] || "#9aa0a6";
}

export default function OntologyLive({ locale }: { locale: "en" | "ja" }) {
  const [g, setG] = useState<Graph | null>(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/open/ontology-graph.json", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d) => alive && setG(d))
        .catch(() => alive && setErr(true));
    load();
    const t = setInterval(load, 15 * 60 * 1000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const ja = locale === "ja";
  const byType = g
    ? Object.entries(g.totals.objects_by_type).sort((a, b) => b[1] - a[1])
    : [];
  const named = g ? g.nodes.slice(0, 120) : [];

  return (
    <section id="ontology" aria-label={ja ? "オントロジー全体" : "The whole ontology"}>
      <div className="section-label">
        {ja ? "オントロジー全体 · ライブ" : "The whole ontology · live"}
      </div>
      <h2>
        {ja ? (
          <>
            全部つないで、
            <br />
            全部シミュレーションする。
          </>
        ) : (
          <>
            Everything connected.
            <br />
            Everything simulated.
          </>
        )}
      </h2>
      {!g && !err && <p className="body-copy">{ja ? "読み込み中…" : "Loading…"}</p>}
      {err && !g && (
        <p className="body-copy">
          {ja ? "データ取得待ち（未計測）。" : "Waiting for data (unmeasured)."}
        </p>
      )}
      {g && (
        <>
          <p className="body-copy">
            {g.totals.objects.toLocaleString()} {ja ? "オブジェクト" : "objects"} ·{" "}
            {g.totals.links.toLocaleString()} {ja ? "リンク" : "links"} · {g.nodes.length}{" "}
            {ja ? "ノード" : "named nodes"} · {g.edges.length} {ja ? "エッジ" : "edges"} ·{" "}
            {ja ? "更新" : "updated"} {g.updated_at}
          </p>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              margin: "16px 0",
            }}
          >
            {byType.map(([type, n]) => (
              <span
                key={type}
                style={{
                  border: "1px solid currentColor",
                  borderRadius: 999,
                  padding: "4px 12px",
                  fontSize: 14,
                }}
              >
                {type} ×{n}
              </span>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "6px 14px",
              fontSize: 14,
              lineHeight: 1.6,
            }}
          >
            {named.map((n) => (
              <span key={n.id} title={`${n.type} · ${n.status || "unknown"}`}>
                <span
                  aria-hidden="true"
                  style={{
                    display: "inline-block",
                    width: 9,
                    height: 9,
                    borderRadius: "50%",
                    background: color(n.status),
                    marginRight: 6,
                  }}
                />
                {n.name}
              </span>
            ))}
          </div>
          <p className="body-copy" style={{ marginTop: 16 }}>
            {ja ? "面ごとの接続: " : "Surfaces: "}
            {g.platforms
              .slice(0, 24)
              .map((p) => `${p.name} (${p.connection_status})`)
              .join(" · ")}
            {" — "}
            <a className="text-link" href="/open">
              {ja ? "全体を見る ↗" : "See the whole graph ↗"}
            </a>
          </p>
        </>
      )}
    </section>
  );
}
