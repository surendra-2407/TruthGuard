export default function NewsCoveragePanel({ newsMatches }) {
  return (
    <section className="theme-panel p-6 sm:p-8">
      <div className="theme-divider border-b pb-5">
        <p className="theme-accent text-xs uppercase tracking-[0.35em]">NewsAPI Coverage</p>
        <h2 className="mt-2 font-display text-3xl">Trusted reporting signals</h2>
      </div>

      {!newsMatches?.length ? (
        <p className="theme-card-muted theme-text-secondary mt-6 rounded-3xl p-5 text-sm leading-6">
          No matching coverage was returned from NewsAPI for the verification query.
        </p>
      ) : (
        <div className="mt-6 grid gap-4">
          {newsMatches.map((item) => (
            <article key={item.url} className="theme-card-solid rounded-3xl p-5">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="theme-text-secondary mt-2 text-sm leading-6">{item.description}</p>
                  <p className="theme-text-muted mt-3 text-xs uppercase tracking-[0.25em]">{item.source}</p>
                </div>
                <span
                  className={`inline-flex w-fit rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] ${
                    item.isTrusted ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"
                  }`}
                >
                  {item.isTrusted ? "Trusted source" : "Related source"}
                </span>
              </div>
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="theme-accent mt-4 inline-flex text-sm font-medium transition hover:opacity-80"
              >
                Read coverage
              </a>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
