import { verdictTone } from "../utils/formatters";

export default function ResultSummary({ result }) {
  return (
    <section className="theme-panel p-6 sm:p-8">
      <div className="theme-divider flex flex-col gap-4 border-b pb-6 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="theme-accent text-xs uppercase tracking-[0.35em]">Analysis verdict</p>
          <h2 className="mt-2 font-display text-3xl">{result.article?.title}</h2>
          <p className="theme-text-secondary mt-3 max-w-3xl text-sm leading-6">{result.explanation}</p>
        </div>
        <span className={`inline-flex w-fit rounded-full px-4 py-2 text-sm font-semibold ${verdictTone(result.verdict)}`}>
          {result.verdict}
        </span>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="theme-card-muted rounded-3xl p-5">
          <p className="theme-text-muted text-xs uppercase tracking-[0.3em]">Credibility score</p>
          <p className="mt-2 font-display text-4xl">{result.credibilityScore}</p>
        </div>
        <div className="theme-card-alt rounded-3xl p-5">
          <p className="theme-text-muted text-xs uppercase tracking-[0.3em]">AI prediction</p>
          <p className="mt-2 text-xl font-medium">{result.aiPrediction?.prediction}</p>
          <p className="theme-text-secondary mt-1 text-sm">{result.aiPrediction?.confidence}% confidence</p>
        </div>
        <div className="theme-card-muted rounded-3xl p-5">
          <p className="theme-text-muted text-xs uppercase tracking-[0.3em]">Source reputation</p>
          <p className="mt-2 text-xl font-medium">
            {result.sourceReputation?.reputation || "Unknown"}
          </p>
          <p className="theme-text-secondary mt-1 text-sm">{result.sourceReputation?.domain || "No domain"}</p>
        </div>
      </div>

      <div className="theme-card-solid mt-6 rounded-3xl p-5">
        <p className="theme-text-muted text-xs uppercase tracking-[0.3em]">AI reasoning</p>
        <p className="theme-text-secondary mt-3 text-sm leading-6">{result.aiPrediction?.explanation}</p>
        {result.aiPrediction?.highlightedSignals?.length ? (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {result.aiPrediction.highlightedSignals.map((signal) => (
              <li key={signal} className="theme-card-muted theme-text-secondary rounded-2xl px-4 py-3 text-sm">
                {signal}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
