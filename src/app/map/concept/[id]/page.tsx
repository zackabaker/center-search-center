import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ROLES, archiveMap, yearOf } from '@/lib/archive-map';
import { EYEBROW, H2, HowKey, NOTE, Sentence } from '../../ui';

// One concept: where it comes from and how its use moves over the years
// (view 1), and the concepts it is worked out with, one step out (view 3).

export default async function ConceptMapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const map = archiveMap();
  const c = map.concepts.get(id);
  if (!c) notFound();
  const title = (slug: string) => map.texts.get(slug)?.title ?? slug;
  const date = (slug: string) => map.texts.get(slug)?.date ?? '';

  const mentions = map.mentions
    .filter((m) => m.conceptId === id)
    .map((m) => ({ ...m, y: yearOf(date(m.slug)) }))
    .sort((a, b) => (a.y ?? 9999) - (b.y ?? 9999));
  const dated = mentions.filter((m) => m.y !== null);
  const isRef = c.kind === 'person' || c.kind === 'work';
  const STANCES = ['builds on', 'argues with', 'discusses'];
  const refs = map.references
    .filter((r) => r.refId === id)
    .map((r) => ({ ...r, y: yearOf(date(r.slug)) }))
    .sort((a, b) => (a.y ?? 9999) - (b.y ?? 9999));
  const allYears = [...map.texts.values()].map((t) => yearOf(t.date)).filter((y): y is number => y !== null);
  const y0 = Math.floor(Math.min(...allYears)), y1 = Math.ceil(Math.max(...allYears) + 0.01);

  // timeline geometry
  const W = 720, L = 86, R = 14, rowH = 26, top = 8;
  const H = top + ROLES.length * rowH + 26;
  const x = (y: number) => L + ((y - y0) / (y1 - y0)) * (W - L - R);
  const firstSlug = c.firstUse?.slug ?? dated[0]?.slug;

  // neighbours, one step out
  type N = { id: string; stated: { phrase: string; slug: string; sentence: string }[]; shared: number };
  const nb = new Map<string, N>();
  const get = (k: string) => nb.get(k) ?? nb.set(k, { id: k, stated: [], shared: 0 }).get(k)!;
  const name = (k: string) => map.concepts.get(k)?.name ?? k;
  for (const l of map.conceptLinks) {
    if (l.a !== id && l.b !== id) continue;
    get(l.a === id ? l.b : l.a).stated.push({ phrase: `${name(l.a)} ${l.kind} ${name(l.b)}`, slug: l.slug, sentence: l.sentence });
  }
  const mine = new Set(mentions.map((m) => m.slug));
  const sharedCount = new Map<string, Set<string>>();
  for (const m of map.mentions) {
    if (m.conceptId === id || !mine.has(m.slug)) continue;
    (sharedCount.get(m.conceptId) ?? sharedCount.set(m.conceptId, new Set()).get(m.conceptId)!).add(m.slug);
  }
  for (const [k, s] of sharedCount) if (nb.has(k) || s.size >= 2) get(k).shared = s.size;
  const neighbours = [...nb.values()].filter((n) => map.concepts.has(n.id))
    .sort((a, b) => b.stated.length - a.stated.length || b.shared - a.shared).slice(0, 10);
  const cx = 360, cy = 190, rx = 250, ry = 140;
  const at = (i: number) => {
    const a = -Math.PI / 2 + (i / Math.max(1, neighbours.length)) * 2 * Math.PI;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as const;
  };

  return (
    <>
      <Link href="/map" className={EYEBROW + ' hover:text-[var(--accent)]'}>Archive map · concept</Link>
      <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold leading-tight text-gray-900 dark:text-white">{c.name}</h1>
      <p className={NOTE + ' mt-2'}>
        {isRef
          ? `${c.kind === 'work' && c.author ? `${c.author}. ` : ''}${new Set(refs.map((r) => r.slug)).size} texts engage with ${c.kind === 'person' ? 'this writer' : 'this work'}.`
          : `${new Set(mentions.map((m) => m.slug)).size} texts work on it.`}
      </p>

      {c.firstUse && (
        <section className="mt-6">
          <p className={EYEBROW}>First use</p>
          <Sentence slug={c.firstUse.slug} sentence={c.firstUse.sentence} title={title(c.firstUse.slug)} date={c.firstUse.date} />
        </section>
      )}
      {c.definition && (
        <section className="mt-6">
          <p className={EYEBROW}>Defined</p>
          <Sentence slug={c.definition.slug} sentence={c.definition.sentence} title={title(c.definition.slug)} date={date(c.definition.slug)} />
        </section>
      )}

      {isRef ? (
        <>
          <h2 className={H2}>Over the years</h2>
          <p className={NOTE}>Each mark is a text, placed by its date and by how it takes the {c.kind === 'person' ? 'writer' : 'work'} up.</p>
          <div className="mt-3 overflow-x-auto">
            <svg viewBox={`0 0 ${W} ${top + 3 * rowH + 26}`} className="w-full min-w-[560px]" role="img" aria-label={`Texts that engage with ${c.name}, by year`}>
              {STANCES.map((r, i) => (
                <g key={r}>
                  <line x1={L} x2={W - R} y1={top + i * rowH + rowH / 2} y2={top + i * rowH + rowH / 2} stroke="currentColor" strokeOpacity="0.12" />
                  <text x={L - 10} y={top + i * rowH + rowH / 2 + 4} textAnchor="end" fontSize="11" fill="currentColor" opacity="0.7">{r}</text>
                </g>
              ))}
              {Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i).filter((y) => y % 2 === 0).map((y) => (
                <text key={y} x={x(y)} y={top + 3 * rowH + 20} textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.6">{y}</text>
              ))}
              {refs.filter((r) => r.y !== null).map((r, i) => (
                <a key={i} href={`#r-${refs.indexOf(r)}`}>
                  <title>{`${title(r.slug)} (${date(r.slug)}): ${r.sentence}`}</title>
                  <circle cx={x(r.y!)} cy={top + STANCES.indexOf(r.stance) * rowH + rowH / 2} r="4.5" fill="var(--accent)" fillOpacity="0.75" />
                </a>
              ))}
            </svg>
          </div>
          <ol className="mt-4 border-t border-gray-900 dark:border-gray-200">
            {refs.map((r, i) => (
              <li key={i} id={`r-${i}`} className="py-4 border-b border-gray-200 dark:border-gray-700 scroll-mt-24 target:bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]">
                <p className="flex flex-wrap items-baseline gap-x-3 text-sm">
                  <span className="tabular-nums text-gray-500 dark:text-gray-400">{date(r.slug) || 'undated'}</span>
                  <Link href={`/map/text/${r.slug}`} prefetch={false} className="font-serif text-lg font-semibold text-gray-900 dark:text-gray-100 hover:text-[var(--accent)]">{title(r.slug)}</Link>
                  <span className={EYEBROW}>{r.stance}</span>
                </p>
                <Sentence slug={r.slug} sentence={r.sentence} />
              </li>
            ))}
          </ol>
        </>
      ) : (
        <>
      <h2 className={H2}>Over the years</h2>
      <p className={NOTE}>Each mark is a text, placed by its date and by what the text does with the concept. Tap a mark for its sentence.</p>
      <div className="mt-3 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[560px]" role="img" aria-label={`Texts that work on ${c.name}, by year`}>
          {ROLES.map((r, i) => (
            <g key={r}>
              <line x1={L} x2={W - R} y1={top + i * rowH + rowH / 2} y2={top + i * rowH + rowH / 2} stroke="currentColor" strokeOpacity="0.12" />
              <text x={L - 10} y={top + i * rowH + rowH / 2 + 4} textAnchor="end" fontSize="11" fill="currentColor" opacity="0.7">{r}</text>
            </g>
          ))}
          {Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i).filter((y) => y % 2 === 0).map((y) => (
            <g key={y}>
              <line x1={x(y)} x2={x(y)} y1={top} y2={H - 22} stroke="currentColor" strokeOpacity="0.08" />
              <text x={x(y)} y={H - 6} textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.6">{y}</text>
            </g>
          ))}
          {dated.map((m, i) => {
            const row = ROLES.indexOf(m.role as (typeof ROLES)[number]);
            const yy = top + row * rowH + rowH / 2;
            const first = m.slug === firstSlug;
            return (
              <a key={i} href={`#m-${mentions.indexOf(m)}`}>
                <title>{`${title(m.slug)} (${date(m.slug)}): ${m.sentence}`}</title>
                <circle cx={x(m.y!)} cy={yy} r="11" fill="transparent" />
                <circle cx={x(m.y!)} cy={yy} r={first ? 6 : 4.5} fill="var(--accent)" fillOpacity={first ? 1 : 0.75} />
                {first && <circle cx={x(m.y!)} cy={yy} r="9.5" fill="none" stroke="var(--accent)" strokeWidth="1.2" />}
              </a>
            );
          })}
        </svg>
      </div>
      <ol className="mt-4 border-t border-gray-900 dark:border-gray-200">
        {mentions.map((m, i) => (
          <li key={i} id={`m-${i}`} className="py-4 border-b border-gray-200 dark:border-gray-700 scroll-mt-24 target:bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]">
            <p className="flex flex-wrap items-baseline gap-x-3 text-sm">
              <span className="tabular-nums text-gray-500 dark:text-gray-400">{date(m.slug) || 'undated'}</span>
              <Link href={`/map/text/${m.slug}`} prefetch={false} className="font-serif text-lg font-semibold text-gray-900 dark:text-gray-100 hover:text-[var(--accent)]">{title(m.slug)}</Link>
              <span className={EYEBROW}>{m.role}</span>
            </p>
            <Sentence slug={m.slug} sentence={m.sentence} />
          </li>
        ))}
      </ol>

        </>
      )}

      {!isRef && <h2 className={H2}>Worked out with</h2>}
      {isRef ? null : neighbours.length === 0 ? (
        <p className={NOTE}>No text read so far relates it to another concept in a sentence.</p>
      ) : (
        <>
          <p className={NOTE}>One step out. Choose a concept to put it in the middle.</p>
          <HowKey />
          <div className="mt-2 overflow-x-auto">
            <svg viewBox="0 0 720 380" className="w-full min-w-[520px]" role="img" aria-label={`Concepts related to ${c.name}`}>
              {neighbours.map((n, i) => {
                const [nx, ny] = at(i);
                const stated = n.stated.length > 0;
                return (
                  <line key={n.id} x1={cx} y1={cy} x2={nx} y2={ny} stroke="currentColor"
                    strokeWidth={stated ? 1.6 : 1.2} strokeOpacity={stated ? 0.7 : 0.35} strokeDasharray={stated ? undefined : '3 4'} />
                );
              })}
              <ellipse cx={cx} cy={cy} rx="74" ry="24" fill="var(--background)" stroke="var(--accent)" strokeWidth="1.5" />
              <text x={cx} y={cy + 5} textAnchor="middle" fontSize="14" fontWeight="600" fill="currentColor" className="font-serif">{c.name.length > 20 ? c.name.slice(0, 19) + '…' : c.name}</text>
              {neighbours.map((n, i) => {
                const [nx, ny] = at(i);
                const label = name(n.id);
                return (
                  <a key={n.id} href={`/map/concept/${n.id}`}>
                    <rect x={nx - 62} y={ny - 12} width="124" height="24" rx="2" fill="var(--background)" />
                    <text x={nx} y={ny + 4.5} textAnchor="middle" fontSize="12.5" fill="var(--accent)" className="font-serif">{label.length > 20 ? label.slice(0, 19) + '…' : label}</text>
                  </a>
                );
              })}
            </svg>
          </div>
          <ul className="mt-2 border-t border-gray-900 dark:border-gray-200">
            {neighbours.map((n) => (
              <li key={n.id} className="py-4 border-b border-gray-200 dark:border-gray-700">
                <Link href={`/map/concept/${n.id}`} prefetch={false} className="font-serif text-lg font-semibold text-gray-900 dark:text-gray-100 hover:text-[var(--accent)]">{name(n.id)}</Link>
                {n.stated.map((s, i) => (
                  <div key={i} className="mt-2">
                    <p className={EYEBROW}>{s.phrase}</p>
                    <Sentence slug={s.slug} sentence={s.sentence} title={title(s.slug)} date={date(s.slug)} />
                  </div>
                ))}
                {n.stated.length === 0 && <p className={NOTE + ' mt-1'}>Worked on in {n.shared} of the same texts. No sentence relating the two has been recorded.</p>}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
