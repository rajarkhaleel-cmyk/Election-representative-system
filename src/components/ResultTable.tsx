import { formatCell, isNumericColumn, titleCase } from "@/lib/format";
import type { Row } from "@/lib/types";
import { Empty } from "./States";

export function ResultTable({ rows, columns }: { rows: Row[]; columns?: string[] }) {
  if (rows.length === 0) return <Empty>The query returned no rows.</Empty>;
  const cols = columns ?? Object.keys(rows[0]);
  const numeric = new Set(cols.filter((c) => rows.some((r) => isNumericColumn(c, r[c]))));
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th className="num w-10">#</th>
            {cols.map((c) => (
              <th key={c} className={numeric.has(c) ? "num" : undefined} title={c}>
                {titleCase(c)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="num text-ink-subtle">{i + 1}</td>
              {cols.map((c) => {
                const v = r[c];
                const isCode = typeof v === "string" && /^(NA|PP|PS|PK|PB)-\d+$/.test(v);
                return (
                  <td
                    key={c}
                    className={
                      numeric.has(c)
                        ? "num"
                        : v === null
                          ? "font-mono text-xs text-ink-subtle"
                          : isCode
                            ? "font-mono text-brand-800"
                            : undefined
                    }
                  >
                    {formatCell(c, v)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
