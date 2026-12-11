import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import EssayFigure, { type FigureKind, type Stage } from '@/components/EssayFigures';
import SceneFigure from '@/components/SceneFigure';
import { Q, inline, paragraphs } from '@/components/TalkMarkup';
import { isOwner } from '@/lib/analytics-auth';
import { getPostMeta } from '@/lib/post-meta';
import { TALK_BLOCKS, TALK_PATH, talkDraft, talkEdits, type TalkBlock } from '@/lib/talk-edits';
import EssayNav from './EssayNav';

// Demo (owner only, 2026-12-10): the whole talk laid out as a visual essay
// instead of transcript-and-slides. The words are the talk's own: the public
// text, or the owner's draft with ?draft=1. Each section's slides are replaced
// by one figure that follows the reading; each section ends with the texts it
// quotes and the concepts it names.

export const metadata: Metadata = { title: 'An Introduction to Center Study (essay demo)', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

type SectionDef = {
  h: string; roman: string; kind: FigureKind | 'scene'; stages: Stage[];
  stageOf: Record<string, number>;
};

const SECTIONS: SectionDef[] = [
  {
    h: 'h01', roman: 'I', kind: 'disciplines',
    stages: [
      { label: 'Center Study', line: 'Avalon Institute Exposition · October 30, 2026' },
      { label: 'The established disciplines', line: '“One might even say the disciplines are designed so as to prevent the emergence of such thinking and, when it does emerge, to domesticate it.” Adam Katz' },
      { label: 'Through the center', line: 'A radical new vocabulary that lets us solve the currently unsolvable questions in each discipline—and make each of them able to speak with one another.' },
      { label: 'Generativity against difficulty', line: 'Much less difficult to learn than an entirely new language. However, it’s radically more generative.' },
    ],
    stageOf: { p01: 0, p02: 0, p03: 1, p04: 1, p05: 2, p06: 2, p07: 2, p08: 3 },
  },
  {
    h: 'h02', roman: 'II', kind: 'lineage',
    stages: [
      { label: 'René Girard and Eric Gans', line: 'Gans was among Girard’s first PhD students.' },
      { label: 'The scapegoat', line: 'The event isn’t meaningful. It’s not remembered. It’s not iterated.' },
      { label: 'The aborted gesture', line: '“Representation, then, is the deferral of violence, as is, therefore, all of culture.” Adam Katz' },
      { label: 'René Girard → Eric Gans → Adam Katz', line: 'Mimetic theory, to generative anthropology, to Center Study.' },
    ],
    stageOf: { p09: 0, p10: 1, p11: 1, p12: 2, p13: 2, p14: 3, p15: 3 },
  },
  {
    h: 'h03', roman: 'III', kind: 'firstword',
    stages: [
      { label: 'Paris, 1866', line: '“The Society admits no communication concerning the origin of language.”' },
      { label: 'Zero to one', line: 'How do you go from zero words to one word?' },
      { label: 'Dyadic engagement', line: 'An individual “interacts with, and is mutually responsive to, an animate agent directly.”' },
      { label: 'Triadic engagement', line: 'An individual “interacts together with a goal-directed agent toward some shared goal.”' },
      { label: 'Collaborative engagement', line: '“… two people experiencing the same thing at the same time and knowing together that they are doing this.” Tomasello and Carpenter, 2007' },
    ],
    stageOf: { p16: 0, p17: 0, p18: 1, p19: 1, p20: 2, p21: 2, p22: 3, p23: 4, p24: 4 },
  },
  {
    h: 'h04', roman: 'IV', kind: 'scene',
    stages: [
      { label: 'The pecking order', line: 'It’s the alpha beating the beta for the meat.' },
      { label: 'Convergence', line: 'Everyone reaches for the same object at once. The pecking order collapses.' },
      { label: 'The aborted gesture', line: 'One hand stops. Seen by all, the stop is imitated. Each hand stops.' },
      { label: 'The first sign', line: 'Grasping becomes pointing. The object is now the center: sacred, shared, untouchable.' },
      { label: 'Deferral', line: 'Violence deferred, not resolved. The first sign is the Name-of-God.' },
      { label: 'The center, through history', line: '' },
    ],
    stageOf: { p25: 0, p26: 0, p27: 0, p28: 0, p29: 1, p30: 1, p31: 2, p32: 3, p33: 3, p34: 4, p35: 4, p36: 4, p37: 5 },
  },
  {
    h: 'h05', roman: 'V', kind: 'idioms',
    stages: [
      { label: 'An idiom laboratory', line: '“… formulating idioms that will stick, proliferate, and turn into networks.” Dennis Bouvard' },
      { label: 'Singularized succession in perpetuity', line: 'All political problems are succession problems.' },
      { label: 'There is no economy, only the debt to the center', line: 'A debt and credit relationship with the center itself.' },
      { label: 'The conversion of assets into data', line: 'Money itself is just data, and will become more so.' },
      { label: 'The infinite inexhaustibility of pedagogy', line: 'There will always be a need to show others how to do things.' },
      { label: 'Language will increasingly approximate programming', line: 'A language programming language.' },
    ],
    stageOf: { p38: 0, p39: 0, p40: 0, p41: 0, p42: 0, p43: 1, p44: 2, p45: 3, p46: 4, p47: 5 },
  },
  {
    h: 'h06', roman: 'VI', kind: 'done',
    stages: [
      { label: 'No theories but in companies', line: 'No companies but through sovereignty.' },
      { label: 'Anglo-modernity', line: 'The execution of Charles I, Whitehall, 1649. The center is punctured.' },
      { label: 'A corporate order', line: '“Modernity is a corporate order, comprised of companies.”' },
      { label: 'The companies', line: 'Data security, litigation, judgment, pedagogy, insurance, currency.' },
      { label: 'A single entity', line: '“… to turn the central bank and central intelligence into a single entity, thereby abolishing both.” Dennis Bouvard' },
      { label: 'Diagnosis and prescription', line: '“… as close to the boundary between diagnosis and prescription as possible on the longest timeline imaginable.” Dennis Bouvard' },
    ],
    stageOf: { p48: 0, p49: 1, p50: 2, p51: 2, p52: 2, p53: 3, p54: 4, p55: 5, p56: 5, p57: 5 },
  },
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

const P_CLASS = 'font-serif text-[1.1875rem] leading-[1.65] text-gray-900 dark:text-gray-100';
const QUOTE_CLASS = 'border-l-2 border-[var(--accent)] pl-5 font-serif text-[1.0625rem] leading-[1.6] text-gray-800 dark:text-gray-200';
const title = (t: string) => t.replace(/^[IVX]+\.\s*/, '');

function SceneQuote() {
  return (
    <>
      <blockquote className={QUOTE_CLASS}>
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
      <a href="https://youtu.be/FkwR5QYyvWk" target="_blank" rel="noopener noreferrer" className="group flex items-baseline justify-between gap-4 border-y border-gray-300 py-3 dark:border-gray-700">
        <span>
          <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-2)]">Video</span>
          <span className="font-serif text-[1.0625rem] group-hover:underline">Jordan Hall, “The Little Bang of Generative Anthropology”</span>
        </span>
        <span className="shrink-0 text-sm text-[var(--ink-2)]">YouTube ↗</span>
      </a>
    </>
  );
}

