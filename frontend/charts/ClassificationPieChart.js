import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { useTheme } from "../utils/theme";

const COLORS = {
  Real: "#0f766e",
  Fake: "#c75c3a",
  Misleading: "#d39d35"
};

export default function ClassificationPieChart({ counts }) {
  const { isDark } = useTheme();
  const data = [
    { name: "Real", value: counts?.Real || 0 },
    { name: "Fake", value: counts?.Fake || 0 },
    { name: "Misleading", value: counts?.Misleading || 0 }
  ];

  return (
    <div className="theme-panel p-6">
      <p className="theme-accent text-xs uppercase tracking-[0.35em]">Verdict mix</p>
      <h2 className="mt-2 font-display text-3xl">Fake vs real distribution</h2>
      <div className="mt-6 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={72} outerRadius={104} paddingAngle={4}>
              {data.map((entry) => (
                <Cell key={entry.name} fill={COLORS[entry.name]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? "#12203c" : "#ffffff",
                border: "none",
                borderRadius: "18px",
                color: isDark ? "#f8fbff" : "#10222f"
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {data.map((entry) => (
          <div key={entry.name} className="theme-card-muted rounded-2xl px-4 py-3">
            <p className="theme-text-muted text-xs uppercase tracking-[0.25em]">{entry.name}</p>
            <p className="mt-2 text-2xl font-display">{entry.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
