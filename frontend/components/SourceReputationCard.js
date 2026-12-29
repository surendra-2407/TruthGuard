export default function SourceReputationCard({ sourceReputation, scoreBreakdown, verificationQuery }) {
  return (
    <section className="theme-panel p-6 sm:p-8">
      <div className="theme-divider border-b pb-5">
        <p className="theme-accent text-xs uppercase tracking-[0.35em]">Source reputation</p>
        <h2 className="mt-2 font-display text-3xl">Publisher trust profile</h2>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="theme-card-alt rounded-3xl p-5">
          <p className="theme-text-muted text-xs uppercase tracking-[0.3em]">Domain</p>
          <p className="mt-2 text-xl font-medium">{sourceReputation?.domain || "No source URL"}</p>
          <p className="theme-text-secondary mt-3 text-sm leading-6">{sourceReputation?.rationale}</p>
        </div>
        <div className="theme-card-muted rounded-3xl p-5">
          <p className="theme-text-muted text-xs uppercase tracking-[0.3em]">Trust rating</p>
          <p className="mt-2 text-xl font-medium">{sourceReputation?.reputation || "Unknown"}</p>
          <p className="theme-text-secondary mt-1 text-sm">Score: {sourceReputation?.score ?? 50}/100</p>
          <p className="theme-text-muted mt-4 text-xs uppercase tracking-[0.3em]">Verification query</p>
          <p className="theme-text-secondary mt-2 text-sm">{verificationQuery || "No query generated"}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="theme-card-solid rounded-2xl px-4 py-4">
          <p className="theme-text-muted text-xs uppercase tracking-[0.25em]">AI</p>
          <p className="mt-2 text-2xl font-display">{scoreBreakdown?.ai ?? 0}</p>
        </div>
        <div className="theme-card-solid rounded-2xl px-4 py-4">
          <p className="theme-text-muted text-xs uppercase tracking-[0.25em]">Fact-check</p>
          <p className="mt-2 text-2xl font-display">{scoreBreakdown?.factCheck ?? 0}</p>
        </div>
        <div className="theme-card-solid rounded-2xl px-4 py-4">
          <p className="theme-text-muted text-xs uppercase tracking-[0.25em]">Coverage</p>
          <p className="mt-2 text-2xl font-display">{scoreBreakdown?.news ?? 0}</p>
        </div>
        <div className="theme-card-solid rounded-2xl px-4 py-4">
          <p className="theme-text-muted text-xs uppercase tracking-[0.25em]">Source</p>
          <p className="mt-2 text-2xl font-display">{scoreBreakdown?.source ?? 0}</p>
        </div>
      </div>
    </section>
  );
}
