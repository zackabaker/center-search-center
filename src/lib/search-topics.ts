// Curated reading for searches whose words don't appear in the texts that
// answer them (owner direction, 2026-12-03). Each entry is a title and a
// verbatim sentence from the text (markdown markup removed, nothing else
// changed); the list is shown above the keyword results when the query is one
// of the topic's spellings.

export type TopicText = { slug: string; title: string; source: string; date: string; text: string };
export type SearchTopic = { id: string; label: string; spellings: string[]; texts: TopicText[] };

const norm = (q: string) => q.toLowerCase().replace(/[^a-z]/g, '');

export const SEARCH_TOPICS: SearchTopic[] = [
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
];

/** The topic a query names, matched on letters only, so "anglomodernity",
 *  "anglo modernity" and "Anglo-Modernity" are the same search. */
export function findTopic(query: string): SearchTopic | null {
  const q = norm(query);
  if (!q) return null;
  return SEARCH_TOPICS.find((t) => t.spellings.includes(q)) ?? null;
}
