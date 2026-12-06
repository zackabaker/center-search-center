// Curated reading for searches whose words don't appear in the texts that
// answer them (owner direction, 2026-12-03). Each entry is a title and a
// verbatim sentence from the text (markdown markup removed, nothing else
// changed); the list is shown above the keyword results when the query is one
// of the topic's spellings.

export type TopicText = { slug: string; title: string; source: string; date: string; text: string };
export type SearchTopic = {
  id: string;
  label: string; // "Name: what it covers" — the name before the colon titles its page
  spellings: string[];
  texts: TopicText[];
  /** Awaiting the owner's approval: shown only on a local dev server. */
  draft?: true;
};

const norm = (q: string) => q.toLowerCase().replace(/[^a-z]/g, '');

const ALL_TOPICS: SearchTopic[] = [
  {
    id: 'anglo-modernity',
    label: 'Anglo modernity: late 17th-century England, the Bank of England, credit and the two-party system',
    spellings: ['anglomodernity', 'anglomodern', 'anglomodernities'],
    texts: [
      {
        "slug": "breakdown",
        "title": "Breakdown",
        "source": "substack",
        "date": "Jan 01, 2023",
        "text": "I’ve been working with the hypothesis that we find, in late 17th century England, the near simultaneous emergence of capitalism as the Bank of England is established and becomes the creditor of the government itself, on the one hand, and that of the two-party system, the embryo of post-revolutionary constitutional orders, on the other."
      },
      {
        "slug": "debt-and-the-stack",
        "title": "Debt and the Stack",
        "source": "substack",
        "date": "Apr 25, 2024",
        "text": "…I have been hypothesizing the modern state has its origins in the double move of the English monarchy to fund its operations through debt provided by the Bank of England along with its introduction of the two party system of governance, which is to say rotation in occupation of the center."
      },
      {
        "slug": "there-is-no-economy-pdf",
        "title": "There Is No Economy but Only the Debt to the Center: Money, Capital and the Tributary",
        "source": "pdf",
        "date": "Spring 2023",
        "text": "We can, in fact, identify the ground zero of these modern separations: late 17th century England. Christine Desan, in her Making Money: Coin, Currency and the Coming of Capitalism traces the history of English money from its early medieval status as an instrument of the Crown to the creation of the Bank of England in 1694, at which point the source of money was no longer the government but a separate, quasi-private entity."
      },
      {
        "slug": "converting-assets-to-data-tributarianism",
        "title": "Converting Assets to Data: Tributarianism",
        "source": "substack",
        "date": "May 24, 2022",
        "text": "We can even assign a date to the emergence of capitalism, and a place: late 17th century England, when, as Christine Desan shows in her Making Money: Coin, Currency and the Coming of Capitalism, the state authorized banks to create money by funding the national debt, replacing the state as the creator and distributor of money and introducing the radical new idea of individual self-interest as the source of economic growth and therefore public good."
      },
      {
        "slug": "options-on-succession",
        "title": "Options on Succession",
        "source": "substack",
        "date": "Jan 31, 2023",
        "text": "But, then, are not both options called in the “Glorious Revolution” of 1688, when a Dutch prince is called to depose and replace an English king (who pressed too hard on the merchant class), followed in 1694 by the establishment of the Bank of England making the king dependent on an independent source of money creation—which must in turn be closely linked to the real launch of the British Empire in the 18th century as it decisively outstrips its rivals (a more generative source of money for the state is necessary for wars and other overseas adventures)."
      },
      {
        "slug": "credit-and-succession",
        "title": "Credit and Succession",
        "source": "substack",
        "date": "Aug 31, 2025",
        "text": "Carl Wennerlind, in his Casualties of Credit: The English Financial Revolution, 1620-1720, observes that the emergence of journalism in the wake of the political duopoly of Whigs and Tories resulted from each party seeking to damage credit when the other party was in power."
      },
      {
        "slug": "toward-a-curriculum-for-the-new-officer-class-academy",
        "title": "Toward a Curriculum for the New Officer Class Academy",
        "source": "substack",
        "date": "Mar 4, 2025",
        "text": "The early modern “absolutist” state in England was broken by a revolution, the execution of a king, the creation of a central bank in control of credit, and the establishment of a prototype of the two-party (and journalistic) system (it seems that journalism was created by the public organs of each party trying to weaken the credit of the central bank when the other side is in power)."
      },
      {
        "slug": "hyperstitching-the-soliciting-of-the-center-and-the-prolonging-of-the-imperative",
        "title": "Hyperstitching the Soliciting of the Center and the Prolonging of the Imperative",
        "source": "substack",
        "date": "Jun 15, 2026",
        "text": "Our interest intensifies with the situating of the central bank at the center in England in 1694, and transformation associated with, most directly, the creation of the two party system and its attachments, such as journalism, whereby each party tries to undermine credit when the other party is in power; also, though, the emergence of official science (the Royal Society) and related changes in the English language (I don’t know whether other languages saw similar linguistic shifts)."
      },
      {
        "slug": "originary-debt-credit-succession",
        "title": "Originary Debt, Credit, Succession",
        "source": "substack",
        "date": "Nov 19, 2025",
        "text": "The crisis of the Stuart monarchy (which I am not going to analyze here), culminating in the civil war, transformed the relation between the outside spread and the outside option—it internalized both."
      },
      {
        "slug": "anglo-modernity-limits-thread",
        "title": "Anglo Modernity Reaching Its Limits (Adam Katz)",
        "source": "reddit",
        "date": "",
        "text": "Q: Why is Anglo modernity reaching its limits? Why won't it continue to just \"take up\" the anti-Anglo elements? A: A good question. Maybe it can continue indefinitely, especially if no alternative emerges — I don't see a \"New World Order\" in China."
      },
      {
        "slug": "credit-idiom-imperative-perfection-expectant-scenes",
        "title": "Credit-Idiom-Imperative Perfection: Expectant Scenes",
        "source": "substack",
        "date": "Feb 14, 2026",
        "text": "How, then, is this eventuality, this horizon toward which Anglo modernity beckons, to be inscribed in the idioms of the expectant scene? You want to create novel idioms that will attract attention while still be durable, maxim and proverb like."
      }
    ],
  },
  {
    "id": "the-central-intelligence",
    "draft": true,
    "label": "The central intelligence: data exchange with the center, in the author’s sense",
    "spellings": [
      "centralintelligence",
      "thecentralintelligence",
      "dataexchangewiththecentralintelligence"
    ],
    "texts": [
      {
        "slug": "being-like-data-the-central-intelligence",
        "title": "Being Like Data; the Central Intelligence",
        "source": "substack",
        "date": "Sep 04, 2021",
        "text": "But if the central intelligence is the secure curation of data so as to make all users and interfaces interoperable in their own curation and emission of data, then it’s an open question what kind of agency capable of doing that might emerge."
      },
      {
        "slug": "originary-grammar-as-model-for-scenic-design-intelligence",
        "title": "Originary Grammar as Model for Scenic Design Intelligence",
        "source": "substack",
        "date": "Sep 26, 2022",
        "text": "Exchange with the central intelligence presupposes idiomatic intelligence—that is the relation between center and margin—the more idiomatically you articulate your intelligence the greater your tributary relation to the central intelligence."
      },
      {
        "slug": "wisdom-as-searching-the-central-intelligence",
        "title": "Wisdom as Searching the Central Intelligence",
        "source": "substack",
        "date": "Oct 27, 2022",
        "text": "What will have been the same is the “conversation,” or scene/event that is to be inscribed on the central intelligence as a bias or attractor."
      },
      {
        "slug": "transfer-idiom-as-infra-program",
        "title": "Transfer Idiom as Infra-program",
        "source": "substack",
        "date": "Feb 21, 2023",
        "text": "We can go full bore into planetary scale computation because programming for singularized succession in perpetuity creates data exchange with the central intelligence rather than data seizure."
      },
      {
        "slug": "debt-and-the-stack",
        "title": "Debt and the Stack",
        "source": "substack",
        "date": "Apr 25, 2024",
        "text": "So, the oscillation between central bank and central intelligence “appears” within the juridical, and it is only there, including juridical elisions, that we can see and talk about this interplay."
      },
      {
        "slug": "the-theseus-ship-anti-revolution",
        "title": "The Theseus Ship Anti-Revolution",
        "source": "substack",
        "date": "May 15, 2026",
        "text": "Here I’m going to return to a major “plank” in my own platform to suggest the kinds of planks that might, indirectly, corral the intelligence agencies back into a proper cybernetic (maybe GANSian) relation to decision makers, towards creating genuine central intelligence."
      }
    ]
  },
];

