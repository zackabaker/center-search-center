import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import TermLink from '@/components/TermLink';
import VortexFigure from '@/components/VortexFigure';
import { Q, TERM_CLASS, inline, paragraphs } from '@/components/TalkMarkup';
import { talkBlock, talkDraft, talkEdits, talkView } from '@/lib/talk-edits';

// Dotted concept links — same style and hover-card behavior as term links
// inside posts and the /begin intro.
// Saved edits show within the hour on their own; saving also refreshes the page at once.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Introduction to Center Study',
  description:
    'The Avalon Institute Exposition talk, October 30, 2026 — what Center Study is, where it comes from, the paradox of the first word, the originary scene, and what is to be done. Slides and transcript.',
  authors: [{ name: 'Zack Baker', url: 'https://center.study/author/baker' }],
  alternates: { canonical: 'https://center.study/intro-center-study-zack-baker' },
  openGraph: {
    title: 'Introduction to Center Study',
    description:
      'The Avalon Exposition talk: the originary hypothesis, the lineage from Girard and Gans, and the companies it implies. Slides and transcript.',
    url: 'https://center.study/intro-center-study-zack-baker',
    siteName: 'Center Study Center',
    type: 'article',
  },
};

// The talk as delivered at the Avalon Institute Exposition — the lightly
// edited transcript of the recording (speech portion; the Q&A lives in the
// transcript doc). The text is the speaker's words in the speaker's order:
// do not re-compress, summarize, or re-stylize it. Fact corrections
// carried in: Gans was "among Girard's first PhD students" (not "his
// first"); and, by the owner on 2026-11-19, "inexhaustibility" of pedagogy,
// "nearly all" American companies, Charles I "tried by his own subjects",
// events "about twenty years apart". One sentence was added by the owner
// the same day: the Gans quotation after "something like love". On 2026-11-21 the owner had
// the opening of section IV and its second paragraph ("Gans flips Girard
// entirely around…") rewritten, two quotations added to IV with lead-ins
// ("As Adam Katz puts it:", twice; "In his first Chronicle, Gans wrote:"; "As Gans
// writes:", Chronicle 355; "As Adam Katz describes it:"), "one on
// one" for "one against all", Katz's telling of the scene quoted at length from Anthropomorphics, the sigma asides cut from the pecking-order and scene
// paragraph, "Here is the scene." replaced, a video link added after the scene (it replaces the bridge added on the
// 19th), the punchline in IV set bold, three
// sentences of section III reworded (the taboo, "The origin of language is
// a paradoxical question", "that zero-to-one moment"), slide 10 moved down
// to sit before "And what Tomasello has shown", a sentence added after
// section III's opening question ("His amendment was that he solved…"), and
// the end of section I's first paragraph and the start of its second were
// reworded by the owner (the originary hypothesis, "the foundation of
// Center Study", in place of generative anthropology). On 2026-12-07 an
// essay-style edit of section I was tried and withdrawn at the owner's
// request: section I keeps the talk wording as delivered. Long paragraphs may be split; the
// sentences stay as spoken. Slides render at their cue points in the delivered order (11
// before 10, 23 before 22, 25 before 24 follow the spoken sequence).

function Slide({ n, alt }: { n: number; alt: string }) {
  return (
    <figure className="my-8">
      <Image
        src={`/avalon/slide-${String(n).padStart(2, '0')}.webp`}
        alt={alt}
        width={1920}
        height={1080}
        className="w-full rounded-xl border border-gray-200 dark:border-gray-700"
        sizes="(max-width: 768px) 100vw, 768px"
        priority={n === 1}
      />
    </figure>
  );
}

// Tomasello's three levels of engagement as three small pictures: two
// figures, and (from the second level) the thing they attend to. The paragraph
// they sit in was hard to follow as one block (owner, 2026-11-19); the
// speaker's sentences are unchanged, only broken up around this.
function AttentionLevels() {
  const a = { cx: 22, cy: 58 };
  const b = { cx: 98, cy: 58 };
  const obj = { cx: 60, cy: 16 };
  const figure = (c: { cx: number; cy: number }) => <circle {...c} r={9} fill="currentColor" />;
  const arrow = (x1: number, y1: number, x2: number, y2: number, both = false) => (
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth={1.75} markerEnd="url(#al-head)" markerStart={both ? 'url(#al-tail)' : undefined} />
  );
  const levels = [
    { name: 'Dyadic', gloss: 'Two respond to each other.', object: false, toObject: false, between: true },
    { name: 'Triadic', gloss: 'Both look at the same thing: “joint perception.”', object: true, toObject: true, between: false },
    { name: 'Collaborative', gloss: 'Each knows the other is looking: joint attention.', object: true, toObject: true, between: true },
  ];
  return (
    <figure className="my-7">
      <svg width="0" height="0" className="absolute text-gray-500 dark:text-gray-400" aria-hidden>
        <defs>
          <marker id="al-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="currentColor" />
          </marker>
          <marker id="al-tail" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M10,0 L0,5 L10,10 z" fill="currentColor" />
          </marker>
        </defs>
      </svg>
      <div className="grid grid-cols-3 gap-3 sm:gap-6">
        {levels.map((l) => (
          <div key={l.name} className="min-w-0 text-center">
            <svg viewBox="0 0 120 76" role="img" aria-label={`${l.name} engagement: ${l.gloss}`} className="mx-auto w-full max-w-[150px] text-gray-500 dark:text-gray-400">
              {l.object && <circle {...obj} r={7} fill="#d97706" />}
              {l.toObject && arrow(29, 49, 53, 24)}
              {l.toObject && arrow(91, 49, 67, 24)}
              {l.between && arrow(36, 58, 84, 58, true)}
              {figure(a)}
              {figure(b)}
            </svg>
            <p className="mt-1.5">
              <span className="block text-sm font-semibold text-gray-900 dark:text-gray-100">{l.name}</span>
              <span className="block text-xs leading-snug text-gray-500 dark:text-gray-400">{l.gloss}</span>
            </p>
          </div>
        ))}
      </div>
    </figure>
  );
}

