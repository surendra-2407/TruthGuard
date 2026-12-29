import { PolarAngleAxis, RadialBar, RadialBarChart, ResponsiveContainer } from "recharts";

function tone(score) {
  if (score >= 70) {
    return "#0f766e";
  }

  if (score <= 40) {
    return "#c75c3a";
  }

  return "#d39d35";
}

export default function CredibilityGauge({ score }) {
  const chartData = [{ name: "score", value: score, fill: tone(score) }];

  return (
    <div className="theme-panel p-6">
      <p className="theme-accent text-xs uppercase tracking-[0.35em]">Credibility gauge</p>
      <div className="relative mt-4 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            data={chartData}
            startAngle={205}
            endAngle={-25}
            innerRadius="66%"
            outerRadius="100%"
            barSize={22}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
            <RadialBar background dataKey="value" cornerRadius={20} />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className="font-display text-6xl">{score}</p>
          <p className="theme-text-muted mt-2 text-sm uppercase tracking-[0.3em]">out of 100</p>
        </div>
      </div>
    </div>
  );
}