function Ambitions() {
  return (
    <ul className={`${P_CLASS} list-disc space-y-2 pl-6`}>
      <li>Improving the justice system so much we can imagine not needing it.</li>
      <li>Tying money so closely to productive activity we can transact without it.</li>
      <li>Teaching leadership so comprehensively that it’s effective, unquestioned, and minimally obtrusive.</li>
      <li>Making future possibilities so concrete and visible that they can replace currency.</li>
    </ul>
  );
}

export default async function EssayDemo({ searchParams }: { searchParams: Promise<{ draft?: string }> }) {
  const h = await headers();
  if (process.env.NODE_ENV === 'production' && !isOwner(new Request(`https://center.study${TALK_PATH}/essay`, { headers: { cookie: h.get('cookie') ?? '' } }))) notFound();
  const useDraft = (await searchParams).draft === '1';
  const edits = useDraft ? await talkDraft() : await talkEdits();
  const textOf = (b: TalkBlock) => edits[b.id] ?? b.text;

  const sections = SECTIONS.map((def, i) => {
    const from = TALK_BLOCKS.findIndex((b) => b.id === def.h);
    const next = SECTIONS[i + 1] ? TALK_BLOCKS.findIndex((b) => b.id === SECTIONS[i + 1].h) : TALK_BLOCKS.length;
    const blocks = TALK_BLOCKS.slice(from + 1, next).filter((b) => b.kind === 'p');
    const sources = new Map<string, string>();
    const concepts = new Map<string, string>();
    if (def.h === 'h04') sources.set('anthropomorphics-origin-and-hypothesis', getPostMeta('anthropomorphics-origin-and-hypothesis')?.title ?? 'Origin and Hypothesis');
    for (const b of blocks) {
      const labels = [...b.text.matchAll(/\[([^\]]+)\]\(#(\d+)\)/g)];
      for (const [, label, n] of labels) {
        const l = b.links?.[Number(n) - 1];
        if (l?.kind === 'q' && l.slug) sources.set(l.slug, getPostMeta(l.slug)?.title ?? l.slug);
        if (l?.kind === 'term' && l.href && !concepts.has(l.href)) concepts.set(l.href, label.replace(/[*“”]/g, ''));
      }
    }
    return { def, id: `part-${def.roman.toLowerCase()}`, heading: title(edits[def.h] ?? TALK_BLOCKS[from].text), blocks, sources, concepts };
  });

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-32">
      <p className="mt-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
        Demo. Only you can see this page. Showing {useDraft ? 'your draft' : 'the public text'}.{' '}
        <Link href={`${TALK_PATH}/essay${useDraft ? '' : '?draft=1'}`} className="underline">{useDraft ? 'Show the public text' : 'Show your draft'}</Link>
        {' · '}<Link href={TALK_PATH} className="underline">The public talk</Link>
      </p>

      <header className="mt-14 max-w-3xl">
        <p className="text-sm uppercase tracking-[0.14em] text-[var(--ink-2)]">Avalon Institute Exposition · October 30, 2026</p>
        <h1 className="mt-3 font-serif text-5xl font-bold leading-[1.02] sm:text-6xl">An Introduction to Center Study</h1>
        <p className="mt-4 text-[var(--ink-2)]">
          <Link href="/author/baker" className="hover:underline">Zack Baker</Link>
        </p>
      </header>

      <div className="mt-10">
        <EssayNav sections={sections.map((s) => ({ id: s.id, roman: s.def.roman, title: s.heading }))} />
      </div>

      {sections.map(({ def, id, heading, blocks, sources, concepts }) => (
        <section key={id} id={id} className="scroll-mt-28 pt-20">
          <header className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">{def.roman}</p>
            <h2 className="mt-2 font-serif text-4xl font-bold leading-[1.05] sm:text-5xl">{heading}</h2>
          </header>

          <div className="mt-10 lg:grid lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] lg:gap-16">
            <div className="sticky top-[49px] z-10 -mx-4 bg-[var(--background)] px-4 pb-3 pt-3 lg:order-2 lg:top-32 lg:mx-0 lg:self-start lg:px-0 lg:pt-0">
              <div className="mx-auto max-w-[19rem] lg:max-w-md">
                {def.kind === 'scene'
                  ? <SceneFigure stages={def.stages} eras={ERAS} scope={`#${id}`} />
                  : <EssayFigure kind={def.kind} stages={def.stages} scope={`#${id}`} />}
              </div>
            </div>

            <div className="mt-6 space-y-7 lg:order-1 lg:mt-0">
              {blocks.map((b) => {
                const paras = paragraphs(textOf(b));
                if (paras.length === 0) return null;
                return (
                  <div key={b.id} data-stage={def.stageOf[b.id] ?? 0} className="space-y-7">
                    {paras.map((t, i) => <p key={i} className={P_CLASS}>{inline(t, b.links ?? [])}</p>)}
                    {b.id === 'p33' && <SceneQuote />}
                    {b.id === 'p51' && <Ambitions />}
                  </div>
                );
              })}

              {(sources.size > 0 || concepts.size > 0) && (
                <aside className="border-t border-gray-900 pt-5 dark:border-gray-200">
                  {sources.size > 0 && (
                    <>
                      <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--ink-2)]">Quoted in this section</h3>
                      <ul className="mt-3 divide-y divide-gray-200 dark:divide-gray-800">
                        {[...sources].map(([slug, name]) => (
                          <li key={slug}>
                            <Link href={`/post/${slug}`} className="group flex items-baseline justify-between gap-4 py-2.5">
                              <span className="font-serif text-[1.0625rem] group-hover:underline">{name}</span>
                              <span className="shrink-0 text-sm text-[var(--ink-2)]">{getPostMeta(slug)?.date?.match(/\b(19|20)\d{2}\b/)?.[0] ?? ''}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  {concepts.size > 0 && (
                    <p className="mt-4 text-sm text-[var(--ink-2)]">
                      Concepts:{' '}
                      {[...concepts].map(([href, label], i) => (
                        <span key={href}>{i > 0 && ' · '}<Link href={href} className="underline">{label}</Link></span>
                      ))}
                    </p>
                  )}
                </aside>
              )}
            </div>
          </div>
        </section>
      ))}
    </main>
  );
}
