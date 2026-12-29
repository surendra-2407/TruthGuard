export default function FactCheckPanel({ factChecks }) {
  return (
    <section className="theme-panel p-6 sm:p-8">
      <div className="theme-divider border-b pb-5">
        <p className="theme-accent text-xs uppercase tracking-[0.35em]">Google Fact Check</p>
        <h2 className="mt-2 font-display text-3xl">Claim reviews</h2>
      </div>

      {!factChecks?.length ? (
        <p className="theme-card-muted theme-text-secondary mt-6 rounded-3xl p-5 text-sm leading-6">
          No matching fact-check review was returned for the generated query.
        </p>
      ) : (
        <div className="mt-6 grid gap-4">
          {factChecks.map((item, index) => (
            <article key={`${item.reviewUrl}-${index}`} className="theme-card rounded-3xl p-5">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-semibold">{item.claim || "Claim review"}</p>
                  <p className="theme-text-secondary text-sm">{item.reviewSummary}</p>
                  <p className="theme-text-muted text-xs uppercase tracking-[0.25em]">{item.publisher}</p>
                </div>
                <span className="theme-card-solid inline-flex w-fit rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em]">
                  {item.rating}
                </span>
              </div>
              {item.reviewUrl ? (
                <a
                  href={item.reviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="theme-accent mt-4 inline-flex text-sm font-medium transition hover:opacity-80"
                >
                  Open review
                </a>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