// The title slide, rebuilt on the page instead of shown as an image (owner,
// 2026-12-07), so its third figure can move: the pecking order, the center,
// and the vortex with the center at its vertex. Same layout and palette as
// the deck's slide 1 (public/avalon/slide-01.webp, still the share image).
// Every length is in cqw — hundredths of the slide's own width — so it
// scales like the image did. Always the deck's light palette.
function TitleSlide() {
  const INK = '#101820';
  const INK2 = '#4a5560';
  const ACCENT = '#1f5673';
  const px = (n: number) => `${(n / 19.2).toFixed(3)}cqw`;
  const toc = [
    ['I', 'What is Center Study?'],
    ['II', 'The Lineage'],
    ['III', 'The Paradox of the First Word'],
    ['IV', 'The Originary Scene'],
    ['V', 'Center Study as Idiom Laboratory'],
    ['VI', 'What is to be Done?'],
  ];
  return (
    <figure className="my-8" style={{ containerType: 'inline-size' }}>
      <div
        className="relative w-full overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700"
        style={{ aspectRatio: '16 / 9', background: '#f6f7f8', color: INK, fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif' }}
      >
        <div className="absolute inset-x-0 top-0" style={{ height: px(10), background: ACCENT }} />
        <p className="absolute uppercase" style={{ top: px(84), left: px(96), fontSize: px(22), letterSpacing: '.14em', color: INK2 }}>
          Avalon Institute Exposition &middot; October 30, 2026
        </p>
        <p className="absolute font-bold" style={{ top: px(300), left: px(96), width: px(1150), fontSize: px(150), lineHeight: 0.98, letterSpacing: '-0.02em' }}>
          An Introduction to Center Study
        </p>
        <ul className="absolute list-none" style={{ top: px(280), right: px(96), width: px(460) }}>
          {toc.map(([rn, title], i) => (
            <li
              key={rn}
              className="grid"
              style={{
                gridTemplateColumns: `${px(70)} 1fr`, gap: px(24), padding: `${px(18)} 0`, fontSize: px(28), lineHeight: 1.22, color: INK2,
                borderTop: '1px solid #d5d9dd', ...(i === toc.length - 1 ? {} : {}),
              }}
            >
              <span className="font-bold" style={{ color: ACCENT }}>{rn}</span>
              <span>{title}</span>
            </li>
          ))}
        </ul>
        <div className="absolute flex items-center" style={{ top: px(640), left: px(96), gap: px(30) }} aria-hidden>
          <svg viewBox="60 40 530 310" fill="none" style={{ width: px(210) }}>
            <g stroke={INK} strokeWidth={6}>
              <line x1="325" y1="70" x2="195" y2="190" /><line x1="325" y1="70" x2="455" y2="190" />
              <line x1="195" y1="190" x2="115" y2="320" /><line x1="195" y1="190" x2="325" y2="320" />
              <line x1="455" y1="190" x2="325" y2="320" /><line x1="455" y1="190" x2="535" y2="320" />
            </g>
            <g fill={INK}>
              <circle cx="325" cy="70" r="24" />
              <circle cx="195" cy="190" r="20" /><circle cx="455" cy="190" r="20" />
              <circle cx="115" cy="320" r="17" /><circle cx="325" cy="320" r="17" /><circle cx="535" cy="320" r="17" />
            </g>
          </svg>
          <TitleArrow width={px(64)} ink={INK} />
          <svg viewBox="130 25 390 390" fill="none" style={{ width: px(160) }}>
            <g stroke={INK} strokeWidth={6}>
              <line x1="325" y1="220" x2="325" y2="50" /><line x1="325" y1="220" x2="325" y2="390" />
              <line x1="325" y1="220" x2="155" y2="220" /><line x1="325" y1="220" x2="495" y2="220" />
              <line x1="325" y1="220" x2="205" y2="100" /><line x1="325" y1="220" x2="445" y2="100" />
              <line x1="325" y1="220" x2="205" y2="340" /><line x1="325" y1="220" x2="445" y2="340" />
            </g>
            <g fill={INK}>
              <circle cx="325" cy="50" r="18" /><circle cx="325" cy="390" r="18" />
              <circle cx="155" cy="220" r="18" /><circle cx="495" cy="220" r="18" />
              <circle cx="205" cy="100" r="18" /><circle cx="445" cy="100" r="18" />
              <circle cx="205" cy="340" r="18" /><circle cx="445" cy="340" r="18" />
            </g>
            <circle cx="325" cy="220" r="38" fill={ACCENT} />
          </svg>
          <TitleArrow width={px(64)} ink={INK} />
          <div style={{ width: px(300) }}>
            <VortexFigure color={INK} />
          </div>
        </div>
        <p className="absolute font-bold" style={{ bottom: px(96), left: px(96), fontSize: px(34), color: ACCENT }}>center.study</p>
      </div>
      <figcaption className="sr-only">
        Title slide: An Introduction to Center Study. Three figures: an animal pecking order, a group around a center, and a cone with the center at its vertex.
      </figcaption>
    </figure>
  );
}

function TitleArrow({ width, ink }: { width: string; ink: string }) {
  return (
    <svg viewBox="0 0 70 24" fill="none" style={{ width, flexShrink: 0 }}>
      <line x1="2" y1="12" x2="58" y2="12" stroke={ink} strokeWidth={2.5} />
      <path d="M54,4 L66,12 L54,20" stroke={ink} strokeWidth={2.5} />
    </svg>
  );
}

// A paragraph or heading of the talk. `k` is its key in src/data/talk-intro.json.
// With no published edit it renders the source below it, word for word; with
// one, it renders the owner's edited text (see src/lib/talk-edits.ts). The
// owner's preview renders the unpublished draft the same way.
const P_CLASS = 'text-gray-800 dark:text-gray-200 leading-relaxed mb-5';
const FORCE = process.env.TALK_FORCE_MARKUP === '1'; // development check: render every block from the data file

async function edited(k: string): Promise<string | undefined> {
  const e = (await (talkView().draft ? talkDraft() : talkEdits()))[k];
  return e !== undefined ? e : FORCE ? talkBlock(k)?.text : undefined;
}

async function P({ k, children }: { k: string; children: React.ReactNode }) {
  const text = await edited(k);
  if (text === undefined) return <p id={k} className={P_CLASS + " scroll-mt-20"}>{children}</p>;
  const links = talkBlock(k)?.links ?? [];
  return <>{paragraphs(text).map((t, i) => <p key={i} id={i === 0 ? k : undefined} className={P_CLASS + " scroll-mt-20"}>{inline(t, links)}</p>)}</>;
}

async function H2({ k, children }: { k: string; children: React.ReactNode }) {
  const text = await edited(k);
  if (text !== undefined && !text.trim()) return null;
  return (
    <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-14 mb-5">
      {text === undefined ? children : inline(text.trim(), talkBlock(k)?.links ?? [])}
    </h2>
  );
}

// Article JSON-LD crediting the talk to Zack Baker's Person entity, so the
// page is machine-readably his (the author page carries the matching @id).
const articleJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: 'Introduction to Center Study',
  description:
    'Slides and transcript from the Introduction to Center Study talk at the Avalon Institute Exposition on October 30, 2026.',
  url: 'https://center.study/intro-center-study-zack-baker',
  datePublished: '2026-10-30',
  author: {
    '@type': 'Person',
    '@id': 'https://center.study/author/baker',
    name: 'Zack Baker',
    url: 'https://center.study/author/baker',
  },
};

export default function IntroPage() {
  return (
    <main className="max-w-3xl w-full mx-auto px-4 py-10 pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd).replace(/</g, '\\u003c') }}
      />
      <header className="mb-10 text-center">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-3">
          Introduction to Center Study
        </h1>
        <p className="text-gray-700 dark:text-gray-300 mb-2">
          <Link href="/author/baker" className="hover:underline underline-offset-2" title="Zack Baker — author page">
            Zack Baker
          </Link>
        </p>
        <p className="text-gray-500 dark:text-gray-400">
          Slides and transcript from the Introduction to Center Study
          talk at the Avalon Institute Exposition on October 30, 2026.
        </p>
        <p className="mt-3 text-sm text-gray-400 dark:text-gray-500">
          Thank you to{' '}
          <a
            href="https://x.com/yitzzzzz"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-1 underline-offset-2 hover:text-gray-600 dark:hover:text-gray-300"
          >
            Isaac Friedman (Yitzz)
          </a>
          {' '}for recording the talk, and to the{' '}
          <a
            href="https://avalon.institute"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-1 underline-offset-2 hover:text-gray-600 dark:hover:text-gray-300"
          >
            Avalon Institute
          </a>
          {' '}for hosting.
        </p>
      </header>

      <TitleSlide />

      <H2 k="h01">I. What Is Center Study?</H2>
      <P k="p01">
        Thank you all so much for coming out to this introduction to Center
        Study. It&rsquo;s a full-circle moment for me, because I went to Cal
        about ten years ago, and some of the people who first opened my mind to
        these questions of political philosophy and anthropology are in the
        audience&mdash;Mr. Tivy and others who, in Berkeley at that time, were
        asking questions about the nature of this social order itself. And
        those questions led me ultimately to questions of anthropology: What is
        the nature, or origin, of the human being? During that time, I
        discovered a strange hypothesis called the{' '}
        <TermLink href="/concepts/originary-scene" defKey="g:originary-hypothesis" className={TERM_CLASS} title="Concept: the originary hypothesis">originary hypothesis</TermLink>
        , which I became totally fixated on and haven&rsquo;t stopped
        thinking about and working with since.
      </P>
      <P k="p02">
        The originary hypothesis ultimately was the foundation of{' '}
        <TermLink href="/concepts/center-study" defKey="c:center-study" className={TERM_CLASS} title="Concept: Center Study">Center Study</TermLink>
        . And my goal today is to give you a quick overview of what
        Center Study is, where it comes from, and what you can do with it. What
        I want to convince you of is that it&rsquo;s one of the most powerful
        ways of thinking I&rsquo;ve discovered, and that for any of the
        projects, companies, or prospects you have, it will be an invaluable
        source of new ideas at a minimum.
      </P>
      <Slide n={3} alt="What is Center Study? — the quote on the disciplines" />
      <P k="p03">
        Let&rsquo;s begin with a quote: <Q slug="the-transdisciplinarity-of-the-hypothesis" q="could ever come from within the established disciplines">&ldquo;No way of thinking with any
        chance of helping change the world could ever come from within the
        established disciplines. One might even say the disciplines are
        designed so as to prevent the emergence of such thinking and, when it
        does emerge, to domesticate it.&rdquo;</Q>
      </P>
      <P k="p04">
        Center Study is a discipline similar to existing disciplines like
        sociology, economics, or political science&mdash;but unlike them
        insofar as Center Study is much more radical than any of these
        existing disciplines.
      </P>
      <P k="p05">
        It&rsquo;s also, in a way, totally indigestible by those disciplines. It&rsquo;s hard for the sociologist or the
        economist to &ldquo;take in&rdquo; Center Study and the{' '}
        <TermLink href="/concepts/originary-scene" defKey="g:originary-hypothesis" className={TERM_CLASS} title="Concept: the originary hypothesis">originary hypothesis</TermLink>
        &mdash;but Center Study is able to metabolize all of them: to
        infiltrate these different disciplines, the idioms and vocabulary
        they&rsquo;ve constructed, the anthropology of the human that they all
        take as an implicit model for what the human being is.
      </P>
      <P k="p06">
        The minimal anthropology, or{' '}
        <TermLink href="/concepts/anthropomorphics" defKey="c:anthropomorphics" className={TERM_CLASS} title="Concept: anthropomorphics">anthropomorphics</TermLink>
        , that Center Study is founded on becomes a way of refounding each of
        these disciplines on the terms of the originary hypothesis, so as to
        generate a radical new vocabulary that lets us solve the currently
        unsolvable questions in each discipline&mdash;and make each of them
        able to speak with one another.
      </P>
      <P k="p07">
        So Center Study is a discipline like sociology, like economics, like political science; but it&rsquo;s
        unlike other disciplines insofar as it&rsquo;s radically
        interdisciplinary and radically generative.
      </P>
      <Slide n={4} alt="A 2×2: generativity of idioms against difficulty of learning" />
      <P k="p08">
        So this slide is a little bit tongue-in-cheek, but the idea here is to
        illustrate on the x-axis the difficulty of learning a new vocabulary
        or new idiom, and on the y-axis something I&rsquo;m calling,
        provisionally, the generativity of{' '}
        <TermLink href="/concepts/idiom" defKey="c:idiom" className={TERM_CLASS} title="Concept: idiom">idioms</TermLink>
        &mdash;i.e., how profoundly does the vocabulary you learn from the
        discipline shape your worldview and give you new insights and new ways
        of thinking about existing problems you&rsquo;ve been wrestling with?
        So you can imagine learning a language like French, and different
        French idioms and vocabularies giving you new perches on the
        world&mdash;maybe French culture specifically, but also probably the
        English language, which will change for you once you&rsquo;ve learned
        French. I want to say Center Study is much less difficult to learn
        than an entirely new language. However, it&rsquo;s radically more
        generative once you&rsquo;re able to start thinking in terms of the
        center. So it&rsquo;s hard to take in&mdash;at least it resists a kind
        of <Q slug="originary-hypothesis-as-mobius-strip" q="the kind of initiatory download">&ldquo;initiatory download,&rdquo;</Q>{' '}
        the kind most &ldquo;theory&rdquo; lends itself to. But it&rsquo;s
        precisely that difficulty that makes it such a generative way of
        thinking.
      </P>

      <H2 k="h02">II. The Lineage</H2>
      <Slide n={6} alt="René Girard and Eric Gans" />
      <P k="p09">
        Center Study, like everything, comes from somewhere. And at least for
        this conversation, I want to try to situate its origin with René
        Girard. Who in this room has heard of René Girard? Okay, the whole
        room. So I won&rsquo;t spend any time on Girard. This gentleman to his
        right is Eric Gans. Gans was among Girard&rsquo;s first PhD students.
        Gans studied under Girard at Johns Hopkins&mdash;and realized that
        Girard had a kind of &ldquo;plot hole&rdquo; in his{' '}
        <TermLink href="/concepts/scapegoating" defKey="c:scapegoating" className={TERM_CLASS} title="Concept: scapegoating">scapegoating</TermLink>
        {' '}mechanism.
      </P>
      <P k="p10">
        In Girard&rsquo;s model of the scapegoating event that founds the
        origin of the human, the proto-hominids&mdash;the not-yet-human
        creatures&mdash;gang up and lynch a selected individual. But the
        question for Gans was: why would this event be a meaningful one? In
        fact, animals kill individual animals in their groups all the
        time&mdash;and nothing &ldquo;event-al&rdquo; happens. The event
        isn&rsquo;t meaningful. It&rsquo;s not remembered. It&rsquo;s not
        iterated.
      </P>
      <P k="p11">
        So Girard wants to say there&rsquo;s something about this
        founding scapegoating event that radically transformed the community.
        But in order to do so, he must rely on some capacity for
        representation. The event must be represented to the community of
        now-human hominids as an{' '}
        <TermLink href="/concepts/event" defKey="c:event" className={TERM_CLASS} title="Concept: event">event</TermLink>
        {' '}as such. Without this capacity for representation, the killing of
        the individual would be like it is in every other animal species: not
        meaningful, not iterated, not memorable, and certainly not sacred.
      </P>
      <P k="p12">
        For there to be some kind of origin where the sacred, representation,
        meaning, and language originate, one would have to explain how it is
        that the violent scapegoating generates this capacity for
        representation. If it didn&rsquo;t already exist, the event
        wouldn&rsquo;t be meaningful. And if it already existed, then you
        don&rsquo;t need the event to explain it. It is that paradox that Gans
        resolves with his hypothesis about the origin of language.
      </P>
      <P k="p13">
        As Adam Katz puts it:{' '}
        <Q slug="anti-semitism" q="extends and revises Rene Girard">&ldquo;The originary hypothesis extends and revises Rene Girard&rsquo;s
        analysis of mimetic rivalry: according to the originary hypothesis,
        the first sign emerged in a single event, a mimetic crisis in which
        the (proto) human group arrested their common and self-destructive
        convergence upon a common object by putting forward what Gans calls an
        &lsquo;aborted gesture of appropriation.&rsquo; Representation, then,
        is the deferral of violence, as is, therefore, all of culture.&rdquo;</Q>
      </P>
      <Slide n={7} alt="Timeline: 1961–2021, Girard to Gans to Katz" />
      <P k="p14">
        One way of thinking about the lineage is just isolating these
        different events, about twenty years apart, where the origins of each theory
        were first articulated. Girard releases <em>Deceit, Desire, and the
        Novel</em>{' '}in 1961. Gans publishes <em>The Origin of Language</em>{' '}in
        1981. <Link href="/author/katz" className={TERM_CLASS}>Adam Katz</Link>
        &mdash;who writes under the pseudonym{' '}
        <Link href="/author/katz" className={TERM_CLASS}>Dennis Bouvard</Link>
        &mdash;starts contributing to <em>Anthropoetics</em>, the
        journal of generative anthropology, in the early 2000s, and begins to
        take the absolutist turn, where he focuses on bringing the center back
        to the center. And this culminates in the forking of Center Study from
        generative anthropology in Adam&rsquo;s book{' '}
        <TermLink href="/concepts/anthropomorphics" defKey="c:anthropomorphics" className={TERM_CLASS} title="Concept: Anthropomorphics"><em>Anthropomorphics</em></TermLink>
        , released in 2020, and on his Substack, Center Study Center, which
        starts being published in 2021 and continues today.
      </P>
      <P k="p15">
        That&rsquo;s the lineage:{' '}
        <TermLink href="/concepts/mimesis" defKey="g:mimetic-desire" className={TERM_CLASS} title="Concept: mimesis">mimetic theory</TermLink>
        , to generative anthropology, to Center Study.
      </P>

      <H2 k="h03">III. The Paradox of the First Word</H2>
      <Slide n={9} alt="The Origin of Language: the paradox of the first word. “In the beginning was the Word, and the Word was with God, and the Word was God.” John 1:1" />
      <P k="p16">
        So, what exactly was Gans&rsquo; amendment to Girard&rsquo;s mimetic
        theory? His amendment was that he solved a fundamental problem for the
        human sciences, and in doing so, made Girard&rsquo;s theory even more
        minimal. I want
        to begin with a paradox: the first word. Girard didn&rsquo;t have a theory of the origin of language.
        It&rsquo;s a hard problem to grasp, but once you see the problem,
        you&rsquo;ll see how elegant Gans&rsquo; solution is. Where does language come
        from in the first instance?
      </P>
      <Slide n={11} alt="Société de Linguistique de Paris, statutes of 1866, Article 2" />
      <P k="p17">
        There&rsquo;s a history here, with people like Claude Lévi-Strauss
        and Wilhelm von Humboldt.{' '}
        <Q slug="clr-628" q="arisen all at once">&ldquo;Language can only have arisen all at
        once. Things cannot have begun to signify gradually.&rdquo;</Q>{' '}&ldquo;Man is man
        only through speech; but in order to invent speech, he must already be
        man.&rdquo; Gans would always point out how the Linguistic Society of
        Paris banned discussion of the origin of language. Today we&rsquo;re
        going to break that taboo, and see what possibilities are enabled by
        the originary hypothesis.
      </P>
      <P k="p18">
        The origin of language is a paradoxical question because it&rsquo;s obvious and even
        trivial how you can get more language once you already have some
        language. Once there&rsquo;s a word or a few words or a few signs in a
        sign system, you can combine and iterate those signs to generate more
        signs or words. But how do you go from zero words to one word? How do
        you go from a being or species without language to a species with
        language? That initial jump, that zero-to-one moment, is the problem
        that must be solved. Eric Gans once defined the originary hypothesis as{' '}
        <Q slug="ap0501-gans-2" q="not a gradual development of animal communication">&ldquo;an attempt to come to grips with the most salient truth about
        human language: that language as we know it, the language of the sign
        rather than the signal, represents not a gradual development of animal
        communication but a radical break from it.&rdquo;</Q>
      </P>
      <P k="p19">
        The reason that language, or representation, or sign usage is a
        radical break from animal communication is not that animal
        communication is not complex. Indeed, it&rsquo;s very complex. And
        there are certainly lots of modes of animal and maybe even plant
        communication that we haven&rsquo;t yet scratched the surface of.
        However, there&rsquo;s a difference in kind between animal
        communication and human language. And there&rsquo;s been lots of great
        research into this, including books like <em>The Symbolic Species</em>{' '}
        and the research of Michael Tomasello.
      </P>
      <P k="p20">
        A quick way of explaining the difference is in terms of attention.
        Tomasello and his colleagues describe{' '}
        <a
          href="https://doi.org/10.1017/S0140525X05000129"
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-dotted decoration-gray-400 dark:decoration-gray-600 underline-offset-2 hover:decoration-solid hover:decoration-gray-700 dark:hover:decoration-gray-400 transition-colors"
          title="Tomasello, Carpenter, Call, Behne & Moll, “Understanding and sharing intentions: The origins of cultural cognition,” Behavioral and Brain Sciences 28 (2005)"
        >
          three levels of engagement
          <sup className="ml-0.5 text-[11px] text-gray-400 dark:text-gray-500" aria-hidden>&#8599;</sup>
        </a>
        .
      </P>
      <AttentionLevels />
      <P k="p21">
        In dyadic engagement, an individual &ldquo;interacts with, and is
        mutually responsive to, an animate agent directly.&rdquo;
      </P>
      <P k="p22">
        In triadic engagement, an individual &ldquo;interacts together with a
        goal-directed agent toward some shared goal.&rdquo; The shared looking
        at this level is often called joint attention, but Tomasello calls it
        only &ldquo;joint perception.&rdquo;
      </P>
      <P k="p23">
        Collaborative engagement adds &ldquo;joint attention (mutual
        knowledge).&rdquo; Adam Katz,{' '}
        <Link href="/post/double-helix-v2-tomasello-review" className={TERM_CLASS} title="Adam Katz’s review of Tomasello, A Natural History of Human Thinking">reviewing Tomasello</Link>
        , calls joint attention{' '}
        <Q slug="double-helix-v2-tomasello-review" q="Joint attention is a simple enough concept">&ldquo;a simple enough concept: I indicate to you that I am attending to
        something and that I know you are attending to it along with me, and
        you indicate the same.&rdquo;</Q>
      </P>
      <Slide n={10} alt="Tomasello: joint attention — the eyes" />
      <P k="p24">
        And what Tomasello has shown{' '}
        <Q slug="double-helix-v2-tomasello-review" q="apes do not point, at least not in such a way">&ldquo;is that apes do not point, at least not in such a way as to
        provide information or attract another&rsquo;s interest.&rdquo;</Q>{' '}
        You can see this in the way that human babies look back at their
        parents as they try to do things, or in the way that a human being can
        follow the plot of a movie or a play in a way that an animal cannot.
        This capacity for joint attention,{' '}
        <TermLink href="/concepts/attentionality" defKey="g:shared-attention" className={TERM_CLASS} title="Concept: attentionality">shared attention</TermLink>
        , is absolutely unique to the human species.
      </P>

      <H2 k="h04">IV. The Originary Scene</H2>
      <Slide n={13} alt="The originary hypothesis" />
      <P k="p25">
        The originary hypothesis proposes an answer to this question in the
        form of what Gans called the{' '}
        <TermLink href="/concepts/originary-scene" defKey="g:originary-hypothesis" className={TERM_CLASS} title="Concept: the originary scene">originary scene</TermLink>
        . The punchline, if I can get you to remember one thing when you leave
        this lecture today, is that the originary scene is where human beings
        invent/discover language as the solution to their mimetic problem:{' '}
        <strong>
          language is the{' '}
          <TermLink href="/concepts/deferral" defKey="c:deferral" className={TERM_CLASS} title="Concept: deferral">deferral</TermLink>
          {' '}of violence through representation.
        </strong>
      </P>
      <P k="p26">
        Gans flips Girard entirely around. Instead of the origin of the human
        being a violent event, it&rsquo;s the exact opposite. The origin of
        the human is non-violence, which defers our mimetic, violent
        tendencies. What makes humans unique is our ability to withhold our
        biological, appetitive desire and let things be. We don&rsquo;t so
        much have free will as we do <em>free won&rsquo;t</em>.
      </P>
      <P k="p27">
        Think about an animal pecking order: alpha, beta, gamma, etc.
        It&rsquo;s normally
        one-on-one. It&rsquo;s the alpha beating the beta for the meat.
        That&rsquo;s how wolf packs and ape hierarchies work. The human has a
        very different structure: centripetal, organized around a{' '}
        <TermLink href="/concepts/the-center" defKey="c:the-center" className={TERM_CLASS} title="Concept: the center">center</TermLink>
        . The originary hypothesis explains how you go from the animal pecking
        order to this human order&mdash;which, by the way, is hierarchical, not
        egalitarian.
      </P>
      <Slide n={14} alt="Pecking order versus center" />
      <P k="p28">
        As Gans writes:{' '}
        <Q slug="clr-355" q="symmetrically arrayed around a sacred center">&ldquo;The human communal organization that emerges from the originary
        event reflects the breakdown of the alpha-beta system; the human
        community, symmetrically arrayed around a sacred center, becomes
        aware of itself through the reciprocal exchange of representations of
        that center.&rdquo;</Q>
      </P>
      <P k="p29">
        Gans&rsquo; originary scene is a minimal explanation for how you go
        from the animal hierarchy to the human order. It goes something like
        this: in the beginning you have a highly{' '}
        <TermLink href="/concepts/mimesis" defKey="c:mimesis" className={TERM_CLASS} title="Concept: mimesis">mimetic</TermLink>
        {' '}proto-hominid species that comes across an appetitive object they
        all desire&mdash;some kind of food. They all reach for it at the same
        time.
      </P>
      <Slide n={15} alt="The scene, in four frames" />
      <P k="p30">
        As Adam Katz describes it:{' '}
        <Q slug="the-modernity-of-absolutism" q="helpless against the simultaneous convergence">&ldquo;They want it so much that the normal pecking order of the higher
        animal group breaks down&mdash;the alpha animal can fight off any
        single contender but is helpless against the simultaneous convergence
        of all upon the center.&rdquo;</Q>
      </P>
      <P k="p31">
        As they reach, there&rsquo;s something not quite a realization
        but a fear that if everyone goes for it at once, violence will ensue.
        At least one of the animals holds back and turns a{' '}
        <TermLink href="/concepts/originary-scene" defKey="g:aborted-gesture-of-appropriation" className={TERM_CLASS} title="Concept: the aborted gesture of appropriation">gesture of appropriation</TermLink>
        , of grabbing, into something like a point. That gesture
        is recognized by others and imitated, and they all point at the object.
      </P>
      <P k="p32">
        That scene, or something like it, was the first gesture, word, or
        &ldquo;thing&rdquo; in the universe that had meaning, and it meant
        something like <em>stop</em>, or <em>hold back</em>. They did
        something no animal has ever done: shared attention on a central
        object. That is deferral. They deferred the violence. The sign meant
        &ldquo;we&rsquo;re going to hold back,&rdquo; and then they would have
        gone forward and eaten the object. Maybe tensions rose again as they
        tore into the shared carcass, and maybe they issued the sign again.
      </P>
      <P k="p33">
        Adam Katz tells the scene this way in <em>Anthropomorphics</em>:
      </P>
      <blockquote className="my-7 border-l-2 border-gray-300 dark:border-gray-600 pl-5 text-gray-800 dark:text-gray-200 leading-relaxed">
        <p className="mb-4">
          Gans assumes that the mimetic crisis is organized around some object
          of appetitive attention&mdash;most likely some food source, perhaps a
          recent kill. Ordinarily, among the higher primate species, the object
          would be consumed in order, first by the Alpha animal, then by the
          Beta, and so on. But on this occasion, the mimetic rivalry induced by
          the object overrides the pecking order as all members of the group
          move toward the object at the center. Appetite becomes
          &ldquo;desire,&rdquo; that is, a social phenomenon involving
          one&rsquo;s relation to others and not merely the object itself.
        </p>
        <p className="mb-3">
          Desire intensifies the mimetic crisis. However, within the group,
          some member hesitates, presumably out of something like terror
          (&ldquo;anxiety&rdquo; would not be quite right here), is seen by
          others to hesitate, and is imitated by others. The gesture indicates
          a renunciation, perhaps momentary (but that is enough), of the
          desired object. This, what Gans calls &ldquo;the gesture of aborted
          appropriation,&rdquo; is the first sign. The rivalrous imitation that
          first propels the group toward center and potentially cataclysmic
          violence is converted into a pacifying imitation that de-escalates
          the crisis; the order provided by the animal pecking order is
          replaced by an order mediated by the sign, which defers violence
          through representation. A new species is born: the human, the only
          species, as Gans puts it, that poses a greater danger to its own
          survival than is posed to it by anything in its environment.
        </p>
        <footer className="text-sm text-gray-500 dark:text-gray-400">
          <Q slug="anthropomorphics-origin-and-hypothesis" q="some member hesitates, presumably out of something like terror"><em>Anthropomorphics</em>, &ldquo;Origin and Hypothesis&rdquo;</Q>
        </footer>
      </blockquote>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
        Video:{' '}
        <a
          href="https://youtu.be/FkwR5QYyvWk"
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-1 underline-offset-2 hover:text-gray-700 dark:hover:text-gray-300"
        >
          Jordan Hall, &ldquo;The Little Bang of Generative Anthropology&rdquo;
        </a>
      </p>
      <P k="p34">
        This very simple gesture&mdash;which you might notice is very similar
        to the pointing gesture at the origin&mdash;becomes a sign that means
        not quite love, though I want to say something like love. Gans calls
        it{' '}
        <Q slug="clr-411" q="the first gesture of human love">&ldquo;the first gesture of human love as distinct from mere animal
        affection.&rdquo;</Q>{' '}It&rsquo;s
        the ability to restrain yourself and let things be, and in that being,
        anything is possible. That&rsquo;s what deferral is, and that&rsquo;s
        what generativity is.
      </P>
      <P k="p35">
        In his first Chronicle, Gans wrote:{' '}
        <Q slug="clr-1" q="begins with resentment whereas GA begins with love">&ldquo;Perhaps the most useful way to describe the difference between
        GA and Girard&rsquo;s system is that the latter begins with
        resentment whereas GA begins with love. Human violence is as violent
        as it is only because the first human act is the deferral of
        violence.&rdquo;</Q>
      </P>
      <P k="p36">
        As Adam Katz puts it:{' '}
        <Q slug="on-the-proper-use-of-the-declarative-sentence" q="lets it be, and in letting it be">&ldquo;The sign, in referring to the thing, lets it be, and in letting
        it be, lets us share attention devoted to the thing, rather than
        contend for it.&rdquo;</Q>
      </P>
      <Slide n={16} alt="The center through history: ritual center to central intelligence" />
      <P k="p37">
        You have this originary scene far back in our prehistory, and then you
        have the center throughout history. The point of Center Study is to
        start with that originary point and trace it through history like a
        thread: the first chiefs, the early kings, the empires, the
        twentieth-century states, and ultimately the central intelligence and
        the new kind of center we&rsquo;re opening into today. The center
        extends, and we can use the vocabulary of the center to talk about each
        of these and make them compatible with one another. It&rsquo;s a very
        minimal vocabulary that can explain the anthropology and the political
        theory of our social orders.
      </P>

      <H2 k="h05">V. Center Study as Idiom Laboratory</H2>
      <Slide n={18} alt="Center Study is an idiom laboratory" />
      <P k="p38">
        So what is the discipline? It&rsquo;s an idiom laboratory. That sounds
        like a crazy claim, but two sentences get at it.
      </P>
      <P k="p39">
        First: <Q slug="scenic-linguistic-undecidability" q="infiltrate and reshape the scene">if you want to infiltrate and reshape a scene, you need to be
        primarily concerned with formulating idioms that will stick,
        proliferate, and turn into networks.</Q>{' '}I think this is even more true
        in the age of artificial intelligence and large language models. What
        matters is that the idioms you create&mdash;the new language, the
        neologisms, the terms you coin&mdash;go places. They succeed. They fly
        through the networks, come back to you, and work as new modes of
        thinking.
      </P>
      <P k="p40">
        Second: style is technology. If you imitate and translate
        another&rsquo;s style, you&rsquo;ll be saying things you wouldn&rsquo;t
        have thought of otherwise. <Q slug="language-the-ultimate-source-and-analysis-of-data" q="styles of learning idioms">Idioms are shared styles, and creating styles of learning
        idioms is a way of proposing new idioms.</Q>
      </P>
      <P k="p41">
        The goal is new idioms, new maxims, new durable phrases that let other
        people think in new ways. This goes back to the beginning: other
        disciplines are shutting down thinking, and the goal of Center Study is
        to radically open it up&mdash;radical in the sense of the root, the
        origin point. We always want to go back and see what more we can say.
      </P>
      <Slide n={19} alt="Seven idioms of Center Study" />
      <P k="p42">
        Here are seven idioms I selected; I&rsquo;ll talk through a few.
      </P>
      <P k="p43">
        <strong>Singularized succession in perpetuity.</strong>{' '}All political
        problems are{' '}
        <TermLink href="/concepts/succession" defKey="c:succession" className={TERM_CLASS} title="Concept: succession">succession</TermLink>
        {' '}problems. Who is going to lead in the future? How do you make that
        continuity a priority throughout the social order?
      </P>
      <P k="p44">
        <strong>There is no economy, only the debt to the center.</strong>{' '}This
        is the title of <Q slug="ap2802-ap2802katzbaker" q="debt to the center">an article I co-authored with Adam</Q>, but the phrase is
        more than that. From the first animal sacrifice to the Fed&rsquo;s
        quantitative easing yesterday, we can think about the economy as a{' '}
        <TermLink href="/concepts/debt-and-credit" defKey="c:debt-and-credit" className={TERM_CLASS} title="Concept: debt and credit">debt and credit</TermLink>
        {' '}relationship with the center itself.
      </P>
      <P k="p45">
        <strong>The conversion of assets into data.</strong>{' '}There&rsquo;s a
        lot to say here, but let&rsquo;s say{' '}
        <TermLink href="/concepts/money" defKey="c:money" className={TERM_CLASS} title="Concept: money">money</TermLink>
        {' '}itself is just data, and will become more so.
      </P>
      <P k="p46">
        <strong>The infinite inexhaustibility of pedagogy.</strong>{' '}There will
        always be a need to show others how to do things. When we think about
        what large language models are doing to work and the social order, one
        thing we&rsquo;ll never run out of is ways of teaching and learning
        from each other. Something like continual learning is what the economy
        turns into.
      </P>
      <P k="p47">
        <strong>Language will increasingly approximate programming.</strong>
        {' '}Our programming will increasingly be done in language, and language
        becomes a kind of programming we&rsquo;re always doing. One way to
        describe Center Study is as a language programming language&mdash;a way
        of getting at language itself, from the origin, in order to work on
        language. A lot of what we&rsquo;ll be doing is working on language in
        meta-linguistic ways.
      </P>

      <H2 k="h06">VI. What Is to Be Done?</H2>
      <Slide n={21} alt="The maxim: no theories but in companies" />
      <P k="p48">
        If you take Center Study and the originary scene seriously, what can
        you do? One idiom I haven&rsquo;t said yet: No theories but in
        companies; no companies but through{' '}
        <TermLink href="/concepts/sovereignty" defKey="c:sovereignty" className={TERM_CLASS} title="Concept: sovereignty">sovereignty</TermLink>
        . All of the idioms need to turn into companies.
      </P>
      <Slide n={23} alt="Anglo-Modernity" />
      <P k="p49">
        Why? We&rsquo;re in something I call Anglo-modernity. Modernity is a
        corporate order made up of companies. In the premodern world you had
        tribes, familial relationships, kinship networks. In modernity you have
        a legal order. This begins, I want to say, with the execution of
        Charles I&mdash;the first time in human history a reigning king is
        tried by his own subjects and executed, not killed by a rival faction. For the first time
        the people assert sovereignty over the center. The center is punctured,
        and we&rsquo;ve been dealing with the wound ever since.
      </P>
      <P k="p50">
        Look at the largest companies in the world: they are nearly all
        American companies. The modern world is in some sense the Anglo-American empire.
        It&rsquo;s the US dollar order. It&rsquo;s an order made up of companies. And if you&rsquo;re serious about your ideas, you need to
        turn them into companies.
      </P>
      <Slide n={22} alt="Company ideas from Adam Katz" />
      <P k="p51">Here are a few company ideas from Adam:</P>
      <ul className="text-gray-800 dark:text-gray-200 leading-relaxed mb-5 list-disc pl-6 space-y-2">
        <li>Improving the justice system so much we can imagine not needing it.</li>
        <li>Tying money so closely to productive activity we can transact without it.</li>
        <li>Teaching leadership so comprehensively that it&rsquo;s effective, unquestioned, and minimally obtrusive.</li>
        <li>Making future possibilities so concrete and visible that they can replace currency.</li>
      </ul>
      <P k="p52">
        And then he closes the list: &ldquo;But I of course don&rsquo;t mean
        to close off further discussion with this minimal projection.&rdquo;
        These are very minimal. Where we&rsquo;re going is far more radical
        than any of this. But take the justice one: justice so deeply inscribed
        into the social order that people don&rsquo;t commit crimes because
        they know they&rsquo;d be prosecuted. You don&rsquo;t even need a
        justice order because it works so well.
      </P>
      <Slide n={25} alt="The companies: data security, litigation, judgment, pedagogy, insurance, currency" />
      <P k="p53">
        Some categories of companies: data security, litigation, judgment,
        pedagogy, insurance, currency.
      </P>
      <Slide n={24} alt="A unique politics" />
      <P k="p54">
        Center Study implies what I think is a unique politics: <Q slug="notes-on-governance-and-center-study-politics" q="placing all the bets on a center">placing all
        the bets on a center or prospective or type of</Q>{' '}
        <TermLink href="/concepts/pointman-uninsurable" defKey="c:pointman-uninsurable" className={TERM_CLASS} title="Concept: the pointman">pointman</TermLink>
        {' '}so inside as to turn the central bank and central intelligence
        into a single entity, thereby abolishing both, along with the{' '}
        <Q slug="originary-debt-credit-succession" q="The outside spread is the lender of last resort">outside spread</Q>
        {' '}and{' '}
        <Q slug="originary-debt-credit-succession" q="whoever within a monarchical order">outside option</Q>
        . Everything is to circulate through{' '}
        <TermLink href="/concepts/succession" defKey="c:succession" className={TERM_CLASS} title="Concept: succession">succession</TermLink>
        {' '}practices.
        {' '}That&rsquo;s a lot, and I could go through those terms, but the
        idea is this: at the beginning of Anglo-modernity you get the first
        central bank, the first central intelligence, parliamentary
        governance&mdash;the modern world. Part of what Center Study will do is
        bring all those dislocated, factional, infighting elements of
        sovereignty and governance into a single entity.
      </P>
      <Slide n={26} alt="Diagnosis and prescription" />
      <P k="p55">
        <Q slug="hyperstitching-the-soliciting-of-the-center-and-the-prolonging-of-the-imperative" q="boundary between diagnosis and prescription">The goal of Center Study is to stay as close as possible to the
        boundary between diagnosis and prescription, on the longest timeline
        imaginable&mdash;to always be able to say: this is what everyone is
        already doing, and here&rsquo;s how they might, given certain shifts
        in visible trajectories, do it more explicitly and accountably.</Q>
      </P>
      <P k="p56">
        There&rsquo;s an oscillation with many of these idioms, where at one
        level they seem very profound and at another very trivial. That&rsquo;s
        because what we&rsquo;re trying to do is describe, first, what
        we&rsquo;re already doing, and second, how we might do it even more
        explicitly.
      </P>
      <P k="p57">
        So that&rsquo;s Center Study. There&rsquo;s a{' '}
        <a
          href="https://x.com/centerstudy_"
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-1 underline-offset-2 hover:text-gray-600 dark:hover:text-gray-300"
        >
          Center Study Twitter account
        </a>
        {' '}if you want to follow along. Thank you everyone, and now
        we&rsquo;ll go into Q&amp;A.
      </P>

      <footer className="mt-14 pt-6 border-t border-gray-200 dark:border-gray-700 text-sm text-gray-500 dark:text-gray-400 text-center">
        Next:{' '}
        <Link href="/begin" className="underline hover:text-gray-700 dark:hover:text-gray-300">
          generate a reading path
        </Link>
        {' '}·{' '}
        <Link href="/guide" className="underline hover:text-gray-700 dark:hover:text-gray-300">
          the guide
        </Link>
        {' '}·{' '}
        <Link href="/lectures" className="underline hover:text-gray-700 dark:hover:text-gray-300">
          the introductory lectures
        </Link>
      </footer>
    </main>
  );
}
