"use client";

import dynamic from "next/dynamic";

// PDF parsing, Canvas effects, file input and speech synthesis are browser-only.
// Prerender only the loading shell rather than executing the listening studio.
const ListeningStudio = dynamic(
  () => import("@/components/listening-studio").then(mod => mod.ListeningStudio),
  {
    ssr: false,
    loading: () => (
      <main className="main-container" aria-busy="true" role="status">
        <section className="hero" style={{display:"block"}}>
          <p className="hero-label">PDF Voice</p>
          <h1>Turn reading into <span>listening.</span></h1>
          <p style={{marginTop:16,color:"var(--muted)"}}>Loading your listening studio…</p>
        </section>
      </main>
    ),
  },
);

export default function Home() {
  return <ListeningStudio />;
}
