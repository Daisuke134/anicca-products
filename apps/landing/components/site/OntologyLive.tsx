"use client";

import { useEffect, useState } from "react";

// Live ontology, shown on the homepage itself — no digging, no second page.
// Data: /open/ontology-graph.json (refreshed hourly). Snapshot below is the
// measured 2026-12-14 00:14 JST state, used until the fetch lands.
type Node = { id: string; type: string; name: string; status: string };
type Platform = {
  name: string;
  connection_status: string;
  fresh_rate: number | null;
  observations: number;
};
type Graph = {
  updated_at: string;
  totals: {
    objects: number;
    links: number;
    fully_connected_surfaces: number;
    observations_by_freshness: { fresh: number; stale: number; disconnected: number };
  };
  nodes: Node[];
  platforms: Platform[];
};

const SNAPSHOT: Graph = {
  updated_at: "2026-12-14 00:14 JST",
  totals: {
    objects: 1039,
    links: 2160,
    fully_connected_surfaces: 0,
    observations_by_freshness: { fresh: 135, stale: 11, disconnected: 94 },
  },
  nodes: [],
  platforms: [],
};

const DOT: Record<string, string> = {
  connected: "#25b159",
  live: "#25b159",
  stale: "#e8a13a",
  disconnected: "#d64545",
  hub: "#0088ff",
  unknown: "#c9c9cc",
};

export default function OntologyLive({ locale }: { locale: "en" | "ja" }) {
  const [g, setG] = useState<Graph>(SNAPSHOT);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let on = true;
    const load = () =>
      fetch("/open/ontology-graph.json", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((d: Graph) => {
          if (on && d && d.totals) {
            setG(d);
            setLive(true);
          }
        })
        .catch(() => {});
    load();
    const t = setInterval(load, 15 * 60 * 1000);
    return () => {
      on = false;
      clearInterval(t);
    };
  }, []);

  const ja = locale === "ja";
  const counts = g.nodes.reduce<Record<string, number>>((a, n) => {
    a[n.status] = (a[n.status] || 0) + 1;
    return a;
  }, {});
  const platforms = [...g.platforms]
    .filter((p) => p.observations > 0)
    .sort((a, b) => (b.fresh_rate ?? 0) - (a.fresh_rate ?? 0))
    .slice(0, 8);
  const f = g.totals.observations_by_freshness;

  return (
    <div className="onto">
      <div className="onto-head">
        <span className="onto-live">
          <span className="onto-pulse" aria-hidden="true" />
          {live ? (ja ? "ライブ" : "Live") : ja ? "最新スナップショット" : "Latest snapshot"}
        </span>
        <span className="onto-updated">{g.updated_at}</span>
      </div>
      <div className="onto-stats">
        <div>
          <strong>{g.totals.objects.toLocaleString()}</strong>
          <span>{ja ? "オブジェクト" : "objects"}</span>
        </div>
        <div>
          <strong>{g.totals.links.toLocaleString()}</strong>
          <span>{ja ? "リンク" : "links"}</span>
        </div>
        <div>
          <strong>
            {f.fresh}/{f.fresh + f.stale + f.disconnected}
          </strong>
          <span>{ja ? "観測が新鮮" : "observations fresh"}</span>
        </div>
        <div>
          <strong>{g.totals.fully_connected_surfaces}</strong>
          <span>{ja ? "完全接続の面" : "fully connected surfaces"}</span>
        </div>
      </div>
      {g.nodes.length > 0 && (
        <>
          <div className="onto-dots" aria-label={ja ? "全ノードの接続状態" : "Connection state of every node"}>
            {g.nodes.map((n) => (
              <span
                key={n.id}
                className="onto-dot"
                style={{ background: DOT[n.status] || DOT.unknown }}
                title={`${n.type} · ${n.name} · ${n.status}`}
              />
            ))}
          </div>
          <div className="onto-legend">
            {(["connected", "stale", "disconnected", "unknown"] as const).map((s) => (
              <span key={s}>
                <i style={{ background: DOT[s] }} />
                {s} {counts[s] || 0}
              </span>
            ))}
          </div>
        </>
      )}
      {platforms.length > 0 && (
        <ul className="onto-platforms">
          {platforms.map((p) => (
            <li key={p.name}>
              <span className="onto-pname">
                <i style={{ background: DOT[p.connection_status] || DOT.unknown }} />
                {p.name}
              </span>
              <span className="onto-bar">
                <span style={{ width: `${Math.round((p.fresh_rate ?? 0) * 100)}%` }} />
              </span>
              <span className="onto-prate">{Math.round((p.fresh_rate ?? 0) * 100)}%</span>
            </li>
          ))}
        </ul>
      )}
      <p className="onto-note">
        {ja
          ? "誰・瞬間・執着・介入・反応を1つのグラフで結ぶ。完全接続0面も、そのまま表示する。"
          : "Who, moment, clinging, intervention and response in one graph. Zero fully connected surfaces, shown as it is."}{" "}
        <a href="/open">{ja ? "実数ダッシュボード" : "Open dashboard"}</a>
      </p>
    </div>
  );
}
