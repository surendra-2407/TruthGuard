import { useRef, useState } from "react";

export default function AnalyzerForm({ onSubmit, loading, requireAuth }) {
  const [form, setForm] = useState({
    title: "",
    url: "",
    text: ""
  });
  const [file, setFile] = useState(null);
  const fileInputRef = useRef(null);

  const updateField = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value
    }));
  };

  const loadSample = () => {
    setForm({
      title: "Claim about emergency vitamin cure",
      url: "",
      text:
        "A viral post claims a secret hospital study proved a homemade vitamin drink cures every respiratory illness within 24 hours, but no doctors or institutions are named."
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onSubmit({
      ...form,
      file
    });
  };

  return (
    <section className="theme-panel p-6 backdrop-blur sm:p-8">
      <div className="theme-divider flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="theme-accent text-xs uppercase tracking-[0.35em]">Analyze content</p>
          <h2 className="mt-2 font-display text-3xl">Paste text, add a URL, or upload a file</h2>
        </div>
        <button
          type="button"
          onClick={loadSample}
          className="theme-ghost-button rounded-full px-4 py-2 text-sm"
        >
          Load sample claim
        </button>
      </div>

      <form className="mt-6 grid gap-5" onSubmit={handleSubmit}>
        <div>
          <label className="label" htmlFor="title">
            Article title
          </label>
          <input
            id="title"
            name="title"
            value={form.title}
            onChange={updateField}
            placeholder="Headline or short summary"
            className="input-shell"
          />
        </div>

        <div>
          <label className="label" htmlFor="url">
            Article URL
          </label>
          <input
            id="url"
            name="url"
            value={form.url}
            onChange={updateField}
            placeholder="https://news-site.example/story"
            className="input-shell"
          />
        </div>

        <div>
          <label className="label" htmlFor="text">
            News text or claim
          </label>
          <textarea
            id="text"
            name="text"
            value={form.text}
            onChange={updateField}
            rows={8}
            placeholder="Paste the article body, a social claim, or a suspicious message."
            className="input-shell min-h-[180px] resize-y"
          />
        </div>

        <div>
          <label className="label" htmlFor="file">
            Optional file upload
          </label>
          <div className="theme-card-alt rounded-3xl border border-dashed p-4" style={{ borderColor: "var(--border-strong)" }}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium">Upload `.txt` or `.pdf`</p>
                <p className="theme-text-muted text-sm">
                  TruthGuard can extract content from uploaded notes or article exports.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="theme-primary-button rounded-full px-4 py-2 text-sm font-medium"
              >
                Choose file
              </button>
            </div>
            <input
              ref={fileInputRef}
              id="file"
              type="file"
              accept=".txt,.pdf,text/plain,application/pdf"
              className="hidden"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
            />
            {file ? <p className="theme-text-secondary mt-3 text-sm">Selected: {file.name}</p> : null}
          </div>
        </div>

        <div className="theme-divider flex flex-col gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="theme-text-secondary max-w-xl text-sm leading-6">
            {requireAuth
              ? "Sign in to run analyses and save them to your personal dashboard."
              : "Your result will include AI reasoning, source reputation, fact-checks, and coverage signals."}
          </p>
          <button
            type="submit"
            disabled={loading}
            className="theme-primary-button rounded-full px-6 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? "Analyzing..." : requireAuth ? "Sign in to analyze" : "Analyze credibility"}
          </button>
        </div>
      </form>
    </section>
  );
}