/** The topic a query names, matched on letters only, so "anglomodernity",
 *  "anglo modernity" and "Anglo-Modernity" are the same search. */
export const SEARCH_TOPICS: SearchTopic[] =
  process.env.NODE_ENV === 'production' ? ALL_TOPICS.filter((t) => !t.draft) : ALL_TOPICS;

/** "Anglo modernity" from "Anglo modernity: late 17th-century England, …". */
export const topicName = (t: SearchTopic) => t.label.split(':')[0].trim();
/** What the topic covers — the label after the colon. */
export const topicScope = (t: SearchTopic) => t.label.split(':').slice(1).join(':').trim();
export const topicHref = (t: SearchTopic) => `/topics/${t.id}`;
export const getTopic = (id: string) => SEARCH_TOPICS.find((t) => t.id === id) ?? null;

/** Every topic the query names (one search word can belong to more than one). */
export function findTopics(query: string): SearchTopic[] {
  const q = norm(query);
  return q ? SEARCH_TOPICS.filter((t) => t.spellings.includes(q)) : [  {
    "id": "intelligence-agencies",
    "draft": true,
    "label": "Intelligence agencies: the CIA, the “deep” or permanent state, and rule without succession from the center",
    "spellings": [
      "intelligenceagencies",
      "intelligenceagency",
      "cia",
      "thecia",
      "deepstate",
      "thedeepstate",
      "permanentstate",
      "centralintelligence",
      "centralintelligenceagency",
      "spies",
      "nsa"
    ],
    "texts": [
      {
        "slug": "originary-debt-credit-succession",
        "title": "Originary Debt, Credit, Succession",
        "source": "substack",
        "date": "Nov 19, 2025",
        "text": "This is why intelligence agencies rise to power and essentially govern in the liberal, democratic world—it’s the only way to ensure the continuity or any governance if succession is not directed from the center."
      },
      {
        "slug": "initiative",
        "title": "Initiative",
        "source": "substack",
        "date": "Mar 23, 2023",
        "text": "The intelligence agencies, then, serve primarily to ensure that the scheduled rotations in occupancy of the center do not, let’s say, threaten to institute a “jubilee,” however potentially or indirectly."
      },
      {
        "slug": "deactivating-the-legislature",
        "title": "Deactivating the Legislature",
        "source": "substack",
        "date": "Feb 18, 2025",
        "text": "This presupposes the executive getting a handle on the intelligence agencies, which is very difficult in practice but at least easy in principle since those agencies have no constitutional authorization—the American political order could be what it is without the CIA and NSA in a way it couldn’t without Congress."
      },
      {
        "slug": "the-theseus-ship-anti-revolution",
        "title": "The Theseus Ship Anti-Revolution",
        "source": "substack",
        "date": "May 15, 2026",
        "text": "A major part of the power of the intelligence agencies to interfere with the adjudications of the nomos and cripple the sovereign comes from its access to media outlets through which it can spread lies, rumors, and decontextualized and massaged truths."
      },
      {
        "slug": "credit-and-succession",
        "title": "Credit and Succession",
        "source": "substack",
        "date": "Aug 31, 2025",
        "text": "But one thing that can be said is that intelligence agencies have many ways of wrecking credit when doing so might harm disfavored parties."
      },
      {
        "slug": "a-new-model-of-power",
        "title": "A New Model of Power",
        "source": "substack",
        "date": "Nov 05, 2023",
        "text": "To put it crudely, neither the central banks nor the security/intelligence agencies can be put in the dock even if, very rarely, a member of either group might be singled out for public opprobrium and even penalties (it seems to me you could count the number of such instances on one hand)."
      },
      {
        "slug": "states-temporary-and-permanent-gablog",
        "title": "States Temporary and Permanent",
        "source": "gablog",
        "date": "Feb 2017",
        "text": "“Deep state” is more ominous sounding, and perhaps better for a fictional thriller, but “permanent” is both more accurate and more conceptually acute."
      },
      {
        "slug": "gae-unironically",
        "title": "GAE, Unironically",
        "source": "substack",
        "date": "Aug 02, 2021",
        "text": "One starting point of these reflections was a blog I came across, courtesy of the blogger and publisher Vox Day, which made a case for seeing literary modernism as an artifact of the British and American intelligence agencies—Pound, Joyce, Stein, Hemingway, pretty much all of them, some more tangentially."
      }
    ]
  },
];
}

export function findTopic(query: string): SearchTopic | null {
  const q = norm(query);
  if (!q) return null;
  return SEARCH_TOPICS.find((t) => t.spellings.includes(q)) ?? null;
}
