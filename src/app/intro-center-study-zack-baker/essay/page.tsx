import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import SceneFigure from '@/components/SceneFigure';
import { Q, inline, paragraphs } from '@/components/TalkMarkup';
import { isOwner } from '@/lib/analytics-auth';
import { getPostMeta } from '@/lib/post-meta';
import { TALK_BLOCKS, TALK_PATH, talkDraft } from '@/lib/talk-edits';

// Prototype (owner only, 2026-12-10): one section of the talk, IV, laid out as
// a visual essay instead of transcript-and-slides. The words are the talk's
// own (the draft where there is one). The slides of this section are replaced
// by one figure that follows the reading; each quotation names its source.

export const metadata: Metadata = { title: 'The Originary Scene (prototype)', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const SECTIONS = ['What Is Center Study?', 'The Lineage', 'The Paradox of the First Word', 'The Originary Scene', 'Center Study as Idiom Laboratory', 'What Is to Be Done?'];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

// Slide 15's four frames, with the pecking order before and the history after.
const STAGES = [
  { label: 'The pecking order', line: 'It’s the alpha beating the beta for the meat.' },
  { label: 'Convergence', line: 'Everyone reaches for the same object at once. The pecking order collapses.' },
  { label: 'The aborted gesture', line: 'One hand stops. Seen by all, the stop is imitated. Each hand stops.' },
  { label: 'The first sign', line: 'Grasping becomes pointing. The object is now the center: sacred, shared, untouchable.' },
  { label: 'Deferral', line: 'Violence deferred, not resolved. The first sign is the Name-of-God.' },
  { label: 'The center, through history', line: '' },
];
// Slide 16.
const ERAS = [
  { name: 'Ritual center', quote: 'those on the periphery model themselves on the center' },
  { name: 'Big Man', quote: 'seizes the ritual center' },
  { name: 'Chiefs, kings', quote: 'who can be sacrificed by the people' },
  { name: 'Empire', quote: 'who can demand sacrifices from the people' },
  { name: 'The state', quote: 'phantom sovereign, an empty center' },
  { name: 'Central intelligence', quote: 'data exchange with the central intelligence' },
];
// Which stage of the figure each paragraph of the section belongs to.
const STAGE_OF: Record<string, number> = {
  p25: 0, p26: 0, p27: 0, p28: 0, p29: 1, p30: 1, p31: 2, p32: 3, p33: 3, quote: 3, p34: 4, p35: 4, p36: 4, p37: 5,
};

const P_CLASS = 'font-serif text-[1.1875rem] leading-[1.65] text-gray-900 dark:text-gray-100';

export default async function EssayPrototype() {
  const h = await headers();
  if (process.env.NODE_ENV === 'production' && !isOwner(new Request(`https://center.study${TALK_PATH}/essay`, { headers: { cookie: h.get('cookie') ?? '' } }))) notFound();
  const draft = await talkDraft();
  const from = TALK_BLOCKS.findIndex((b) => b.id === 'h04');
  const to = TALK_BLOCKS.findIndex((b) => b.id === 'h05');
  const blocks = TALK_BLOCKS.slice(from + 1, to).filter((b) => b.kind === 'p');
  const sources = new Map<string, string>();
  for (const b of blocks) for (const l of b.links ?? []) if (l.kind === 'q' && l.slug) sources.set(l.slug, getPostMeta(l.slug)?.title ?? l.slug);
  sources.set('anthropomorphics-origin-and-hypothesis', getPostMeta('anthropomorphics-origin-and-hypothesis')?.title ?? 'Origin and Hypothesis');

  return (
    <main id="essay-iv" className="mx-auto w-full max-w-6xl px-4 pb-24">
      <p className="mt-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
        Prototype of one section. Only you can see this page. <Link href={TALK_PATH} className="underline">The public talk</Link>
      </p>

      <nav aria-label="Sections of the talk" className="mt-6 flex flex-wrap gap-x-5 gap-y-1 border-y border-gray-300 py-2.5 text-sm dark:border-gray-700">
        {SECTIONS.map((s, i) => (
          <span key={s} className={i === 3 ? 'font-semibold text-gray-900 dark:text-gray-100' : 'text-gray-400 dark:text-gray-500'}>
            <span className={`mr-1.5 ${i === 3 ? 'text-[var(--accent)]' : ''}`}>{ROMAN[i]}</span>{s}
          </span>
        ))}
      </nav>

      <header className="mt-12 max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">IV</p>
        <h1 className="mt-2 font-serif text-4xl font-bold leading-[1.05] sm:text-5xl">{(draft.h04 ?? 'IV. The Originary Scene').replace(/^IV\.\s*/, '')}</h1>
      </header>

      <div className="mt-10 lg:grid lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] lg:gap-16">
        <div className="sticky top-[49px] z-10 -mx-4 bg-[var(--background)] px-4 pb-3 pt-3 lg:order-2 lg:top-24 lg:mx-0 lg:self-start lg:px-0 lg:pt-0">
          <div className="mx-auto max-w-[19rem] lg:max-w-md">
            <SceneFigure stages={STAGES} eras={ERAS} scope="#essay-iv" />
          </div>
        </div>

        <div className="mt-6 space-y-7 lg:order-1 lg:mt-0">
          {blocks.map((b) => (
            <div key={b.id} data-stage={STAGE_OF[b.id] ?? 0} className="space-y-7">
              {paragraphs(draft[b.id] ?? b.text).map((t, i) => <p key={i} className={P_CLASS}>{inline(t, b.links ?? [])}</p>)}
              {b.id === 'p33' && (
                <blockquote data-stage={STAGE_OF.quote} className="border-l-2 border-[var(--accent)] pl-5 font-serif text-[1.0625rem] leading-[1.6] text-gray-800 dark:text-gray-200">
                  <p>
                    Gans assumes that the mimetic crisis is organized around some object of appetitive attention—most likely some food source, perhaps a recent kill. Ordinarily, among the higher primate species, the object would be consumed in order, first by the Alpha animal, then by the Beta, and so on. But on this occasion, the mimetic rivalry induced by the object overrides the pecking order as all members of the group move toward the object at the center. Appetite becomes “desire,” that is, a social phenomenon involving one’s relation to others and not merely the object itself.
                  </p>
                  <p className="mt-4">
                    Desire intensifies the mimetic crisis. However, within the group, some member hesitates, presumably out of something like terror (“anxiety” would not be quite right here), is seen by others to hesitate, and is imitated by others. The gesture indicates a renunciation, perhaps momentary (but that is enough), of the desired object. This, what Gans calls “the gesture of aborted appropriation,” is the first sign. The rivalrous imitation that first propels the group toward center and potentially cataclysmic violence is converted into a pacifying imitation that de-escalates the crisis; the order provided by the animal pecking order is replaced by an order mediated by the sign, which defers violence through representation. A new species is born: the human, the only species, as Gans puts it, that poses a greater danger to its own survival than is posed to it by anything in its environment.
                  </p>
                  <footer className="mt-3 font-sans text-sm text-[var(--ink-2)]">
                    <Q slug="anthropomorphics-origin-and-hypothesis" q="some member hesitates, presumably out of something like terror"><em>Anthropomorphics</em>, “Origin and Hypothesis”</Q>
                  </footer>
                </blockquote>
              )}
            </div>
          ))}

          <section className="border-t border-gray-900 pt-5 dark:border-gray-200">
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--ink-2)]">Quoted in this section</h2>
            <ul className="mt-3 divide-y divide-gray-200 dark:divide-gray-800">
              {[...sources].map(([slug, title]) => (
                <li key={slug}>
                  <Link href={`/post/${slug}`} className="group flex items-baseline justify-between gap-4 py-2.5">
                    <span className="font-serif text-[1.0625rem] group-hover:underline">{title}</span>
                    <span className="shrink-0 text-sm text-[var(--ink-2)]">{getPostMeta(slug)?.date?.match(/\b(19|20)\d{2}\b/)?.[0] ?? ''}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-[var(--ink-2)]">
              Concepts: <Link href="/concepts/originary-scene" className="underline">the originary scene</Link>
              {' · '}<Link href="/concepts/deferral" className="underline">deferral</Link>
              {' · '}<Link href="/concepts/the-center" className="underline">the center</Link>
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
