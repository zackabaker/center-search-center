import { inspectionHistory } from '@/lib/index-health';
import type { GscSnapshot } from '@/lib/gsc';
export default async function IndexHealth({ gsc }: { gsc: GscSnapshot | null }) {
  const history = await inspectionHistory();
  const rows = [
    ...new Map(
      history
        .flatMap((s) => s.rows)
        .reverse()
        .map((r) => [r.path, r]),
    ).values(),
  ];
  const issues = rows.filter((r) => r.conflict || r.verdict !== 'PASS');
  const missed =
    gsc?.queries.filter((q) => !q.clicks && q.impressions > 0).sort((a, b) => b.impressions - a.impressions) ?? [];
  return (
    <div className="my-4 text-sm space-y-3">
      <h3 className="font-semibold">Index coverage · rotating sample</h3>
      {history[0]?.error && (
        <p>
          {history[0].day} · {history[0].error}
        </p>
      )}
      {rows.length ? (
        <>
          <p>
            Latest result for each sampled URL over {history.length} runs. Counts show Google’s passing checks over
            URLs inspected.
          </p>
          <ul className="flex flex-wrap gap-4">
            {[...new Set(rows.map((r) => r.section))].map((k) => {
              const set = rows.filter((r) => r.section === k);
              return (
                <li key={k}>
                  {k}{' '}
                  <strong>
                    {set.filter((r) => r.verdict === 'PASS').length}/{set.length}
                  </strong>
                </li>
              );
            })}
          </ul>
          <details>
            <summary className="cursor-pointer underline">
              {issues.length} exceptions or canonical conflicts
            </summary>
            {issues.map((r) => (
              <p className="my-2 break-words" key={r.path}>
                <a className="underline" href={r.path}>
                  {r.path}
                </a>{' '}
                · {r.status} {r.conflict && ` · canonical ${r.conflict}`}
              </p>
            ))}
          </details>
          <details>
            <summary className="cursor-pointer">Sample history</summary>
            {history.map((s) => (
              <p key={s.day}>
                {s.day} · {s.rows.filter((r) => r.verdict === 'PASS').length}/{s.rows.length} passing {s.error}
              </p>
            ))}
          </details>
        </>
      ) : (
        !history.length && <p>Waiting for the first daily URL Inspection sample.</p>
      )}
      {gsc && (
        <details>
          <summary className="cursor-pointer underline">
            Queries with impressions and no clicks ({missed.length})
          </summary>
          <p>
            Top 20 by impressions in the latest snapshot.{' '}
            {gsc.capped?.length ? `Row limit reached for ${gsc.capped.join(', ')}.` : ''}
          </p>
          {missed.slice(0, 20).map((q) => (
            <p key={q.key}>
              {q.key} · {q.impressions} impressions · position {q.position.toFixed(1)}
            </p>
          ))}
        </details>
      )}
    </div>
  );
}
