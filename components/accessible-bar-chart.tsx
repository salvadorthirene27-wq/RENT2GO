export type ChartDatum = { label: string; value: number; detail?: string };

export function AccessibleBarChart({ title, data, format = (value) => String(value) }: { title: string; data: ChartDatum[]; format?: (value: number) => string }) {
  const max = Math.max(1, ...data.map((item) => Math.abs(item.value)));
  return <div className="accessible-chart" role="img" aria-label={`${title}. ${data.map((item) => `${item.label}: ${format(item.value)}`).join("; ")}`}><div className="accessible-chart__bars" aria-hidden="true">{data.map((item) => <div className="accessible-chart__row" key={item.label}><span>{item.label}</span><i><b style={{ width: `${Math.max(2, Math.abs(item.value) / max * 100)}%` }} /></i><strong>{format(item.value)}</strong></div>)}</div><table className="sr-only"><caption>{title}</caption><thead><tr><th>Category</th><th>Value</th><th>Details</th></tr></thead><tbody>{data.map((item) => <tr key={item.label}><th>{item.label}</th><td>{format(item.value)}</td><td>{item.detail || ""}</td></tr>)}</tbody></table></div>;
}
