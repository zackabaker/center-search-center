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
  /** Few texts centre on it: kept for search, left out of the sitemap and not indexed. */
  thin?: true;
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
  {
    "id": "intelligence-agencies",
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
{
  "id": "prediction-markets",
  "label": "Prediction markets: betting on judged cases, 50/50 odds, the Thirdness market, and betting on the future as a replacement for money",
  "spellings": [
    "bet",
    "bets",
    "betting",
    "bettingmarket",
    "bettingmarkets",
    "gambling",
    "predictionmarket",
    "predictionmarkets",
    "wager",
    "wagering",
    "wagers"
  ],
  "texts": [
    {
      "slug": "thirdness",
      "title": "Thirdness",
      "source": "substack",
      "date": "Dec 02, 2023",
      "text": "The mode of juridical thinking I have been proposing would solve this problem and make it possible to bet on any event precisely by constituting events as juridical, in which case the market would depend upon the faith invested in the company constructing events and issuing judgments."
    },
    {
      "slug": "mining-idioms-in-thirdness",
      "title": "Mining Idioms in Thirdness",
      "source": "substack",
      "date": "Jun 26, 2024",
      "text": "We have here a prediction market, where what is predicted is the judgment to be rendered on actual or potential conflicts articulated as cases."
    },
    {
      "slug": "thirdness-and-the-same-sentence",
      "title": "Thirdness and the Same Sentence",
      "source": "substack",
      "date": "Jun 14, 2024",
      "text": "As part of the case for Thirdness, I proposed establishing bets on curated judgments that are as close to 50/50 as can be determined in advance of doing the research and thinking that arrives at the judgment."
    },
    {
      "slug": "if-then-the-idiom-of-data-exchange-substack",
      "title": "If… Then: The Idiom of Data Exchange",
      "source": "substack",
      "date": "Feb 03, 2024",
      "text": "In setting up Thirdness prediction markets, then, we are also setting up a kind of conceptual game of reframing confrontations so that they are channeled toward data exchange with the center and the horizon of the abolition of the conditions of the terms of the conflict itself."
    },
    {
      "slug": "learncoin",
      "title": "Learncoin",
      "source": "substack",
      "date": "Mar 21, 2024",
      "text": "As you come to think this way within the confines of the Thirdness market, you come to think this way more generally, and apply the justice logic of reasoning to every choice, as every choice can most effectively be framed as one between competing claimants."
    },
    {
      "slug": "singularized-succession-in-perpetuity",
      "title": "Singularized Succession in Perpetuity",
      "source": "substack",
      "date": "Mar 09, 2024",
      "text": "That’s the program, then; to get there involves creating markets constantly on the way towards the abolition of markets by creating spaces where currency is created by betting on pro-social, which is to say singularized in succession, practices."
    },
    {
      "slug": "presence-and-intention-in-sampling-as-currency",
      "title": "Presence and Intention in Sampling as Currency",
      "source": "substack",
      "date": "Aug 03, 2023",
      "text": "We would be literally betting on the future, which means those who are best able to shape, and show they are shaping, the future, will be the ones capable of making those markets."
    },
    {
      "slug": "data-exchange",
      "title": "Data Exchange",
      "source": "substack",
      "date": "Sep 23, 2023",
      "text": "This must involve, one way or another, setting up bets on the outcome of events that presuppose the possibility of a broker who can be trusted on all sides to name the event and constitute its boundaries—boundaries that are ritual, juridical, and disciplinary."
    }
  ]
},
{
  "id": "thirdness",
  "label": "Thirdness: the proposed journal, arbitration firm and judgment company, its betting market and currency, and Peirce's firstness, secondness and thirdness",
  "spellings": [
    "firstness",
    "firstnesssecondnessthirdness",
    "secondness",
    "thethirdness",
    "thirdness"
  ],
  "texts": [
    {
      "slug": "thirdness",
      "title": "Thirdness",
      "source": "substack",
      "date": "Dec 02, 2023",
      "text": "In its original form this proposal was to be, in the first instance, a journal, which would publish essays framing events as hypothetical, potential or virtual “cases,” so as to create an ongoing layering of judgment as a civilizational exercise."
    },
    {
      "slug": "modeling-thirdness",
      "title": "Modeling Thirdness",
      "source": "substack",
      "date": "Feb 15, 2024",
      "text": "What is difficult and new, then, about Thirdness, is figuring conflicts submitable to judgment in terms of data exchange—each party donating and/or receiving data from the center in lieu of such things as punishment or damages."
    },
    {
      "slug": "modeling-thirdness-2",
      "title": "Modeling Thirdness 2",
      "source": "substack",
      "date": "Feb 27, 2024",
      "text": "Thirdness does probably need first of all to be a more conventional online journal, albeit with an interactive component aimed at incorporating feedback and recruiting writers and researchers."
    },
    {
      "slug": "thirdness-and-the-same-sentence",
      "title": "Thirdness and the Same Sentence",
      "source": "substack",
      "date": "Jun 14, 2024",
      "text": "The Thirdness team, for its part, acts according to the logic of the bookie, who establishes odds or a point spread that evens the bets on both sides, allowing for a guaranteed profit through the vig."
    },
    {
      "slug": "mining-idioms-in-thirdness",
      "title": "Mining Idioms in Thirdness",
      "source": "substack",
      "date": "Jun 26, 2024",
      "text": "Since Thirdness aspires to become the world company (either by taking over all other companies or being taken over by a company more capable of actualizing the Thirdness program), it imagines Thirdness currency becoming the only currency."
    },
    {
      "slug": "the-single-source-of-moral-and-intellectual-innovation-gablog",
      "title": "The Single Source of Moral and Intellectual Innovation",
      "source": "gablog",
      "date": "Oct 2017",
      "text": "Thirdness is the recipient and normalization of the interplay of firstness and secondness, founding and institutionalization, but it is also the position of the witness or spectator."
    },
    {
      "slug": "reflections-on-political-economy-from-firstness-to-thirdness",
      "title": "Reflections on Political Economy from Firstness to Thirdness",
      "source": "gablog",
      "date": "Nov 2009",
      "text": "We also have thirdness, though, the totality of dispositions that allow for the welcoming, circulation and modification of the transformations introduced by the entrepreneur."
    }
  ]
},
{
  "id": "artificial-intelligence",
  "label": "Artificial intelligence: large language models, machine creativity, AI in the writing classroom, AI as translation, and what distinguishes humans from machines",
  "spellings": [
    "ai",
    "aiandsemiotics",
    "artificialintelligence",
    "artificialintelligencedata",
    "chatgpt",
    "languagemodel",
    "languagemodels",
    "largelanguagemodel",
    "largelanguagemodels",
    "llm",
    "llms",
    "machineintelligence",
    "machinelearning",
    "semioticsandai"
  ],
  "texts": [
    {
      "slug": "idiomatic-intelligence-and-the-black-box",
      "title": "Idiomatic Intelligence and the Black Box",
      "source": "substack",
      "date": "Jun 12, 2023",
      "text": "LLMs, like all technology, are revelatory because they replace things humans might have done with things machines can now do, which raises the twinned questions of what, exactly, were we doing that got automated, and what are we doing now, confronted with the automation."
    },
    {
      "slug": "brute-force-computation-and-the-debt-to-the-center",
      "title": "Brute Force Computation and the Debt to the Center",
      "source": "substack",
      "date": "May 22, 2024",
      "text": "All that differentiates us fundamentally from the machines, and for the better, is deferral—the deferral of appropriation, which is the source of all human creation."
    },
    {
      "slug": "thinking-only-through-models",
      "title": "Thinking only through Models",
      "source": "substack",
      "date": "Aug 9, 2024",
      "text": "The obsession with distinguishing humans from machines leads to a defensiveness that militates against taking this new opportunity to re-examine the human, leading to the paradoxical result that lists of things humans can do that machines can’t merely provide a menu of AI improvements for the next generation of programmers to attempt."
    },
    {
      "slug": "universal-translation-machine",
      "title": "Universal Translation Machine",
      "source": "substack",
      "date": "Nov 24, 2024",
      "text": "All of the arguments about AI Ethics, AI alignment, AI safety, etc., are all about translating the mass of data we now have collected, tagged and assorted in ways that are “better” rather than “worse,” with no one being able to say exactly what’s better or worse without resorting to liberal bromides."
    },
    {
      "slug": "double-helix-v10-amerika-review",
      "title": "Book Review: My Life as an Artificial Creative Intelligence — Mark Amerika (Adam Katz)",
      "source": "pdf",
      "date": "Jan 2022",
      "text": "Following a long history of apotropaic but ultimately empty phrases like \"truly autonomous creativity,\" once machines produce works indistinguishable from those thought to exhibit \"truly autonomous creativity,\" what then?"
    },
    {
      "slug": "writing-pedagogy-katz2",
      "title": "AI and Writing — Book Review (Adam Katz)",
      "source": "pdf",
      "date": "",
      "text": "And I am, of course, aware that the AI-proof assignments I’m designing will very likely no longer be AI-proof one or two or three new large language models down the road, in which case defending a space for thinking independent of AI is a rearguard action."
    },
    {
      "slug": "anthropomorphics-substack",
      "title": "Anthropomorphics",
      "source": "substack",
      "date": "Sep 30, 2025",
      "text": "To paraphrase Wittgenstein’s maxim about the speaking lion, if an AI was genuinely beyond our comprehension, how would we know it was beyond our comprehension rather than just incomprehensible?"
    },
    {
      "slug": "tagging-and-tracking-the-human",
      "title": "Tagging and Tracking the Human",
      "source": "substack",
      "date": "Aug 14, 2025",
      "text": "The emergence of AI returns us to these questions in a new way, as many of the critiques of AI can themselves be critiqued as returns to earlier, discredited notions of human agency, uniqueness, cognitive specificity, ethical or creative distinctiveness, and so on—although, of course, this all depends upon whether one thinks those earlier critiques were, indeed, discrediting."
    },
    {
      "slug": "tokenizing-deferrality",
      "title": "Tokenizing Deferrality",
      "source": "substack",
      "date": "May 1, 2025",
      "text": "With the use of AI, we could explicate entire languages and reveal them to be vast articulations of the primes, articulations that can be revised in real time."
    }
  ]
},
{
  "id": "imperative-exchange",
  "label": "Imperative exchange: prayer, sacrifice and ancestor worship, the reciprocity of obeying the center and petitioning it, and its breakdown into the declarative",
  "spellings": [
    "imperativeexchange",
    "imperativeexchanges",
    "theimperativeexchange"
  ],
  "texts": [
    {
      "slug": "felicity",
      "title": "Felicity",
      "source": "gablog",
      "date": "Nov 2017",
      "text": "This is what I elsewhere called an “imperative exchange”: if we do what God says we can expect our requests to Him to be honored."
    },
    {
      "slug": "cognition-as-originary-memory",
      "title": "Cognition as Originary Memory",
      "source": "gablog",
      "date": "Jun 2017",
      "text": "Thinking begins with the failure of some imperative exchange—I did this, but reality didn’t supply that, and why in the world should I have expected it to, since it’s not subject to my commands or tied to me by any promise."
    },
    {
      "slug": "beyond-post-sacrificial",
      "title": "Beyond “Post-Sacrificial”",
      "source": "gablog",
      "date": "May 2019",
      "text": "Sacrifice involves an imperative exchange because the human member of the community offering the sacrifice (bringing his goat, or whatever, to the altar) is following an order issued by the deity to offer up some of the fruits provided, ultimately, by that deity; while, in exchange, the sacrifice represents a request, on the part of the one offering the sacrifice, that the deity continue providing these benefits (more goats)."
    },
    {
      "slug": "perfecting-the-imperative-and-imperative-exchange-originary-fintech",
      "title": "Perfecting the Imperative and Imperative Exchange: Originary FinTech",
      "source": "substack",
      "date": "Mar 31, 2026",
      "text": "I have always associated the imperative exchange with prayer, which is always undertaken in obedience to an at least implicit or, rather, “lingering,” imperative to seek “information” from the center and constitutes a request for another imperative (“tell me how to do Your will”)."
    },
    {
      "slug": "the-sovereign-remembering-of-names",
      "title": "The Sovereign Remembering of Names",
      "source": "gablog",
      "date": "Dec 2016",
      "text": "The God whose name is the declarative sentence breaks the imperative exchange and the sacrificial economy not by demanding less of His devotees but by demanding more: by demanding all of you, all the time."
    },
    {
      "slug": "programming-power-and-declarative-culture",
      "title": "Programming, Power and Declarative Culture",
      "source": "gablog",
      "date": "Jan 2018",
      "text": "In the mythical and magical world, declaratives are subordinate to, and provide narrative structure for, imperative exchanges."
    },
    {
      "slug": "anthropomorphics-center-and-distribution",
      "title": "Center and Distribution",
      "source": "book",
      "date": "2020",
      "text": "If we think of the center as the source of distribution and, also, as the effect of its distributions, we will never be able to imagine it makes sense to think of rights without corresponding obligations—the nexus of rights and obligation, the imperative exchange, is simply what distribution from the center entails."
    },
    {
      "slug": "media-technology-and-originary-grammar",
      "title": "Media, Technology and Originary Grammar",
      "source": "substack",
      "date": "Jan 29, 2026",
      "text": "Media, or the stacking of scenes, is the anthropomorphics of imperative exchange."
    },
    {
      "slug": "paradox-and-post-dox",
      "title": "Paradox and Post-Dox",
      "source": "substack",
      "date": "Jul 01, 2026",
      "text": "The imperative gap is where the imperative exchanges get worked out and where credit is granted, extended, retracted, forgiven and enforced."
    }
  ]
},
{
  "id": "education-and-the-university",
  "label": "Education and the university: college, teaching and pedagogy, writing instruction, curriculum, and alternatives to the university",
  "spellings": [
    "academia",
    "college",
    "colleges",
    "curriculum",
    "education",
    "highereducation",
    "pedagogy",
    "professors",
    "school",
    "schooling",
    "schools",
    "teaching",
    "universities",
    "university"
  ],
  "texts": [
    {
      "slug": "property-and-pedagogy",
      "title": "Property and Pedagogy",
      "source": "gablog",
      "date": "Feb 2012",
      "text": "Teaching and learning—showing, pointing—is the most basic element of any iteration of the originary scene upon which we find ourselves, even if part of a successful lesson is enabling the learner to see that, in the end, he has taught himself and can therefore now teach in turn."
    },
    {
      "slug": "competence",
      "title": "Competence",
      "source": "gablog",
      "date": "May 2009",
      "text": "Employers should decide what they want their employees to be able to do; and then they should train them in those skills specific to that job, while relying upon academies that focus on requested skill sets offering credentials that testify to the student’s ability to do x, y and z."
    },
    {
      "slug": "calculus-of-covenants-fifth-generation-warfare",
      "title": "A Calculus of Covenants; or, Fifth Generation Warfare (Adam Katz)",
      "source": "pdf",
      "date": "May 2007",
      "text": "In the last instance, universities provide their graduates with something employers or graduate and professional schools want; somewhere along the line it is likely that other ways of providing that, more cheaply and perhaps better, will be invented."
    },
    {
      "slug": "composition-pedagogy",
      "title": "Composition Pedagogy",
      "source": "gablog",
      "date": "Mar 2008",
      "text": "Proposing a generalized semiotics as the object and means of knowledge making in the academy also re-opens questions regarding the essence, origins and ends of signifying activity."
    },
    {
      "slug": "double-helix-v6-praxis-of-entry",
      "title": "A Praxis of Entry: First-Year Writing as the Critical Thinking Course (Adam Katz)",
      "source": "pdf",
      "date": "Jan 2018",
      "text": "If, as Robert Ennis argued, universities should have an introductory course in critical thinking, the centrality of reading and writing to the disciplines suggests that First-Year Writing, properly understood, is that course."
    },
    {
      "slug": "writing-pedagogy-katz",
      "title": "From Novice to Apprentice: A Pedagogy of \"Academic Discourse\" (Adam Katz)",
      "source": "pdf",
      "date": "",
      "text": "We can speak of a scene of pedagogy as a scene of inquiry and a scene of apprenticeship, and what counts as a pedagogical scene is that some on the scene guide others to see the same thing as them, a “same thing” that is a construct of the scene itself."
    },
    {
      "slug": "force-and-education",
      "title": "Force and Education",
      "source": "gablog",
      "date": "Feb 2018",
      "text": "A side effect of seeing education explicitly as the process of recruitment to the elites and essentials is making “protest” unthinkable."
    },
    {
      "slug": "double-helix-v8-natures-of-data-review",
      "title": "Book Review: Natures of Data — Fischer et al. (Adam Katz)",
      "source": "pdf",
      "date": "Jan 2020",
      "text": "It makes sense that universities, and therefore each of its individual units, are asked to explain, and justify with \"data,\" what, exactly, they do for students."
    },
    {
      "slug": "trails-of-liminal-succession",
      "title": "Trails of Liminal Succession",
      "source": "substack",
      "date": "Oct 29, 2024",
      "text": "Scientific and engineering education would, of course, be central, but the holism of the medieval university would be recalled as well and center study would provide the all-encompassing and open-ended (ever hypothetical) curriculum embracing the human and social sciences, and the physical sciences within them."
    },
    {
      "slug": "the-thing-that-it-is-toward-a-curriculum-for-the-officer-class",
      "title": "The Thing That It Is: Toward a Curriculum for the Officer Class",
      "source": "substack",
      "date": "Jan 3, 2025",
      "text": "Beyond my own “belief,” I would make the case that only through the originary hypothesis and the center study that follows from it, can a comprehensive curriculum be developed that overcomes the fragmentation of the modern disciplines without resorting to some kind of orthodoxy, much less the trivium of the medieval university."
    }
  ]
},
{
  "id": "absolutism",
  "label": "Absolutism: absolute monarchy, absolute sovereignty, Filmer, and \"sovereignty is conserved\"",
  "spellings": [
    "absolutemonarchs",
    "absolutemonarchy",
    "absolutesovereignty",
    "absolutestate",
    "absolutism",
    "absolutist",
    "absolutists",
    "louisxiv",
    "neoabsolutism",
    "sunking"
  ],
  "texts": [
    {
      "slug": "absolutism-some-clarifications-gablog",
      "title": "Absolutism: Some Clarifications",
      "source": "gablog",
      "date": "May 2017",
      "text": "But the argument for absolutism, compressed most economically in the principle “sovereignty is conserved,” is more a tautological maxim than a preference based on some other ethical, moral, economic or aesthetic principle."
    },
    {
      "slug": "the-modernity-of-absolutism",
      "title": "The Modernity of Absolutism",
      "source": "gablog",
      "date": "Aug 2017",
      "text": "But while Filmer’s argument for the absolute power of kings is really exemplary and a model of reasoning, contemporary absolutists find the modern absolutist monarchs to be highly problematic."
    },
    {
      "slug": "absolutism-and-history-gablog",
      "title": "Absolutism and History",
      "source": "gablog",
      "date": "May 2017",
      "text": "The absolutist monarch consolidated power by reducing all subjects to equidistance from his own central power; the next, fairly obvious, step is to ask why we need the king to establish this equidistance from the center."
    },
    {
      "slug": "the-anthropoetics-of-power",
      "title": "The Anthropoetics of Power",
      "source": "pdf",
      "date": "",
      "text": "We can think about the distinction between liberalism and absolutism in terms of the conflicting notions of equality and hierarchy; individualism and the primacy of the social; self-interest and virtue; nominalism and realism; materialism and faith; proceduralism and responsible decision."
    },
    {
      "slug": "absolute",
      "title": "Absolute",
      "source": "gablog",
      "date": "Jul 2016",
      "text": "It’s a democratic prejudice (confirmed, though, by 20th century dictatorships) that an absolute sovereign will suppress all criticism and deviation from the “party line.”"
    },
    {
      "slug": "centerism-gablog",
      "title": "Centerism",
      "source": "gablog",
      "date": "Mar 2018",
      "text": "Absolutist GA, or centerism, sees the defense of the center by those who best see the threats to it as primary, since that defense is what holds together the positions arrayed around the center."
    },
    {
      "slug": "absolutist-economies-gablog",
      "title": "Absolutist Economies",
      "source": "gablog",
      "date": "Aug 2017",
      "text": "The problem for an absolutist order is to re-embed individuals in ordered hierarchies, which is to say “de-abstract” them."
    },
    {
      "slug": "threading-through-history",
      "title": "Threading through History",
      "source": "substack",
      "date": "Mar 02, 2023",
      "text": "Any king who had his decision implemented as intended was absolutist to that extent, not in spite of his reliance on attending to the interests of the nobility, merchants, peasantry, Church and so on, but precisely because he did attend to them."
    }
  ]
},
{
  "id": "nick-land-and-neoreaction",
  "label": "Nick Land and neoreaction: Land's technocapital, accelerationism, Moldbug/Yarvin, the Cathedral, and formalism",
  "spellings": [
    "accelerationism",
    "accelerationist",
    "curtisyarvin",
    "darkenlightenment",
    "landian",
    "menciusmoldbug",
    "moldbug",
    "neoreaction",
    "neoreactionaries",
    "neoreactionary",
    "nickland",
    "nrx",
    "yarvin"
  ],
  "texts": [
    {
      "slug": "technopower",
      "title": "Technopower",
      "source": "gablog",
      "date": "Aug 2016",
      "text": "More likely than Land’s utopia, I think, is that even a half-way competent sovereign will be able to bring into its service enough technological capability to counter the new techno-powers—new forms of encryption will always generate new forms of decryption and the state will always have an intense interest in preventing the un-decryptable."
    },
    {
      "slug": "sovereignty-heisenbergian-and-godelian",
      "title": "Sovereignty Heisenbergian and Godelian",
      "source": "gablog",
      "date": "Mar 2017",
      "text": "The problem posed by formalist neo-reactionary theory is the discrepancy between actual power and formal power: the power exercised by, say, the media, goes unrecognized in a political theory that refuses to look past the obfuscations of the public/private, state/civil society distinction."
    },
    {
      "slug": "reaction-as-political-praxis",
      "title": "Reaction as Political Praxis",
      "source": "gablog",
      "date": "Sep 2016",
      "text": "Sovereignty has a thousand faces (Harvard, Soros, the Federal Reserve…), but they converge in what neoreaction calls the “Cathedral” or what I would prefer to call the “Inquisition,” with its suggestion of a dialectic between the formulation of doctrine and the identification and punishment of heretics."
    },
    {
      "slug": "within-language",
      "title": "Within Language",
      "source": "gablog",
      "date": "Mar 2018",
      "text": "The frame implicit in Moldbug’s claim enables us to see the sovereign as setting priorities, delegating powers, distributing resources, signaling intentions, overseeing operations, and so on, in a way we couldn’t have seen otherwise—it also allows us to see how divided power subverts all these prerogatives of sovereignty."
    },
    {
      "slug": "hostages-proxies-and-moles",
      "title": "Hostages, Proxies, and Moles",
      "source": "gablog",
      "date": "Nov 2018",
      "text": "One extremely important contribution made by the alt-right and neo-reaction has been the enormous enrichment of the vocabulary we have available for studying social actors and actions."
    },
    {
      "slug": "scenic-technics",
      "title": "Scenic Technics",
      "source": "substack",
      "date": "Dec 6, 2020",
      "text": "Yarvin’s argument draws upon anthropological assumptions regarding what is good for humans, on both an individual and communal level, as one rarely sees such assumptions advanced, much less defended, on the “technocratic” side, which wants to retain control of the questions asked."
    },
    {
      "slug": "paradox-and-post-dox",
      "title": "Paradox and Post-Dox",
      "source": "substack",
      "date": "Jul 01, 2026",
      "text": "One argument I could make for a kind of “accelerationism” is that this continual linguistic updating will likely accelerate with accelerations in the expectancy of scenes (the myriad ways operating on one scene requires reference to other scenes with devices planted in the one you operate on) and that, furthermore, participating in this process as intentionally as possible is what will count as “freedom” under enhanced scenic expectancy."
    }
  ]
},
{
  "id": "bertrand-de-jouvenel",
  "label": "Bertrand de Jouvenel: On Power, the high-low alliance against the middle, and the Jouvenelian model",
  "spellings": [
    "bertranddejouvenel",
    "dejouvenel",
    "highlow",
    "highlowalliance",
    "highlowvmiddle",
    "highlowvsthemiddle",
    "hlvm",
    "jouvenel",
    "jouvenelian",
    "onpower"
  ],
  "texts": [
    {
      "slug": "nemesis-jouvenelian-liberal-model",
      "title": "Book Review: Nemesis — The Jouvenelian vs. the Liberal Model of Human Orders (Adam Katz)",
      "source": "pdf",
      "date": "",
      "text": "The “Jouvenelian model” Bond is referring to, and which his book is opposing to the liberal model, starts from the assumption that “there is in every society a centre of control” (24)."
    },
    {
      "slug": "absolutist-sovereignty",
      "title": "Absolutist Sovereignty",
      "source": "gablog",
      "date": "Oct 2016",
      "text": "The assertion of absolute power by the earliest kings (in Europe, at least, but de Jouvenel sees the model as universally applicable) resulted from their monarchical projects being stymied by the aristocrats they relied upon, who retained their land and men and therefore power (even if it was land and power nominally owned and actually distributed by the king)."
    },
    {
      "slug": "p-ower-gablog",
      "title": "(P)ower",
      "source": "gablog",
      "date": "Sep 2017",
      "text": "Power, as de Jouvenel says, is credit, which suggests that the origin of power is in the ceding of the decision to one person, or at least a single will, when all have to adhere to the same decision."
    },
    {
      "slug": "states-temporary-and-permanent-gablog",
      "title": "States Temporary and Permanent",
      "source": "gablog",
      "date": "Feb 2017",
      "text": "Modernity is a high-low war against the middle, a demolition ball taken to all mediating institutions and traditions time and time again."
    },
    {
      "slug": "sovereignty-and-standardization",
      "title": "Sovereignty and Standardization",
      "source": "gablog",
      "date": "Mar 2017",
      "text": "Here’s a radical (radically reactionary) claim: all mass production is part of a high-low alliance against the middle, and works toward the subversion of secure central power."
    },
    {
      "slug": "regime-transplantation",
      "title": "Regime Transplantation",
      "source": "gablog",
      "date": "Feb 2018",
      "text": "I have to state a little more of the obvious: the reason for anti-discrimination law is because such law is pretty much the Platonic form of the high-low vs. the middle strategy used by Power, in this case the State, to centralize power."
    },
    {
      "slug": "some-further-inquiry-into-hlvm-gablog",
      "title": "Some further inquiry into HLvM",
      "source": "gablog",
      "date": "Apr 2019",
      "text": "The middle is those with an interest in preserving workable modes of authority within intelligible chains of command."
    },
    {
      "slug": "the-high-low-alliance-toward-a-middlist-absolutist-politics",
      "title": "The High-Low Alliance: Toward a Middlist Absolutist Politics",
      "source": "gablog",
      "date": "Jul 2016",
      "text": "From a pedagogical, rhetorical and propagandistic standpoint, “absolutism” has a lot to recommend itself in the middlistic struggle against the high-low alliance."
    }
  ]
},
{
  "id": "data-exchange",
  "label": "Data exchange: exchanging data with the center in place of money, penalties and damages; converting assets into data; Thirdness and the stack",
  "spellings": [
    "assetstodata",
    "convertingassetstodata",
    "dataascurrency",
    "dataexchange",
    "dataexchanges",
    "dataseizure",
    "exchangeofdata"
  ],
  "texts": [
    {
      "slug": "data-exchange",
      "title": "Data Exchange",
      "source": "substack",
      "date": "Sep 23, 2023",
      "text": "Money is already data, insofar as it provides us with information regarding relations of dependency and the capacity to mobilize resources; so, that data can be made increasingly explicit in non-monetary forms, in which case money can also be replaced by exchanges of data."
    },
    {
      "slug": "data-as-currency-and-the-debt-to-the-center",
      "title": "Data as Currency and the Debt to the Center",
      "source": "substack",
      "date": "Apr 04, 2023",
      "text": "This is where the hardest and most important thinking of today belongs, I think: in theorizing the conversion of assets into data and the exchange of data as currency to settle our debts—to the center, eventually, but only through circulation."
    },
    {
      "slug": "modeling-thirdness",
      "title": "Modeling Thirdness",
      "source": "substack",
      "date": "Feb 15, 2024",
      "text": "What is difficult and new, then, about Thirdness, is figuring conflicts submitable to judgment in terms of data exchange—each party donating and/or receiving data from the center in lieu of such things as punishment or damages."
    },
    {
      "slug": "if-then-the-idiom-of-data-exchange-substack",
      "title": "If… Then: The Idiom of Data Exchange",
      "source": "substack",
      "date": "Feb 03, 2024",
      "text": "Data exchange is always with the center, so to think in terms of converting judgments, ordinarily rendered in money or the “currency” of prison time or some other penalty has to be mediated through the center."
    },
    {
      "slug": "converting-assets-to-data-tributarianism",
      "title": "Converting Assets to Data: Tributarianism",
      "source": "substack",
      "date": "May 24, 2022",
      "text": "This will all be geared toward the data exchange that replaces capitalism, as systems of subscriptions to providers linked in networks with other providers circling back to the provided for as contributors in a festive participation with computational and other non-human forms of intelligence."
    },
    {
      "slug": "being-like-data-the-central-intelligence",
      "title": "Being Like Data; the Central Intelligence",
      "source": "substack",
      "date": "Sep 04, 2021",
      "text": "Peirce’s declaration that we are each and every one of us an insurance company undergoes the not so great translation into we are each and every one of us a site of data exchange overlapping with myriad other such sites."
    },
    {
      "slug": "debt-and-the-stack",
      "title": "Debt and the Stack",
      "source": "substack",
      "date": "Apr 25, 2024",
      "text": "Thinking the juridical through debt enforcement/forgiveness facilitates the transition to data exchange because it requires some mode of quantification, even if only metaphorical at times."
    },
    {
      "slug": "data-as-currency",
      "title": "Data as Currency",
      "source": "substack",
      "date": "Jun 8, 2021",
      "text": "The exchanges within the stack can be readily understood as data exchanges once we presuppose the perfecting of practice as the grammar of the stack."
    },
    {
      "slug": "assigning-for-interoperability",
      "title": "Assigning for Interoperability",
      "source": "substack",
      "date": "Jan 15, 2021",
      "text": "Being maximally addressable—obeying and defying imperatives, authenticating or “decertifying” ostensives, drawing out imperatives from ostensives constitutive of the other’s declaratives—facilitates data exchange."
    }
  ]
},
{
  "id": "post-sacrificial",
  "label": "Post-sacrificial: the order that follows the end of sacrifice and imperative exchange, the Axial Age, the absolute imperative and the individual as a center not to be sacrificed",
  "spellings": [
    "postsacrifice",
    "postsacrificial",
    "postsacrificialcentrality",
    "postsacrificialculture",
    "postsacrificialorder",
    "postsacrificialworld"
  ],
  "texts": [
    {
      "slug": "beyond-post-sacrificial",
      "title": "Beyond “Post-Sacrificial”",
      "source": "gablog",
      "date": "May 2019",
      "text": "I’ve been using the phrase “post-sacrificial culture,” generally in conjunction with the “Axial Age acquisitions,” to refer to the breakdown of the “imperative exchange” constitutive of sacrifice."
    },
    {
      "slug": "anthropomorphics-post-sacrificial-centrality",
      "title": "Post-Sacrificial Centrality",
      "source": "book",
      "date": "2020",
      "text": "This is what creates the possibility for each and every one of us to become a center—that is, as one who is not to be sacrificed or violently centralized."
    },
    {
      "slug": "design-and-the-attentional-economy",
      "title": "Design and the Attentional Economy",
      "source": "gablog",
      "date": "Jan 2020",
      "text": "Calling the social orders marked by this revelation “post-sacrificial” is not to argue that such bad faith centering of the other no longer takes place—obviously, it’s quite common—but that everyone knows it’s wrong, can see it in others, and require elaborate rationalizations to carry it out."
    },
    {
      "slug": "can-networks-crowd-out-markets-gablog",
      "title": "Can Networks Crowd Out Markets?",
      "source": "gablog",
      "date": "Feb 2019",
      "text": "In a post-sacrificial order, there are no more exchanges with the gods, or even God: what God has given us is everything and incommensurable with any return; what each of us gives to God is also everything, all of us, even in the knowledge of its utter inadequacy."
    },
    {
      "slug": "total-semiotics-or-exteriorizing-the-interiors",
      "title": "Total Semiotics, or Exteriorizing the Interiors",
      "source": "gablog",
      "date": "Apr 2019",
      "text": "Post-sacrificial modes of being involve giving over our desires and resentments to the center in the knowledge we will have to sustain our attention towards the center so as to be worthy of when those desires and resentments come back transformed into imperatives from the center."
    },
    {
      "slug": "naming-origins-and-the-necessary-self-referentiality-of-social-order-gablog",
      "title": "Naming, Origins and the Necessary Self-Referentiality of Social Order",
      "source": "gablog",
      "date": "Nov 2018",
      "text": "This repudiation of sacrificial thinking must have had an origin, and every event in a post-sacrificial order iterates that origin."
    },
    {
      "slug": "from-metapolitics-to-politics",
      "title": "From Metapolitics to Politics",
      "source": "gablog",
      "date": "Jun 2019",
      "text": "In a post-ritual, post-sacrificial, world, the disciplines take up the slack, and the centers we deal with are entities like “society,” “selves,” “community,” “morality,” “profession,” “economy,” and so on."
    },
    {
      "slug": "sacral-kingship-and-after-preliminary-reflections",
      "title": "Sacral Kingship and After: Preliminary Reflections",
      "source": "gablog",
      "date": "Jun 2017",
      "text": "So, the problem of absolutism is then a problem of establishing a post-sacrificial order."
    }
  ]
},
{
  "id": "metaphysics",
  "label": "Metaphysics: the primacy of the declarative sentence, Greek philosophy and literacy, metaphysical liberalism and post-metaphysical thinking",
  "spellings": [
    "antimetaphysical",
    "metaphysic",
    "metaphysical",
    "metaphysicalculture",
    "metaphysics",
    "postmetaphysical",
    "postmetaphysics"
  ],
  "texts": [
    {
      "slug": "sovereign-commands-anarchistic-demands-gablog",
      "title": "Sovereign Commands, Anarchistic Demands",
      "source": "gablog",
      "date": "Apr 2017",
      "text": "I would now strengthen that claim as follows: metaphysics is the attempt to subordinate other elementary linguistic forms to the declarative, which means to eliminate them as independent forms."
    },
    {
      "slug": "anthropomorphics-talk-of-the-center",
      "title": "Talk of the Center",
      "source": "book",
      "date": "2020",
      "text": "The reason metaphysics needs to be dismantled is that the interests of metaphysics lie in ensuring that all imperatives and ostensives are controlled and guaranteed in advance by declaratives, and this is an infiltration and subversion of the ostensive-imperative world."
    },
    {
      "slug": "virality-and-sovereignty",
      "title": "Virality and Sovereignty",
      "source": "gablog",
      "date": "Apr 2017",
      "text": "The origin and purpose of metaphysics are thoroughly political—metaphysics emerged in Ancient Greece, with the emergence of the creation of relations between rulers and ruled and the suppression of the sacrificial rites of more primitive communities."
    },
    {
      "slug": "anthropomorphics-metalanguage-and-metapolitics",
      "title": "Metalanguage and Metapolitics",
      "source": "book",
      "date": "2020",
      "text": "In hypostatizing the declarative sentence, metaphysics merely treats the metalanguage of literacy as referring to an actual, if ideal, order."
    },
    {
      "slug": "anthropoetics-marginalist-politics",
      "title": "Marginalist Politics, Political Grammar (Adam Katz)",
      "source": "pdf",
      "date": "Jun 2008",
      "text": "In politics, metaphysics means a belief in the transparency of the imperative center to declarative statements, or in the causal relation by which the latter can be formulated so as to transform the former in reliable ways."
    },
    {
      "slug": "center-alignment",
      "title": "Center Alignment",
      "source": "gablog",
      "date": "May 2018",
      "text": "The power of metaphysics lies in the assumption that certain truths stand outside of the centered order, and can therefore be used as a standard to judge any such order."
    },
    {
      "slug": "back-to-grammar",
      "title": "Back to Grammar",
      "source": "substack",
      "date": "Apr 15, 2023",
      "text": "It is the desire to maintain the scene, or the terror at having it collapse, that creates meaning here, and metaphysics is (to gesture toward Heidegger) the forgetting that meaning relies on the scenic."
    },
    {
      "slug": "gasc-2019-paper",
      "title": "GASC 2019 Paper",
      "source": "gablog",
      "date": "Jun 2019",
      "text": "The reason for the linguistic turn is that the metaphysical scene of humanism, predicated upon the metalinguistics of literacy, could no longer effectively defer violence."
    },
    {
      "slug": "originary-grammar-and-political-transparency",
      "title": "Originary Grammar and Political Transparency",
      "source": "gablog",
      "date": "Nov 2007",
      "text": "Metaphysics assumes a world saturated by existing objects, material and immaterial, all of which objects can, in principle, be known or made present–if nothing is missing, where does the need for the sentence come from?"
    }
  ]
},
{
  "id": "apocalypse-and-millennialism",
  "label": "Apocalypse and millennialism: the end of days, apocalyptic politics, post-millennialism, Messianic expectation and history as a scene",
  "spellings": [
    "apocalypse",
    "apocalypses",
    "apocalyptic",
    "apocalypticism",
    "apocalyptictheories",
    "apocalyptictheory",
    "endofdays",
    "endtimes",
    "eschatological",
    "eschatology",
    "millenarian",
    "millenarianism",
    "millennialism",
    "postmillennial",
    "postmillennialism"
  ],
  "texts": [
    {
      "slug": "post-millennialism-and-originary-grammar",
      "title": "Post-millennialism and Originary Grammar",
      "source": "gablog",
      "date": "Jul 2011",
      "text": "The post-millennial would mean that we don’t any more believe in an event to end all events."
    },
    {
      "slug": "a-kind-of-apocalyptic-politics",
      "title": "A Kind of Apocalyptic Politics",
      "source": "gablog",
      "date": "Jan 2016",
      "text": "“Apocalypse,” after all, just means “revelation,” which would mean that an apocalyptic politics aims at revealing everything."
    },
    {
      "slug": "the-big-scene-is-the-anthropological-basis-of-anarchist-ontology-gablog",
      "title": "The Big Scene is the Anthropological Basis of Anarchist Ontology",
      "source": "gablog",
      "date": "Apr 2019",
      "text": "Western “history” is, we could say, the history of the deserved fall of empires until the establishment of the one true empire at the end of days."
    },
    {
      "slug": "promise-fraud-the-options-on-the-imperative-messiah",
      "title": "Promise, Fraud, the Options on the Imperative, Messiah",
      "source": "substack",
      "date": "Mar 15, 2026",
      "text": "If we were to stop thinking Messianically, or apocalyptically, it seems as if it would all just be one damned thing after another."
    },
    {
      "slug": "discipline-and-debt",
      "title": "Discipline and Debt",
      "source": "gablog",
      "date": "Jan 2019",
      "text": "It is the derogation from competence represented by debt and money that encourages fantasies of a complete abolition of debt, obligation, and servitude in an apocalyptic revelation."
    },
    {
      "slug": "the-offspring-of-the-progenitor-of-lies",
      "title": "The Offspring of the Progenitor of Lies",
      "source": "gablog",
      "date": "Jan 2016",
      "text": "Here, then, is where the apocalyptic politics I proposed in my previous post has its site of emergence—in being told, in sensing, that one “can’t say that,” in seeing others being censored, intimidated and punished for saying something that has at least some truth to it."
    },
    {
      "slug": "a-cybernetics-of-judaism",
      "title": "A Cybernetics of Judaism",
      "source": "substack",
      "date": "Jan 12, 2024",
      "text": "“Messiah” can be something like a measuring rod for the state of governance, a measuring rod in whose use Jews might specialize but which could be useful to anyone."
    }
  ]
},
{
  "id": "auto-immunology",
  "label": "Auto-immunology: liberal order as an auto-immune disorder, anaphylaxis, anti-totalitarian over-reaction and immunity to the victimary",
  "spellings": [
    "anaphylaxis",
    "autoimmune",
    "autoimmunedisorder",
    "autoimmunity",
    "autoimmunological",
    "autoimmunology",
    "immunological",
    "immunology"
  ],
  "texts": [
    {
      "slug": "mimesis-center-auto-immunology",
      "title": "Mimesis, the Center and Auto-Immunology: A Review of Psychopolitical Anaphylaxis (Adam Katz)",
      "source": "pdf",
      "date": "",
      "text": "Indeed, if we are suffering from “anaphylaxis,” that is, an exaggerated and potentially deadly response of the body to some disturbance that is not really that dangerous, can we not attribute this over-reaction to the anti-“totalitarian” fervor that has guided Western politics since WW II?"
    },
    {
      "slug": "nationalism-and-biopolitics",
      "title": "Nationalism and Biopolitics",
      "source": "gablog",
      "date": "Feb 2016",
      "text": "Liberalism’s autoimmune response to the catastrophic eruption of biological differences that had been assumed marginalized was to transform itself into a self-enclosed, self-reproducing and viral system of rights that automatically excludes any claim tainted by the biological—and, like any good autoimmune system, attacks the carriers of such claims."
    },
    {
      "slug": "revivalistics",
      "title": "Revivalistics",
      "source": "substack",
      "date": "Oct 09, 2021",
      "text": "But a lot can, and has, gone wrong in this transition: much of modern civilization can be seen as a kind of auto-immune disorder, where our ability to detect orderings that not only are explicitly based on sacrifice (e.g., inter-group vendettas) but the “potential” within not obviously sacrificial orderings to “revert” back to sacrifice has led us to find and fear dangers which are in fact negligible."
    },
    {
      "slug": "immunology",
      "title": "Immunology",
      "source": "gablog",
      "date": "Nov 2015",
      "text": "We don’t need better arguments against the victimary—we need the political and cultural equivalent of vaccinations."
    },
    {
      "slug": "a-note-on-civilization-and-periodization",
      "title": "A Note on Civilization and Periodization",
      "source": "gablog",
      "date": "Feb 2015",
      "text": "So, what is happening now is the sharpening of the anti-civilizational pincer movements, which have lost their play character and the inhibitions that accompanied it; the defense of modernity, under the assumption that attacks on it are mere parasites, rather than an auto-immune breakdown; and the search, more or less conscious, for a new rhythm of civilization, in which a renewed civilizing process can simultaneously keep the perennial threats of barbarism and savagery in view."
    }
  ]
},
{
  "id": "play",
  "label": "Play: games, rules and moves, play as framed equality, games as a model for rights and governance",
  "spellings": [
    "game",
    "gameplay",
    "games",
    "languagegame",
    "languagegames",
    "play",
    "playing",
    "rulesofthegame",
    "worldgame"
  ],
  "texts": [
    {
      "slug": "the-terror-of-the-given",
      "title": "The Terror of the Given",
      "source": "gablog",
      "date": "May 2012",
      "text": "An entry point into what I have taken to calling “marginalist,” “exodian” and, now, “secessionist” thinking is integrating “rights” into specific centerless games (with, if necessary, referees) which define those moves which place you inside or outside of the game—rather than locating rights in the human being as such."
    },
    {
      "slug": "praxis",
      "title": "Praxis",
      "source": "gablog",
      "date": "Feb 2020",
      "text": "So, this is a kind of paradox to be embodied: knowing it’s a game—or, really, the more open-ended “play”—while simultaneously taking it completely seriously."
    },
    {
      "slug": "after-liberalism",
      "title": "After Liberalism",
      "source": "gablog",
      "date": "Jun 2014",
      "text": "Instead of adjudication, and the increasingly encumbered and arbitrary discourses of “rights,” maybe there will be a space to treat culture as play and games."
    },
    {
      "slug": "frame-symmetry-equality",
      "title": "Frame, Symmetry, Equality",
      "source": "gablog",
      "date": "Aug 2016",
      "text": "The most productive form the feeling for equality takes is that of play, which is a completely framed event: everyone in the act of playing knows that who they are in the act is completely defined by the act and everyone’s participation in it."
    },
    {
      "slug": "hostages-proxies-and-moles",
      "title": "Hostages, Proxies, and Moles",
      "source": "gablog",
      "date": "Nov 2018",
      "text": "We’re always immersed in games, that is, and all we can do is solicit and elicit new moves within them."
    },
    {
      "slug": "moral-ethical-governance",
      "title": "Moral, Ethical Governance",
      "source": "gablog",
      "date": "Sep 2018",
      "text": "There has to be a game-like or play-like structure to these meta-constraints, because otherwise the government is reduced to liberal utilitarianism, leaving itself to be assailed constantly for providing less than maximum happiness for the greater number, rather than interwoven into the entire social fabric as the guiding thread."
    },
    {
      "slug": "notes-on-equality",
      "title": "Notes on Equality",
      "source": "gablog",
      "date": "Jan 2013",
      "text": "The only possible politics in the ongoing self-dismantling of modernity is one that seeks to clarify the rules according to which we are playing."
    },
    {
      "slug": "the-v-e-o-rticist-app",
      "title": "The V(e/o)rticist App",
      "source": "gablog",
      "date": "Jul 2020",
      "text": "Either we play according to the rules of some algorithm or we help design their rules—and “helping design” is ultimately a more complex form of “playing according to.”"
    }
  ]
},
{
  "id": "firms-and-corporations",
  "label": "Firms and corporations: the chartered corporation, government as corporation, monopoly and data security firms, corporate power and victimary politics",
  "spellings": [
    "businessfirm",
    "chartercorporation",
    "companies",
    "company",
    "corporate",
    "corporation",
    "corporations",
    "firm",
    "firms",
    "futureofthefirm",
    "incorporation",
    "thefirm"
  ],
  "texts": [
    {
      "slug": "incorporation-gablog",
      "title": "Incorporation",
      "source": "gablog",
      "date": "Sep 2017",
      "text": "Corporations have been so successful (“adaptable”) because they presuppose an absolutist ontology."
    },
    {
      "slug": "anthropomorphics-center-and-distribution",
      "title": "Center and Distribution",
      "source": "book",
      "date": "2020",
      "text": "The fact that corporations need to be chartered by the state, which could in principle revoke any charter once the corporation ceases to serve its declared primary function means that the primacy of the state over economic agencies is already conceded, even in liberal societies."
    },
    {
      "slug": "a-new-model-of-power",
      "title": "A New Model of Power",
      "source": "substack",
      "date": "Nov 05, 2023",
      "text": "There might be many firms offering judgments, perhaps specialized across separate fields, but I would hypothesize the emergence and perhaps continual re-emergence of a centralized data security firm that attains a temporary monopoly on treating data for purposes of judgment."
    },
    {
      "slug": "monopoly",
      "title": "Monopoly",
      "source": "substack",
      "date": "May 14, 2025",
      "text": "A more monopolistic firm will even try to control the supply chains, as many links down the chain as possible, and this is itself only the next step from ensuring their regularity."
    },
    {
      "slug": "converting-assets-to-data-tributarianism",
      "title": "Converting Assets to Data: Tributarianism",
      "source": "substack",
      "date": "May 24, 2022",
      "text": "A firm that can render itself relatively exempt from the rolling war crimes trial by anticipating expected future charges and immunizing itself against them through preferential hiring, an active HR division, properly vetted diversity training, etc., increases its own value significantly relative to firms incapable of establishing such a regime."
    },
    {
      "slug": "thirdness",
      "title": "Thirdness",
      "source": "substack",
      "date": "Dec 02, 2023",
      "text": "But this was to lay the ground for the creation of a kind of arbitration firm, as the power of the analysis demonstrated in the essays written for the journal would recommend the practitioners of this mode of inquiry as an impartial arbiter for real world disputes."
    },
    {
      "slug": "nomos-class-action",
      "title": "Nomos/Class Action",
      "source": "substack",
      "date": "Sep 12, 2024",
      "text": "In fact, the kind of company I’m proposing here would privilege security firms, in particular those concerned with data security, over those kinds of “late industrial age” corporations more likely to spill chemicals into rivers (or fill fast foods with poison), so that it would be possible to take action against the latter."
    },
    {
      "slug": "participation",
      "title": "Participation",
      "source": "gablog",
      "date": "Mar 2016",
      "text": "Modern consumer society is the reign of Big Corporations that stay big by inciting our consumer resentment against all forms of bigness."
    },
    {
      "slug": "hunters-and-craftsmen",
      "title": "Hunters and Craftsmen",
      "source": "gablog",
      "date": "Sep 2009",
      "text": "The relationship between business norms and the legal system, then, is an index of the moral health of the economy; and the moral health of the economy is itself an economic “factor”: certainly, much wealth is lost to corruption and fraud, and gained by fair dealing."
    }
  ]
},
{
  "id": "rome-and-empire",
  "label": "Empire: Rome and the ancient empires, the imperial order, Judaism and Christianity against empire, the American empire",
  "spellings": [
    "americanempire",
    "ancientempires",
    "empire",
    "empires",
    "imperial",
    "imperialism",
    "imperium",
    "roman",
    "romanempire",
    "romans",
    "rome"
  ],
  "texts": [
    {
      "slug": "the-political-infrastructure-of-judaism-the-inscription-of-the-reality-and-vanit",
      "title": "The Political Infrastructure of Judaism: The Inscription of the Reality and Vanity of Empire",
      "source": "substack",
      "date": "Jul 19, 2024",
      "text": "Nietzsche was right to counterpose Judea to Rome—the creators of Judaism, first of all the rabbis and other “archivists” who composed the Mishnah did precisely that, viewing Rome as model, rival, and unalterable horizon of political thought and activity."
    },
    {
      "slug": "media-as-infrastructural-translation",
      "title": "Media as Infrastructural Translation",
      "source": "substack",
      "date": "May 03, 2022",
      "text": "Rome articulated the three social orders that were bold enough to place the occupant of the center on permanent trial: the Greek city-states, fiercely anti-monarchical in their prime; the Judaic quasi-nation, gaining and losing limited forms of sovereignty that never recognized the imperial order imposing those limitations as fully legitimate; and the Roman Republic itself."
    },
    {
      "slug": "nation-state",
      "title": "Nation/State",
      "source": "gablog",
      "date": "Jun 2016",
      "text": "The victimocracy, ruling in the name of victims, is the most efficient empire-building mechanism yet invented."
    },
    {
      "slug": "nationalism-globalism-empire",
      "title": "Nationalism, Globalism, Empire",
      "source": "gablog",
      "date": "Apr 2016",
      "text": "The crisis of the world today is the crisis of the informal U.S. empire, whose fall would have devastating, if also liberating, but above all incalculable effects throughout the world."
    },
    {
      "slug": "the-big-scene-is-the-anthropological-basis-of-anarchist-ontology-gablog",
      "title": "The Big Scene is the Anthropological Basis of Anarchist Ontology",
      "source": "gablog",
      "date": "Apr 2019",
      "text": "Western “history” is, we could say, the history of the deserved fall of empires until the establishment of the one true empire at the end of days."
    },
    {
      "slug": "jewish-social-theory-and-anti-semitism",
      "title": "(Jewish) Social Theory and Anti-Semitism",
      "source": "gablog",
      "date": "Aug 2012",
      "text": "Indeed, though libertarians will dispute it, I consider it quite likely that commerce could only have expanded under the protection of empire and, even more, that modern science and technology could not have developed outside of the cosmological picture generated by the imperial incorporations of Christianity."
    },
    {
      "slug": "anthropomorphics-metalanguage-and-metapolitics",
      "title": "Metalanguage and Metapolitics",
      "source": "book",
      "date": "2020",
      "text": "Such “scriptural” orders are intrinsically anti-imperial because they posit, precisely in order to oppose and discredit the entire imperial order, an imperial order that includes and transcends all other imperial orders: God’s empire, to which His people can be directly subject."
    },
    {
      "slug": "global-dominion",
      "title": "Global Dominion",
      "source": "substack",
      "date": "Mar 31, 2021",
      "text": "Unless we imagine that all nations remain equally powerful or equally principled in their anti-imperialism forever, and that all nations are certain of this symmetry, nationalism gives way to empire sooner or later."
    },
    {
      "slug": "gae-unironically",
      "title": "GAE, Unironically",
      "source": "substack",
      "date": "Aug 02, 2021",
      "text": "If you want to contest and replace one imperial agenda, necessarily bound up with all domestic arrangements, you need to propose another imperial agenda, which will be bound up differently with all domestic arrangements."
    }
  ]
},
{
  "id": "purity",
  "label": "Purity: defilement and pollution, purification rituals, originary mistakenness",
  "thin": true,
  "spellings": [
    "defilement",
    "impure",
    "impurity",
    "pollution",
    "pure",
    "purification",
    "purify",
    "purity",
    "purityspiral",
    "purityspirals"
  ],
  "texts": [
    {
      "slug": "anthropoetics-originary-mistakenness",
      "title": "Originary Mistakenness, Defilement and Modernity (Adam Katz)",
      "source": "pdf",
      "date": "Sep 2010",
      "text": "It is easy to understand why Judaism, Christianity, and then modernity would want to eliminate all trace of the \"irrationality\" of defilement; but it should also be possible to understand that trying to do so has only reproduced in new forms that same sense of \"pollution,\" and can be implicated in the worst violence of 20th century's crisis of modernity."
    },
    {
      "slug": "the-right-of-the-idiom-yet-again",
      "title": "The Right of the Idiom, Yet Again",
      "source": "gablog",
      "date": "Sep 2010",
      "text": "The violation of the norms of primitive division produces defilement within the community, and the only response is expulsion and/or some form of ritual purgation—the more modern and less destructive form of this is embarrassment, and which I have situated within what I call originary mistakenness."
    },
    {
      "slug": "discipline-and-debt",
      "title": "Discipline and Debt",
      "source": "gablog",
      "date": "Jan 2019",
      "text": "This Gordian knot can only be cut by discrediting scapegoating through the exposure of the bad faith of trying to purify the community by excising some offending member."
    }
  ]
},
{
  "id": "christianity-and-salvation",
  "label": "Christianity: Jesus and the Passion, the Christian revelation against scapegoating, the Church, salvation, post-Christian modernity",
  "spellings": [
    "catholic",
    "catholicism",
    "christ",
    "christendom",
    "christian",
    "christianity",
    "christians",
    "church",
    "crucifixion",
    "gospel",
    "gospels",
    "jesus",
    "jesuschrist",
    "passion",
    "redemption",
    "salvation",
    "thechurch"
  ],
  "texts": [
    {
      "slug": "fraud-and-force",
      "title": "Fraud and Force",
      "source": "gablog",
      "date": "Aug 2018",
      "text": "The Christian revelation confronts each one of us with the bad faith implicit in our impulse to scapegoat, to pile unlimited responsibility on some other placed at the center."
    },
    {
      "slug": "why-the-law-is-enough",
      "title": "Why the Law is Enough",
      "source": "gablog",
      "date": "Aug 2009",
      "text": "Christianity would have us embrace imperatives that we have not the power to obey—our sinfulness interferes with the faith we are commanded to have in God and the love we are commanded to live by."
    },
    {
      "slug": "esthetic-sacred-originary-modernity",
      "title": "The Esthetic, the Sacred, and Originary Modernity (Adam Katz)",
      "source": "pdf",
      "date": "",
      "text": "A Christian society, then, would not be one in which everyone takes up the cross and literally imitates Christ, but one in which the ever-present possibility of doing so is explicitly acknowledged and instances of actually doing so are honored and remembered."
    },
    {
      "slug": "dialectics",
      "title": "Dialectics",
      "source": "gablog",
      "date": "Mar 2019",
      "text": "As Christianity permeates all cultural sites to the extent that it can be detached from its origins and its victimolatry separated from the carefully demarcated exemplary victim defining it, all of culture comes to be obsessed with the search for victims and self-representation as victims."
    },
    {
      "slug": "aspiration",
      "title": "Aspiration",
      "source": "gablog",
      "date": "May 2020",
      "text": "The crucified Jesus has operated so powerfully as a model through these developments as to become invisible—the “atheists,” whose entire cultural position is predicated upon their potential persecution by ignorant believers, are as steeped in Christian culture and morality as anyone else."
    },
    {
      "slug": "victimary-modernity-and-covenantal-modernity",
      "title": "Victimary Modernity and Covenantal Modernity",
      "source": "gablog",
      "date": "Nov 2008",
      "text": "This victimary modernity is caught up in a never-ending double bind of both denouncing the Church for its “hypocrisy” while borrowing, for the purposes of the denunciation, the basic anthropological model preserved by Christianity."
    },
    {
      "slug": "for-a-jew-crusader-alliance",
      "title": "For a Jew-Crusader Alliance",
      "source": "gablog",
      "date": "Dec 2006",
      "text": "A Christian revival would be the antidote to White Guilt, probably the only one available to us; in fact one could trace the emergence of White Guilt to the demise of the post-sacrificial order signified by Jesus on the Cross, which demise allowed the sacrificial function to be “distributed” to the “Other” of the West, with disastrous consequences."
    },
    {
      "slug": "absolutist-morality",
      "title": "Absolutist Morality",
      "source": "gablog",
      "date": "Aug 2017",
      "text": "A modern Catholic with even the slightest devotion to the Church as an institution is reproducing the memory of the Church as a sovereign power at odds with “temporal” ones."
    },
    {
      "slug": "urbanomics",
      "title": "Urbanomics",
      "source": "gablog",
      "date": "May 2020",
      "text": "The exemplary victim is the one whose path we could follow as a means of salvation while always falling infinitely short of the example."
    },
    {
      "slug": "the-pointman",
      "title": "The Pointman",
      "source": "substack",
      "date": "Jul 29, 2025",
      "text": "The Christian revelation already recognizes that, in some sense, Jesus didn’t have to allow himself to be killed—He was God himself, after all."
    }
  ]
},

{
  "id": "law-and-rights",
  "label": "Law and rights: the juridical, rule of law, courts, rights talk, property rights, legislatures, jewish law",
  "spellings": [
    "courts",
    "humanrights",
    "juridical",
    "law",
    "laws",
    "lawsuits",
    "legal",
    "rights",
    "ruleoflaw"
  ],
  "texts": [
    {
      "slug": "the-right-of-the-idiom-continued",
      "title": "The Right of the Idiom, continued",
      "source": "gablog",
      "date": "Apr 2010",
      "text": "Rights, in originary terms, are a modern mode of sacrality: some possible encroachment upon the existence, movement, well-being or freedom of others from which we forbear."
    },
    {
      "slug": "on-the-juridical-disciplinary-line",
      "title": "On the Juridical/Disciplinary Line",
      "source": "substack",
      "date": "Feb 10, 2023",
      "text": "Part of what the juridical does is sacralize the individual in relation to the state: the individual is protected against a rapid and totalizing convergence upon his person which would destroy any attempt to simply provide his own account and have it checked."
    },
    {
      "slug": "sovereignty-heisenbergian-and-godelian",
      "title": "Sovereignty Heisenbergian and Godelian",
      "source": "gablog",
      "date": "Mar 2017",
      "text": "Liberalism is utopian because it wants to transform the law from a means of settling disputes to a means of abolishing them."
    },
    {
      "slug": "war-art-bureaucracy-and-other-miscellanies",
      "title": "War, Art, Bureaucracy and other Miscellanies",
      "source": "substack",
      "date": "Jul 29, 2022",
      "text": "The juridical presupposes an uninfringable distribution of property and responsibilities that requires the protection of arbitration by those who refrain from making any claims on those properties and responsibilities themselves—which already presupposes considerable levels of deferral."
    },
    {
      "slug": "political-syntax-i-mythical-and-legal-declaratives",
      "title": "Political Syntax I: Mythical and Legal Declaratives",
      "source": "gablog",
      "date": "Dec 2007",
      "text": "The law doesn’t create the world of imperatives, even if it adds to it, prodigiously–it takes a prior world of imperative-ostensive articulations as given."
    },
    {
      "slug": "deactivating-the-legislature",
      "title": "Deactivating the Legislature",
      "source": "substack",
      "date": "Feb 18, 2025",
      "text": "All law was originally royal decrees and common law developed through precedent based on judgments made in terms of the founding nomos (whose land is whose?)."
    },
    {
      "slug": "ve-ortexicality-post-axial-age-morality",
      "title": "Ve/ortexicality: Post-Axial Age Morality",
      "source": "substack",
      "date": "Oct 28, 2025",
      "text": "At the heart of the Axial Age are the antinomies of the juridical, which take the form of the possibility of an injustice beyond remedy within the justice system."
    },
    {
      "slug": "distribution-from-the-center",
      "title": "Distribution from the Center",
      "source": "gablog",
      "date": "Dec 2018",
      "text": "If some minority is to have its rights guaranteed, then whoever is deemed a threat to those rights must have their own curtailed."
    },
    {
      "slug": "the-right-of-the-idiom-2",
      "title": "The Right of the Idiom, 2",
      "source": "gablog",
      "date": "Jul 2010",
      "text": "Whatever can be presented as an object within a discipline can be a subject of rights: “nature” (or some portion thereof), things and technologies, the dead and the yet to be born, and more."
    },
    {
      "slug": "why-the-law-is-enough",
      "title": "Why the Law is Enough",
      "source": "gablog",
      "date": "Aug 2009",
      "text": "The Judaic revelation, then, insists that once the law is revealed, no further revelations are necessary—the working out of the law is the realization and further perfection of the revelation."
    },
    {
      "slug": "nomos-class-action",
      "title": "Nomos/Class Action",
      "source": "substack",
      "date": "Sep 12, 2024",
      "text": "Studies in the history of fraud, incitement, slander, negligence and so on, as both legal categories and modes of human interaction, would lead to inquiries into the anthropological roots and implications of these categories—ultimately, these categories are the best evidence we have of the history of resentment."
    }
  ]
},
{
  "id": "democracy-and-elections",
  "label": "Democracy and elections: liberal democracy, voting, legitimacy of elections, legislatures, democratization, transfer of power",
  "spellings": [
    "democracy",
    "democratic",
    "election",
    "elections",
    "liberaldemocracy",
    "suffrage",
    "voters",
    "voting"
  ],
  "texts": [
    {
      "slug": "anthropomorphics-maintaining-the-present-of-the-center",
      "title": "Maintaining the Present of the Center",
      "source": "book",
      "date": "2020",
      "text": "One plausible account of the origins of elections is the concession of one side in an imminent war to another upon seeing the numbers on the other side—eventually, it becomes customary and convenient to count heads without all the trouble of actually preparing for war."
    },
    {
      "slug": "the-mistake-of-liberal-democracy",
      "title": "The Mistake of Liberal Democracy",
      "source": "gablog",
      "date": "Feb 2010",
      "text": "Liberal democracy is constituted by the severing of equality and freedom, which become incommensurable “values” which need to be balanced and one of which must be given priority at any instant."
    },
    {
      "slug": "liberal-democracy-is-the-concealment-of-power",
      "title": "“Liberal Democracy” is the Concealment of Power",
      "source": "gablog",
      "date": "Dec 2016",
      "text": "Hence the title of this post: you can only imagine yourself ensconced within a liberal democratic order to the extent that you don’t think about power."
    },
    {
      "slug": "the-bearer-of-sovereignty",
      "title": "The Bearer of Sovereignty",
      "source": "substack",
      "date": "Nov 29, 2020",
      "text": "The building pressure on liberal democracy will come from both sides increasingly totalizing the struggle and implicating all institutions, including electoral ones, in it."
    },
    {
      "slug": "some-hidden-infrastructures-of-civilization",
      "title": "Some Hidden Infrastructures of Civilization",
      "source": "gablog",
      "date": "Dec 2015",
      "text": "Almost all political discussion today focuses on the official categories of liberal democracy—freedom, equality, consent— and, in particular, violations of these principles, which makes all such discussion all but worthless."
    },
    {
      "slug": "nemesis-jouvenelian-liberal-model",
      "title": "Book Review: Nemesis — The Jouvenelian vs. the Liberal Model of Human Orders (Adam Katz)",
      "source": "pdf",
      "date": "",
      "text": "Needless to say, the “belief” in “consent” is one of many articles of faith of liberal democracy, rather than a hypothetical proposition to be empirically tested."
    },
    {
      "slug": "towards-permanence",
      "title": "Towards Permanence",
      "source": "gablog",
      "date": "Jul 2018",
      "text": "Not only is there no point to worrying about things we have no power over, but we must eliminate our own bad democratic habits, one of which is to imagine that our elected officials are at our beck and call and must take all of our anger and resentment and fantasizing seriously."
    },
    {
      "slug": "after-democracy",
      "title": "After Democracy",
      "source": "gablog",
      "date": "Nov 2012",
      "text": "The problem with democratese is that it cuts off the pathways from desires and resentments, which, cumulatively, are habits and idioms, to the shared public discourse."
    },
    {
      "slug": "crowding-out-the-political-gablog",
      "title": "Crowding Out the Political",
      "source": "gablog",
      "date": "Nov 2018",
      "text": "The point is to determine how the democratic system undermines authority, chains of command, competence, discipline and tradition, and to interfere with that process, to make it a less promising (more compromised) vehicle for those who benefit from, empower themselves through, higher levels of anarchy and chaos."
    },
    {
      "slug": "from-consultative-stand-off-to-slush-funded-grants-of-bureaucratic-authority-mod",
      "title": "From Consultative Stand-Off to Slush Funded Grants of Bureaucratic Authority: Modern Legislatures",
      "source": "substack",
      "date": "May 15, 2023",
      "text": "The need for a justice system and a commander-in-chief are anthropologically intelligible, while it’s very hard to say why, exactly, a “legislature” is necessary, other than for contingent historical reasons."
    },
    {
      "slug": "the-bush-doctrine-r-i-p",
      "title": "The Bush Doctrine, R.I.P.",
      "source": "gablog",
      "date": "Nov 2006",
      "text": "Indeed, could the origins of freedom and democracy lie anywhere else than in some pact made by antagonistic tribes which found themselves unable to conquer but capable of destroying each other; or found themselves facing a more formidable foe who could be defeated only with their combined powers?"
    }
  ]
},
{
  "id": "left-and-right",
  "label": "The Left and the Right: definitions of left and right, progressivism, conservatism, reaction, left-right model",
  "spellings": [
    "conservatism",
    "conservative",
    "leftandright",
    "leftism",
    "leftist",
    "leftwing",
    "progressive",
    "progressivism",
    "reactionary",
    "rightwing"
  ],
  "texts": [
    {
      "slug": "downstream-of-the-imperative",
      "title": "Downstream of the Imperative",
      "source": "substack",
      "date": "Jul 7, 2024",
      "text": "Most minimally, the Right places order and authority first, before (or instead of) such imperatives as equality, justice, rights, and so on."
    },
    {
      "slug": "toward-a-unified-field-theory-of-the-left",
      "title": "Toward a Unified Field Theory of the Left",
      "source": "gablog",
      "date": "Jun 2015",
      "text": "The right exists only because of the left—the left is what set “modernity” in motion; the right has always been reactive."
    },
    {
      "slug": "originary-leftism-revisited",
      "title": "Originary Leftism, revisited",
      "source": "gablog",
      "date": "Jul 2016",
      "text": "A while back, in a post entitled “A Unified Field Theory of the Left” I concluded with the following definition of the Left: The Left is obedience to the imperative to expose the products of discipline as stolen centrality."
    },
    {
      "slug": "some-further-inquiry-into-hlvm-gablog",
      "title": "Some further inquiry into HLvM",
      "source": "gablog",
      "date": "Apr 2019",
      "text": "In formalist terms, the left is the cadres of militants levied by those elites interested in furthering the power directly exercised by the state over the individual, by undermining intermediate power centers."
    },
    {
      "slug": "the-left-classical-and-contemporary-and-sovereignty",
      "title": "The Left, Classical and Contemporary, and Sovereignty",
      "source": "gablog",
      "date": "Jul 2016",
      "text": "Even the 19th century liberals, the original “leftists,” represented disorder politically, and that is where the continuity from the free marketers of the late 18th-early 19th centuries, to the socialists and communists and anarchists, to the SJWs of today lies."
    },
    {
      "slug": "constitutionalism-political-thinking-center",
      "title": "Constitutionalism: A Political Thinking of the Center (Adam Katz)",
      "source": "pdf",
      "date": "Jan 2007",
      "text": "Let's name conservatives those who believe that example provides the only reliable guide for acting in history."
    },
    {
      "slug": "competence",
      "title": "Competence",
      "source": "gablog",
      "date": "May 2009",
      "text": "We could usefully trace at least one central strand of Progressivism to John Dewey’s argument that the scientific method should be applied to public and social life."
    },
    {
      "slug": "on-the-use-of-the-center-margin-model-to-displace-the-left-right-model",
      "title": "On the Use of the Center-Margin Model to Displace the Left-Right Model",
      "source": "gablog",
      "date": "Jun 2018",
      "text": "So, the Left is the major key of the HL v M accelerated turnover of the officer class; the Right is the minor key, trying to decelerate or, in extremely rare cases (I can’t think of one off-hand), reverse the turnover."
    },
    {
      "slug": "threading-through-history",
      "title": "Threading through History",
      "source": "substack",
      "date": "Mar 02, 2023",
      "text": "One is reactionary (that is, outside of liberalism) insofar as one hypothetically narrates the occupation of the center “emically,” that is, sharing the perspective and entering the terms of decision making confronting the successive occupants of the center."
    },
    {
      "slug": "the-originary-hypothesis-and-reactionary-thinking",
      "title": "The Originary Hypothesis and Reactionary Thinking",
      "source": "gablog",
      "date": "Aug 2016",
      "text": "The reactionary thinking I propose involves paring down a model of sovereignty to its most minimal, and fighting against everything that is in the way of seeing and presenting that model."
    },
    {
      "slug": "conservative-rule-as-exceptionally-normal-and-normally-exceptional",
      "title": "Conservative Rule as Exceptionally Normal and Normally Exceptional",
      "source": "gablog",
      "date": "Nov 2008",
      "text": "Conservatives, then, should work to reform the Republican party as the party of deferral, renunciation and normalcy and prepare itself for the exceptional situations in which an argument for these qualities can be heard."
    }
  ]
},
{
  "id": "war",
  "label": "War: conquest, civil war, war of position, fourth and fifth generation warfare, hostages, declarations of war",
  "spellings": [
    "civilwar",
    "conquest",
    "military",
    "war",
    "warfare",
    "wars"
  ],
  "texts": [
    {
      "slug": "war-art-bureaucracy-and-other-miscellanies",
      "title": "War, Art, Bureaucracy and other Miscellanies",
      "source": "substack",
      "date": "Jul 29, 2022",
      "text": "It's obviously critically important to account for war, which it would be easy enough to consider, from certain anthropological standpoints, as the central or defining human institution—and about which, incidentally, GA has so far had very little to say."
    },
    {
      "slug": "global-dominion",
      "title": "Global Dominion",
      "source": "substack",
      "date": "Mar 31, 2021",
      "text": "Every sovereign title can be traced back to a conquest, wherein the leader of the conquerors divided the land amongst his subordinates, in accord with the contribution each made to the conquest and will make in preserving its fruits."
    },
    {
      "slug": "sovereignty-as-conquest",
      "title": "Sovereignty as Conquest",
      "source": "gablog",
      "date": "Nov 2016",
      "text": "Once we jettison the consent of the governed as a means of determining the legitimacy of government it seems to me that we really have no alternative other than the right of conquest as the basis for the legitimacy of rule."
    },
    {
      "slug": "making-a-difference-meta-politics-anti-politics-and-political-ontology",
      "title": "Making a Difference: Meta-politics, Anti-politics and Political Ontology",
      "source": "gablog",
      "date": "Dec 2015",
      "text": "If war is no longer restricted to relations between states, then politics is no longer only, or, eventually, even primarily, a relation between citizens focused on the same state, as the proliferation of NGOs and elite powwows like Davos and other globalist fora makes obvious."
    },
    {
      "slug": "the-global-civil-war-of-position",
      "title": "The Global Civil War of Position",
      "source": "gablog",
      "date": "Dec 2007",
      "text": "Of course, a war of position is simultaneously a deferral of war, but a deferral that creates an interim during which preparations proceed; and, from another angle, war is almost completely preparation–as the saying goes, amateurs talk strategy, professionals talk logistics."
    },
    {
      "slug": "anthropoetics-redemption-of-hostages",
      "title": "The Redemption of Hostages (Adam Katz)",
      "source": "pdf",
      "date": "Sep 2012",
      "text": "We can see how hostage taking might have dramatically humanized war at a particular stage in human history, by creating safe spaces for discussion through the replacement of a part for the whole."
    },
    {
      "slug": "calculus-of-covenants-fifth-generation-warfare",
      "title": "A Calculus of Covenants; or, Fifth Generation Warfare (Adam Katz)",
      "source": "pdf",
      "date": "May 2007",
      "text": "So, our problem is in fighting a global, holy, civil war over the constitution of reality."
    },
    {
      "slug": "the-bush-doctrine-r-i-p",
      "title": "The Bush Doctrine, R.I.P.",
      "source": "gablog",
      "date": "Nov 2006",
      "text": "We are inevitably withholding some of our power: but the problem here is, it is impossible to prevent this restraint from being interpreted as hesitancy and even fear of the consequences, and hence as a victory for whoever simply manages to survive our assaults."
    },
    {
      "slug": "deactivating-the-legislature",
      "title": "Deactivating the Legislature",
      "source": "substack",
      "date": "Feb 18, 2025",
      "text": "War can be waged without declaring it, simply from the president’s power as commander-in-chief, and military action can be approved in verbal forms other than a “declaration of war” (“approval to take necessary actions…”)."
    }
  ]
},
{
  "id": "nationalism-and-the-nation",
  "label": "Nationalism and the nation: nation and state, national rivalry, nationalism and globalism, nations and empire, minorities",
  "spellings": [
    "nation",
    "nationalism",
    "nationalist",
    "nations",
    "nationstate"
  ],
  "texts": [
    {
      "slug": "the-dialectics-of-nationalism",
      "title": "The Dialectics of Nationalism",
      "source": "gablog",
      "date": "Nov 2015",
      "text": "To be a nationalist is to define your nation in comparison to and competition with other nations."
    },
    {
      "slug": "rivalrous-order",
      "title": "Rivalrous Order",
      "source": "gablog",
      "date": "Oct 2015",
      "text": "Nationalism is where rivalries internal to a social order meet rivalries between social orders—where the internal rivalries are converted to and transcended by (originally through some more or less explicit, more or less imposed, pact between tribes or smaller kingdoms) the external rivalries, and the external rivalries shape and limit the internal ones."
    },
    {
      "slug": "a-cybernetics-of-judaism",
      "title": "A Cybernetics of Judaism",
      "source": "substack",
      "date": "Jan 12, 2024",
      "text": "Nations are in the first instance little empires, composed of a centralized government—first of all a monarch—who has suppressed tribes and the honor system governing their relations and replaced them with a system of justice, however rudimentary."
    },
    {
      "slug": "nation-state",
      "title": "Nation/State",
      "source": "gablog",
      "date": "Jun 2016",
      "text": "There is always a tension between nation and state—nations were brought into being through monarchies that transcended all the tribes preceding national formation, but were properly “born” through the “patriation” of or revolt against those monarchies."
    },
    {
      "slug": "nationalist-cybernetics",
      "title": "Nationalist Cybernetics",
      "source": "gablog",
      "date": "Sep 2015",
      "text": "Nationalism cannot be defined other than by othering, which is why it so horrifies the victimocracy; indeed, nationalism is perhaps the original sin against which the victimary defines itself."
    },
    {
      "slug": "nationalism-globalism-empire",
      "title": "Nationalism, Globalism, Empire",
      "source": "gablog",
      "date": "Apr 2016",
      "text": "Just as any nation has a kind of “core,” a particular group or set of groups with which the national impetus originated and which still holds most tightly to strictly national loyalties and values, any nation will have a kind of “epidermis,” an outer layer mediating its relations to the rest of the world."
    },
    {
      "slug": "nationalism-and-biopolitics",
      "title": "Nationalism and Biopolitics",
      "source": "gablog",
      "date": "Feb 2016",
      "text": "At the very least, nationalism entails the free movement of all nationals through the national territory, and the free adoption of any profession by all."
    },
    {
      "slug": "global-dominion",
      "title": "Global Dominion",
      "source": "substack",
      "date": "Mar 31, 2021",
      "text": "Unless we imagine that all nations remain equally powerful or equally principled in their anti-imperialism forever, and that all nations are certain of this symmetry, nationalism gives way to empire sooner or later."
    },
    {
      "slug": "the-alt-right-nationalism-and-absolute-reaction",
      "title": "The Alt-Right, Nationalism and Absolute Reaction",
      "source": "gablog",
      "date": "Aug 2016",
      "text": "There is probably about as much reality in the idea of a nation ruling itself (being sovereign) as there is in the idea of equality."
    },
    {
      "slug": "sovereign-shifts",
      "title": "Sovereign Shifts",
      "source": "gablog",
      "date": "Sep 2016",
      "text": "Contemporary nationalist identity politics is an attempt, as yet groping, to retrench to a more compressed form of sovereignty to replace the one based on “citizenship” and which has been evacuated."
    }
  ]
},
{
  "id": "equality",
  "label": "Equality: equality and inequality, moral equality, equality before a center, equality and liberty, hierarchy, egalitarianism",
  "spellings": [
    "egalitarian",
    "egalitarianism",
    "equality",
    "inequality",
    "unequal"
  ],
  "texts": [
    {
      "slug": "im-morality-and-in-equality-gablog",
      "title": "(Im)morality and (In)equality",
      "source": "gablog",
      "date": "Jun 2017",
      "text": "We should reverse the entire frame here and say there is no equality, except as designated for very specific circumstances using very specific measuring implements."
    },
    {
      "slug": "notes-on-equality",
      "title": "Notes on Equality",
      "source": "gablog",
      "date": "Jan 2013",
      "text": "Anyone can embrace a democratic spirit and seek to expand the circles of equality in which one participates, and the intensity of the equalities one already enjoys, but to pretend to equality beyond those circles, where there is no shared center, is utopian, savage, or both."
    },
    {
      "slug": "primus-and-skunkworker",
      "title": "Primus and Skunkworker",
      "source": "gablog",
      "date": "May 2018",
      "text": "If you see equality as a value in itself, there’s no reason not to make people equal in more and more respects."
    },
    {
      "slug": "ve-ortexicality-post-axial-age-morality",
      "title": "Ve/ortexicality: Post-Axial Age Morality",
      "source": "substack",
      "date": "Oct 28, 2025",
      "text": "I have always seen the “equality” established by Judaism, Christianity and Greek philosophy as the equality created within a discipline, rather than social equality: the early Christian communities organized as disciples of Christ, the peripatetic Socratic dialogue among free questioners, the Rabbinic pedagogical institutions, and so on."
    },
    {
      "slug": "moral-modeling-and-ideology",
      "title": "Moral Modeling and Ideology",
      "source": "gablog",
      "date": "Sep 2018",
      "text": "The concept of “moral equality” is very similar to the concept of “social justice” insofar as both manage to be tautological and oxymoronic at the same time."
    },
    {
      "slug": "dedifferentiation",
      "title": "Dedifferentiation",
      "source": "gablog",
      "date": "Oct 2019",
      "text": "When someone speaks of “equality” it’s always possible to say: any way of filling in the blank in the sentence “equality means_______” is going to be just as meaningless as any other way."
    },
    {
      "slug": "frame-symmetry-equality",
      "title": "Frame, Symmetry, Equality",
      "source": "gablog",
      "date": "Aug 2016",
      "text": "The most productive form the feeling for equality takes is that of play, which is a completely framed event: everyone in the act of playing knows that who they are in the act is completely defined by the act and everyone’s participation in it."
    },
    {
      "slug": "exodus-from-the-dead-end-of-history",
      "title": "Exodus from the Dead End of History",
      "source": "gablog",
      "date": "Sep 2011",
      "text": "For liberty and equality to be sustainable, they must be reciprocally defining and supporting: I can only be free together with my equals; I can only be equal with others within a reciprocal respect for each other’s freedom."
    },
    {
      "slug": "anthropoetics-marginalist-politics",
      "title": "Marginalist Politics, Political Grammar (Adam Katz)",
      "source": "pdf",
      "date": "Jun 2008",
      "text": "No one could be free by themselves, no more than anyone could trade by themselves, and one must at least be equal with those with whom one shares one's freedom."
    },
    {
      "slug": "equality-and-morality-gablog",
      "title": "Equality and Morality",
      "source": "gablog",
      "date": "Jun 2017",
      "text": "Has anyone actually made the argument that increasing wealth, developing technology and improving living conditions requires liberal democracy and ever expanding forms of formal equality?"
    }
  ]
},
{
  "id": "judaism-and-antisemitism",
  "label": "Judaism and antisemitism: covenant and law, empire and governance, the title deed, scribes, Jewish firstness, antisemitism in democratic and victimary discourse",
  "spellings": [
    "antisemite",
    "antisemitic",
    "antisemitism",
    "jew",
    "jewish",
    "jews",
    "judaic",
    "judaism",
    "talmud",
    "torah"
  ],
  "texts": [
    {
      "slug": "a-cybernetics-of-judaism",
      "title": "A Cybernetics of Judaism",
      "source": "substack",
      "date": "Jan 12, 2024",
      "text": "Judaism is intrinsically and ambivalently tied to governance, and since there are already countless books on the Jewish relation to God, to man, to law, to morality, etc., I will offer a rethinking of Judaism along governance and cybernetic lines—which is already implicit in the centrality of law and covenant to Judaism."
    },
    {
      "slug": "jewish-social-theory-and-anti-semitism",
      "title": "(Jewish) Social Theory and Anti-Semitism",
      "source": "gablog",
      "date": "Aug 2012",
      "text": "If someone is telling a story and Israel or the Jews is the only actor, with all other figures represented as passive victims or dupes, then we have an anti-semitic discourse."
    },
    {
      "slug": "the-political-infrastructure-of-judaism-the-inscription-of-the-reality-and-vanit",
      "title": "The Political Infrastructure of Judaism: The Inscription of the Reality and Vanity of Empire",
      "source": "substack",
      "date": "Jul 19, 2024",
      "text": "Judaism is not so much a claim or theory regarding the reality and vanity of empire as it deeply mimics that dynamic."
    },
    {
      "slug": "why-the-law-is-enough",
      "title": "Why the Law is Enough",
      "source": "gablog",
      "date": "Aug 2009",
      "text": "The Judaic revelation, then, insists that once the law is revealed, no further revelations are necessary—the working out of the law is the realization and further perfection of the revelation."
    },
    {
      "slug": "the-longest-most-convoluted-revised-and-thickly-imagined-title-deed-possible-substack",
      "title": "The Longest, Most Convoluted, Revised and Thickly Imagined Title Deed Possible",
      "source": "substack",
      "date": "Jul 13, 2023",
      "text": "Torah study is the ongoing work on the terms of the deed or bailment, conducted through the constant retracing of all the crisscrossing lines of descent and transference and ensuring they are all at least consistent enough with each other."
    },
    {
      "slug": "judaism-as-civilizational-blockchain",
      "title": "Judaism as Civilizational Blockchain",
      "source": "substack",
      "date": "Jan 17, 2025",
      "text": "Jews are better thought of as a nation of scribes than a nation of priests, and a nation of scribes is mostly concerned with keeping the records clear, sorting out the provenance of variants of sacred writings, and there’s no better preparation for being a civilizational blockchain."
    },
    {
      "slug": "anti-semitism",
      "title": "Anti-Semitism",
      "source": "gablog",
      "date": "Aug 2010",
      "text": "What Gans calls Jewish “narrative monotheism” lays the groundwork for the eventual emergence of the modern market not only by de-fetishizing local totems but by separating faith in God and the obligation to follow the law from the national power and success of the Jewish people."
    },
    {
      "slug": "antisemitism-and-power",
      "title": "Antisemitism and Power",
      "source": "substack",
      "date": "Mar 19, 2025",
      "text": "If we wish to reduce and even eventually eliminate antisemitism, it would be better to avoid the temptation of taking the path of the other “social justice” movements, of trying to rouse outrage at ever more finely perceived modes of antisemitism."
    },
    {
      "slug": "anthropoetics-redemption-of-hostages",
      "title": "The Redemption of Hostages (Adam Katz)",
      "source": "pdf",
      "date": "Sep 2012",
      "text": "The Jews, and then Jesus, offered themselves as hostages to God, presenting themselves in his stead for the sake of the good, or at least decent, behavior of humankind."
    },
    {
      "slug": "immigration-and-resentment-of-jewish-firstness",
      "title": "Immigration and Resentment of Jewish Firstness",
      "source": "gablog",
      "date": "Jan 2016",
      "text": "The mimetic structure of this resentment is very obvious—the Jews are both model and rival, admired and hated."
    }
  ]
},
{
  "id": "israel",
  "label": "Israel: Zionism, Gaza wars, hostages, Palestine and international law, the Jewish state in Israeli law, Israel as model",
  "spellings": [
    "gaza",
    "hamas",
    "israel",
    "israeli",
    "israelis",
    "palestine",
    "palestinian",
    "palestinians",
    "zionism",
    "zionist"
  ],
  "texts": [
    {
      "slug": "originary-zionism",
      "title": "Originary Zionism",
      "source": "gablog",
      "date": "Mar 2015",
      "text": "You are a Zionist insofar as you support the efforts of those Jews operating under the assumption that Jews can rely on no safe haven other than what they can create for and defend by themselves."
    },
    {
      "slug": "israel-as-model",
      "title": "Israel as Model",
      "source": "gablog",
      "date": "Apr 2016",
      "text": "What Israel is most fundamentally a model of is the confrontation on the borderline between civilization and its others."
    },
    {
      "slug": "hostage-taking",
      "title": "Hostage Taking",
      "source": "substack",
      "date": "Oct 10, 2023",
      "text": "The greatest, and no doubt most thankless, service the Israelis could provide for humanity in responding to the Hamas massacres would be to set a precedent for abolishing the politics of hostage taking."
    },
    {
      "slug": "the-palestine-war",
      "title": "The Palestine War",
      "source": "substack",
      "date": "Nov 11, 2024",
      "text": "There is not a single thing Israel could do or refrain from doing that would not in some way be covered by some Security Council or General Assembly resolution, some ongoing or threatened international prosecution, and some boycott or sanctions legitimated by one of the above."
    },
    {
      "slug": "distilling-sovereignty-gablog",
      "title": "Distilling Sovereignty",
      "source": "gablog",
      "date": "Oct 2017",
      "text": "Israel is defined as a “Jewish State,” but it’s never been very clear exactly what that means, especially in law, beyond the right granted to all Jews worldwide to immigrate there."
    },
    {
      "slug": "a-bit-more-granularity-for-a-cybernetics-of-judaism-and-thirdness",
      "title": "A Bit More Granularity for a Cybernetics of Judaism and Thirdness",
      "source": "substack",
      "date": "Apr 14, 2024",
      "text": "Israel can present only a very limited victimary narrative, and therefore cannot possibly compete with the absolute victimary narrative produced for the Palestinians."
    },
    {
      "slug": "a-few-thoughts-on-gaza",
      "title": "A Few Thoughts on Gaza",
      "source": "gablog",
      "date": "Jul 2014",
      "text": "Those critical of Israel’s response to Hamas’s rockets and tunnels might be asked what kind of response they would find legitimate."
    },
    {
      "slug": "political-syntax-ii-generative-declaratives",
      "title": "Political Syntax II: Generative Declaratives",
      "source": "gablog",
      "date": "Jan 2008",
      "text": "At the start of the Israeli incursion into Gaza following the kidnapping of Israeli soldier Gilad Shalit I proposed the following: the Israeli government should offer Israeli citizenship to any Palestinian who offers useful intelligence on the location of Shalit or the identity of those holding him."
    },
    {
      "slug": "hostages",
      "title": "Hostages",
      "source": "gablog",
      "date": "Jul 2006",
      "text": "What it looks like to me is that Israel is using its vastly superior military might to intimidate the Hamas government into forcing the kidnappers to return Shalit unconditionally."
    }
  ]
},
{
  "id": "islam",
  "label": "Islam: the Cairo speech, conversion, the war on terror, the Bush Doctrine, Charlie Hebdo, Islam and the market",
  "spellings": [
    "islam",
    "islamic",
    "islamism",
    "islamist",
    "islamophobia",
    "jihad",
    "muslim",
    "muslims",
    "sharia"
  ],
  "texts": [
    {
      "slug": "obama-s-symmetries",
      "title": "Obama’s Symmetries",
      "source": "gablog",
      "date": "Jun 2009",
      "text": "The weakness here may lie in the opposition of “America” to “Islam”–America is a nation and can do good or evil; Islam is a religion which doesn’t “do” anything, so Muslims agreeing to see the US in more complex terms doesn’t really line up with us not saying anything “offensive” about Islam."
    },
    {
      "slug": "on-conversion",
      "title": "On Conversion",
      "source": "gablog",
      "date": "Oct 2006",
      "text": "Islam has been making steady headway in increasing its numbers in the West not only through a higher birthrate but through conversion, which has apparently accelerated since 9/11."
    },
    {
      "slug": "the-bush-doctrine-r-i-p",
      "title": "The Bush Doctrine, R.I.P.",
      "source": "gablog",
      "date": "Nov 2006",
      "text": "The Bush Doctrine would introduce symmetry, accountability, even a structure of causality into our relations with the Arab and Muslim worlds."
    },
    {
      "slug": "anti-semitism",
      "title": "Anti-Semitism",
      "source": "gablog",
      "date": "Aug 2010",
      "text": "With the most politically influential currents of contemporary Islam, meanwhile, we do most emphatically see a rejection of the market."
    },
    {
      "slug": "the-future-must-not-belong-to-those-who-slander-the-prophet-of-islam-president-b",
      "title": "The Future Must Not Belong to Those Who Slander the Prophet of Islam (President Barack Obama)",
      "source": "gablog",
      "date": "Jan 2015",
      "text": "Eric Gans and I engaged in a dialogue a few years ago over the relative weight of physical fear and white guilt in the cringing attitude of Western elites to Islam."
    },
    {
      "slug": "for-a-jew-crusader-alliance",
      "title": "For a Jew-Crusader Alliance",
      "source": "gablog",
      "date": "Dec 2006",
      "text": "Christianity is reviving elsewhere–evangelical forms of Christianity (even Mormonism, I understand) are spreading in Latin America, and a continent-wide struggle between Christianity and Islam is underway in Africa."
    },
    {
      "slug": "calculus-of-covenants-fifth-generation-warfare",
      "title": "A Calculus of Covenants; or, Fifth Generation Warfare (Adam Katz)",
      "source": "pdf",
      "date": "May 2007",
      "text": "We should, for example, be opening cracks in the increasingly monolithic Muslim world, by asserting Christian and liberal interests wherever we find them and introducing them where we don't."
    }
  ],
  "draft": true
},
{
  "id": "god-and-monotheism",
  "label": "God and monotheism: the name of God, the declarative sentence, the Israelite God, sacral kingship, idols, Eden, the voice of God",
  "spellings": [
    "divinity",
    "god",
    "monotheism",
    "monotheist",
    "monotheistic",
    "theology"
  ],
  "texts": [
    {
      "slug": "the-name-of-god-technomedia-and-the-model-of-the-work-of-art",
      "title": "The Name of God, Technomedia, and the Model of the Work of Art",
      "source": "gablog",
      "date": "Dec 2018",
      "text": "A simple way of settling, or at least minimizing, theological disputes, and especially the tiresome atheist vs. theist one, is by replacing the question of whether God exists with the question of whether the word “God” means anything."
    },
    {
      "slug": "the-sovereign-remembering-of-names",
      "title": "The Sovereign Remembering of Names",
      "source": "gablog",
      "date": "Dec 2016",
      "text": "The God whose name is the declarative sentence breaks the imperative exchange and the sacrificial economy not by demanding less of His devotees but by demanding more: by demanding all of you, all the time."
    },
    {
      "slug": "sacral-kingship-and-after-preliminary-reflections",
      "title": "Sacral Kingship and After: Preliminary Reflections",
      "source": "gablog",
      "date": "Jun 2017",
      "text": "On the simplest level, if God is king, then no human can be put in that role; insofar as we are to have a human king, he must be no more than a mere functionary of God’s word (which itself is relayed more reliably by priests, judges and prophets)."
    },
    {
      "slug": "anthropomorphics-and-reaction",
      "title": "Anthropomorphics and Reaction",
      "source": "gablog",
      "date": "Sep 2016",
      "text": "The discovery/invention by the ancient Israelites of the God whose name is the declarative sentence (I Will Be That I Will Be) must have been possible because the emperor-king ceased, shockingly, to give life, at least to some, thereby releasing resentment on an unprecedented scale."
    },
    {
      "slug": "jewish-ga",
      "title": "Jewish GA",
      "source": "gablog",
      "date": "Oct 2012",
      "text": "The Jewish revelation establishes the principle that all humans are created equal because and insofar as they are created in God’s image."
    },
    {
      "slug": "in-the-image-towards-an-emulation-economy",
      "title": "In the Image: Towards an Emulation Economy",
      "source": "substack",
      "date": "Jul 13, 2021",
      "text": "The God of the ancient Israelites prohibited the creation of idols that would “resemble” God because God has already created the being who resembles Him: humans themselves, who would therefore be arrogating God’s creativity for themselves by creating idols."
    },
    {
      "slug": "writing-as-the-programming-of-scenes-the-affordances-of-god",
      "title": "Writing as the Programming of Scenes: The Affordances of God",
      "source": "substack",
      "date": "Jun 16, 2022",
      "text": "The voice of God breaks in on us, interrupting our participation in some scene, claiming our attention; but any voice does that, meaning that any voice might be the voice of God."
    },
    {
      "slug": "the-affordances-of-god-continued",
      "title": "The Affordances of God, Continued",
      "source": "substack",
      "date": "May 02, 2023",
      "text": "The voice of God is, in fact, in every human voice, including our own interior monologues, even if it is far from identical with any human voice."
    },
    {
      "slug": "originary-reflections-on-eden",
      "title": "Originary Reflections on Eden",
      "source": "substack",
      "date": "Feb 22, 2022",
      "text": "I’m also going to keep things resolutely anthropological regarding God, treating Him as an effect of the problem I’m positing as the root of the story: the unacceptable desire for immortality that is constitutive of kingship, at least once it reaches a certain point of continuity, security and grandeur."
    },
    {
      "slug": "questioning-god",
      "title": "Questioning God",
      "source": "substack",
      "date": "Aug 05, 2022",
      "text": "The direct relationship between the individual and God we have inherited through layers of translation and interpretation from the Bible is in this case revealed to be the relationship between a surviving remnant who must stand in for the whole people and the God who is in a sense holding them hostage as a warranty for the future of that people."
    }
  ]
},
{
  "id": "america",
  "label": "America: the informal empire, constitutionalism, the founding, American freedom, nationalism, immigration, America First",
  "spellings": [
    "america",
    "americafirst",
    "american",
    "americans",
    "gae",
    "unitedstates",
    "usa"
  ],
  "texts": [
    {
      "slug": "nationalism-globalism-empire",
      "title": "Nationalism, Globalism, Empire",
      "source": "gablog",
      "date": "Apr 2016",
      "text": "The crisis of the world today is the crisis of the informal U.S. empire, whose fall would have devastating, if also liberating, but above all incalculable effects throughout the world."
    },
    {
      "slug": "successful-succession",
      "title": "Successful Succession",
      "source": "gablog",
      "date": "Aug 2020",
      "text": "I am very favorably and generously inclined toward American freedom because what American freedom really means is a very strong prejudice in favor of an executive culture—freedom means that people in charge of something should be allowed to actually be in charge of it."
    },
    {
      "slug": "constitutionalism-political-thinking-center",
      "title": "Constitutionalism: A Political Thinking of the Center (Adam Katz)",
      "source": "pdf",
      "date": "Jan 2007",
      "text": "In 20th century America, progressivism has displaced constitutionalism and simulated a political center once provided by constitutionalist faith."
    },
    {
      "slug": "immigration-and-then-some-other-things",
      "title": "Immigration (and then some other things)",
      "source": "gablog",
      "date": "Jan 2016",
      "text": "From the standpoint of an American nationalism, it’s remarkable to note that of all the items on the conservative checklist (small government, limited powers, free markets, anti-abortion, traditional morality, even gun rights and hawkish foreign policy), none of them intrinsically, necessarily, make the conservation of the American nation a priority."
    },
    {
      "slug": "the-model-of-data",
      "title": "The Model of Data",
      "source": "gablog",
      "date": "Aug 2020",
      "text": "Washington was elected unanimously in the electoral college; perhaps the framers of the constitution hoped every president would be elected unanimously, through sheer and undisputed recognition of the superior quality of the man."
    },
    {
      "slug": "america-first-but-there-s-no-american-people",
      "title": "America First, but there’s no “American People”",
      "source": "gablog",
      "date": "Jul 2016",
      "text": "Most commentators and, I assume, most citizens, are still in the habit of referring to the “American people” as the protagonist in the election drama: will the American people go along with this, will the American people support that, will this alienate the American people, etc."
    },
    {
      "slug": "gae-unironically",
      "title": "GAE, Unironically",
      "source": "substack",
      "date": "Aug 02, 2021",
      "text": "The righting of imperial power, then, is the most promising approach for America First political action, because it is most likely to leave the levers of American power to Americans."
    },
    {
      "slug": "the-dialectics-of-nationalism",
      "title": "The Dialectics of Nationalism",
      "source": "gablog",
      "date": "Nov 2015",
      "text": "One thing that all the American nationalists I have come across recently have in common is their insistence on non-intervention abroad."
    },
    {
      "slug": "sarah-palin-anyown-and-the-constitutional-reformation",
      "title": "Sarah Palin, Anyown, and the Constitutional Reformation",
      "source": "gablog",
      "date": "Dec 2010",
      "text": "The liberal judiciary, like the Catholic Church, has been, for the past 80 years, interpreting the holy text for the rest of us, and according to arcane and esoteric methods that ordinary citizens can’t penetrate."
    }
  ]
},
{
  "id": "the-presidency",
  "label": "The presidency: Trump, Obama, the 2008 and 2016 elections, sovereignty, the media, the scapegoating of Bush",
  "spellings": [
    "barackobama",
    "donaldtrump",
    "obama",
    "potus",
    "presidency",
    "president",
    "trump",
    "trumpism"
  ],
  "texts": [
    {
      "slug": "towards-permanence",
      "title": "Towards Permanence",
      "source": "gablog",
      "date": "Jul 2018",
      "text": "Trump’s idea seems to be the simple one that governments should govern, i.e., oversee the interactions of a particular people located on a particular territory, which means those with responsibility should issue commands that should in turn be fulfilled; that is, there should be a commensurability between power and responsibility."
    },
    {
      "slug": "assignments-for-president-obama",
      "title": "Assignments for President Obama",
      "source": "gablog",
      "date": "Jan 2009",
      "text": "In my view, Obama is a transcendent figure, a political celebrity/demi-god, whose quasi-divinity, for his believers (right now commanding a sizable majority of American public opinion), consists in his completion of the public ritual of scapegoating George Bush."
    },
    {
      "slug": "trump-s-process-of-inquiry-gablog",
      "title": "Trump’s Process of Inquiry",
      "source": "gablog",
      "date": "Aug 2017",
      "text": "Trump’s form of learning or probing seems to be to make innocuous statements and introduce unexceptional initiatives (generally in favor of law and order, public safety, our unity as Americans, etc.), see who attacks them, and then polarize discourse around that enmity."
    },
    {
      "slug": "obama-and-palin-opposing-anthropologies",
      "title": "Obama and Palin: Opposing Anthropologies",
      "source": "gablog",
      "date": "Jan 2011",
      "text": "Obama wants more speech rules, more guardrails; Palin wants more arguments, more debates, more primaries."
    },
    {
      "slug": "the-prospects-of-sovereignty",
      "title": "The Prospects of Sovereignty",
      "source": "gablog",
      "date": "Oct 2016",
      "text": "All of the issues Trump really cares about—immigration, trade, wars focused on the fortunes of other countries—summed up in his “America First” slogan center on the question, in his words of whether we are going to have a country or not."
    },
    {
      "slug": "one-originary-thinker-s-account-of-the-u-s-election",
      "title": "One Originary Thinker’s Account of the U.S. Election",
      "source": "gablog",
      "date": "Nov 2008",
      "text": "A whole system of taboos have been established protecting Obama from serious questions, and they are all taboos deeply rooted in both victimary politics and Bush hatred (which are really two sides of the same coin)."
    },
    {
      "slug": "liberal-democracy-is-the-concealment-of-power",
      "title": "“Liberal Democracy” is the Concealment of Power",
      "source": "gablog",
      "date": "Dec 2016",
      "text": "The central theme of this election will be the central theme of Trump’s presidency: sovereignty."
    },
    {
      "slug": "trumpism",
      "title": "Trumpism",
      "source": "gablog",
      "date": "Mar 2016",
      "text": "The broader, meta-conservative effect of this honor system is to suggest powerfully to supporters that Trump will defend the interests of those supporters the same way he defends his own interests, and will defend the United States in that way as well—if someone screws us, we screw them right back."
    },
    {
      "slug": "barack-obama-the-greatest-president-ever",
      "title": "Barack Obama, the Greatest President Ever!",
      "source": "gablog",
      "date": "Nov 2008",
      "text": "In a sense, some of the immediate decisions confronting Obama are very favorable towards any attempt to distance himself from the Left, should he wish to do so."
    },
    {
      "slug": "states-temporary-and-permanent-gablog",
      "title": "States Temporary and Permanent",
      "source": "gablog",
      "date": "Feb 2017",
      "text": "Outing the fundamental power relations of the United States is one of the many things we can be grateful to Donald Trump for."
    },
    {
      "slug": "speaking-your-mind-minding-your-speech",
      "title": "Speaking Your Mind, Minding Your Speech",
      "source": "gablog",
      "date": "Dec 2015",
      "text": "If you see the media outlets as the more persistent, systematic and dangerous liars, then Trump’s sin is venial, or even no sin at all, because there would have been no other way to expose the dishonesty of those media outlets other than by baiting them as Trump did."
    },
    {
      "slug": "hypothesizing-the-present",
      "title": "Hypothesizing the Present",
      "source": "gablog",
      "date": "Aug 2020",
      "text": "“Trump is saving the world,” a hypothesis he himself put forth in a recent press conference, is a perfectly viable and even operationalizable hypothesis."
    }
  ]
},
{
  "id": "writing-and-literacy",
  "label": "Writing and literacy: orality, david olson, metalanguage of literacy, classic prose, alphabet, logic, manuscript culture, disciplines",
  "spellings": [
    "alphabet",
    "classicprose",
    "davidolson",
    "literacy",
    "literate",
    "metalanguage",
    "olson",
    "oralculture",
    "orality",
    "writing"
  ],
  "texts": [
    {
      "slug": "the-discourse-of-the-center",
      "title": "The Discourse of the Center",
      "source": "gablog",
      "date": "Apr 2018",
      "text": "I have been focusing on writing as a metalanguage, the first fully explicit metalanguage, as in representing speech writing must inquire into what, exactly, constitutes speech."
    },
    {
      "slug": "the-meaning-of-meaning-and-metalanguage",
      "title": "The Meaning of Meaning, and Metalanguage",
      "source": "gablog",
      "date": "Mar 2018",
      "text": "I have recourse here again to David Olson, who points out that since the invention of the alphabet to record utterances required a study of language in order to determine what, exactly, had to be recorded, writing is essentially an inquiry into language."
    },
    {
      "slug": "prolegomena-to-the-study-of-the-origins-of-the-disciplines-gablog",
      "title": "Prolegomena to the Study of the Origins of the Disciplines",
      "source": "gablog",
      "date": "Jul 2018",
      "text": "The metalanguage of literacy is developed so as to assess writing, distinguishing between correct and incorrect spellings and pronunciations, proper and improper uses of words (as judged by dictionaries), and grammatical and ungrammatical sentences."
    },
    {
      "slug": "declarative-culture-and-imperium-in-imperio-gablog",
      "title": "Declarative Culture and Imperium in Imperio",
      "source": "gablog",
      "date": "Mar 2018",
      "text": "To return to David Olson, the scholar of the history and consequences of literacy I have been referring to in recent posts, writing is itself a metalanguage identifying elements of and relations within (but invisible to) previously existing oral language."
    },
    {
      "slug": "gasc-2019-paper",
      "title": "GASC 2019 Paper",
      "source": "gablog",
      "date": "Jun 2019",
      "text": "Olson points out that the metalanguage of literacy serves the purpose of “supplementing” the presumed scene of recorded speech with verbs referring implicitly to mental acts that would have been performed in a speech situation."
    },
    {
      "slug": "center-and-centrality",
      "title": "Center and Centrality",
      "source": "gablog",
      "date": "May 2018",
      "text": "The metalanguage of literacy installs a new imagined possibility, one which would be inconceivable prior to writing: that everyone could, eventually, be led to agree—potentially, on everything."
    },
    {
      "slug": "anthropomorphics-declarative-order-and-the-center",
      "title": "Declarative Order and the Center",
      "source": "book",
      "date": "2020",
      "text": "Classic prose solves a problem that the invention of writing creates, but which is really just the expansion of a field upon which a problem constitutive of language itself is displayed and played out."
    },
    {
      "slug": "anthropomorphics-metalanguage-and-metapolitics",
      "title": "Metalanguage and Metapolitics",
      "source": "book",
      "date": "2020",
      "text": "In hypostatizing the declarative sentence, metaphysics merely treats the metalanguage of literacy as referring to an actual, if ideal, order."
    },
    {
      "slug": "within-language",
      "title": "Within Language",
      "source": "gablog",
      "date": "Mar 2018",
      "text": "In a more literate society, the distinction between metalanguage and language is constantly shifting, so the institutions housing the accredited metalanguages have to keep finding new ways of fortifying the distinction, often leading to various demonizations and anathematizations that would be completely unintelligible to those not within that particular metalanguage."
    },
    {
      "slug": "toward-a-media-moral-synthesis",
      "title": "Toward a Media-Moral Synthesis",
      "source": "gablog",
      "date": "Jun 2020",
      "text": "The earliest form of literacy is manuscript culture, where a written text serves to aid the memory in oral performances."
    },
    {
      "slug": "the-sentence-as-metric",
      "title": "The Sentence as Metric",
      "source": "substack",
      "date": "Apr 02, 2024",
      "text": "The declarative would become isolatable and analyzable as a speech form in the wake of writing, where an observation and clarification of its syntax become necessary and can be modeled on accounting records."
    },
    {
      "slug": "techno-grammar",
      "title": "Techno-Grammar",
      "source": "substack",
      "date": "Jun 04, 2023",
      "text": "The metalanguage of literacy produces a fabricated present contrived out of various match-ups between categories deposited in the mind and categories deposited in reality—the purpose of originary grammar is to deconstruct such a present into the stacked scenes presented with the problem of succession."
    }
  ]
},
{
  "id": "translation",
  "label": "Translation: transfer translation, marcel jousse, translating infrastructure, source and target, machine translation, idioms, sameness across media",
  "spellings": [
    "jousse",
    "machinetranslation",
    "transfertranslation",
    "translate",
    "translating",
    "translation",
    "translator"
  ],
  "texts": [
    {
      "slug": "translating-infrastructure",
      "title": "Translating Infrastructure",
      "source": "substack",
      "date": "Aug 23, 2021",
      "text": "To translate is to carve out within one body of language an approximation to a selected portion of another body of language."
    },
    {
      "slug": "design-imitation-and-the-transfer-translation",
      "title": "Design, Imitation, and the Transfer Translation",
      "source": "gablog",
      "date": "Jan 2020",
      "text": "A translation produces something in one medium that is the same as some original in another medium."
    },
    {
      "slug": "scenic-design-practices-the-transfer-translation-of-events-into-scenes",
      "title": "Scenic Design Practices: The Transfer Translation of Events into Scenes",
      "source": "substack",
      "date": "Dec 16, 2020",
      "text": "Marcel Jousse’s concept of the “transfer translation” refers to the translation of sacred books into currently used languages, which inevitably led to discrepancies in scripture simply due to differences in idioms across languages."
    },
    {
      "slug": "jousse-review-double-helix",
      "title": "Book Review: Memory, Memorization and Memorizers — Marcel Jousse (Adam Katz)",
      "source": "pdf",
      "date": "Jan 2019",
      "text": "Every text is to be read as a transfer-translation of another text, real or hypothetical, singular or plural."
    },
    {
      "slug": "languaging-practices",
      "title": "Languaging Practices",
      "source": "gablog",
      "date": "Nov 2019",
      "text": "In a development analogous to the supplementation of imperative ritual “failure,” the process of creating and employing transfer translations, for ritual and legal purposes (which covers all of life), generates a declarative culture concerned with demonstrating that the two versions, original and translation, are the same."
    },
    {
      "slug": "toward-a-generative-logic-of-translation",
      "title": "Toward a Generative Logic of Translation",
      "source": "gablog",
      "date": "Mar 2020",
      "text": "Wierzbicka’s purpose in developing the primes is to develop a logic of translation—first, she demonstrates the untranslatability of the “key words” in any language, and then she introduces the primes as a means of translating them."
    },
    {
      "slug": "language-as-model-for-technics-literature-between-translation-and-transposition",
      "title": "Language as Model for Technics: Literature Between Translation and Transposition",
      "source": "substack",
      "date": "May 19, 2021",
      "text": "There are just uses of language, each of which continues and translates an earlier use."
    },
    {
      "slug": "originary-hypothesis-as-shared-source-and-target",
      "title": "Originary Hypothesis as Shared Source and Target",
      "source": "substack",
      "date": "Dec 29, 2021",
      "text": "For infrastructural translation, the source text is any piece of language in the entirety of any context whatsoever—any sample; the target language is the originary hypothesis."
    },
    {
      "slug": "the-transfer-idiom",
      "title": "The Transfer Idiom",
      "source": "substack",
      "date": "Jan 11, 2023",
      "text": "I want to use the term “transfer idiom” because if we extract all the metalanguage from our exchanges, even the minimal metalanguage of the originary hypothesis, all we have are translations across idioms and transpositions across media."
    },
    {
      "slug": "universal-translation-machine",
      "title": "Universal Translation Machine",
      "source": "substack",
      "date": "Nov 24, 2024",
      "text": "The earliest computer translations were comically bad, because they tried to translate texts word by word—at first, it seemed, without any grammar check, but even if they added that in they would be comically bad because languages are idiomatic and as we speak, listen, read and write we don’t check the dictionary definition of every word we use."
    },
    {
      "slug": "nomos-and-transfer-translation",
      "title": "Nomos and Transfer Translation",
      "source": "substack",
      "date": "Jun 17, 2025",
      "text": "One could certainly say that the entire financial, ritual, monarchical, technological and juridical vocabularies I’ve been taking over and remixing (sampling) for years now are just so many transfer translations—more deliberately formed, but never with complete foreknowledge of further permutations and combinations."
    }
  ]
},
{
  "id": "art-and-the-esthetic",
  "label": "Art and the esthetic: esthetic oscillation, art and the sacred, beauty, kitsch, modern and conceptual art, artist and audience",
  "spellings": [
    "aesthetic",
    "aesthetics",
    "art",
    "artist",
    "artwork",
    "beauty",
    "esthetic",
    "esthetics",
    "modernart"
  ],
  "texts": [
    {
      "slug": "as-who-does-one-speak",
      "title": "As Who Does One Speak?",
      "source": "gablog",
      "date": "Dec 2019",
      "text": "The aesthetic takes up space ceded by the sacred, and aesthetic representations are representations of the unsacralizable and of a world needing new powers of deferral."
    },
    {
      "slug": "war-art-bureaucracy-and-other-miscellanies",
      "title": "War, Art, Bureaucracy and other Miscellanies",
      "source": "substack",
      "date": "Jul 29, 2022",
      "text": "Gans places the aesthetic (but not necessarily “art”) on the originary scene itself, in the form of the oscillation of the attention of participants on the scene between the central object and the sign/gesture put forth by other participants."
    },
    {
      "slug": "puppets-and-probes",
      "title": "Puppets and Probes",
      "source": "gablog",
      "date": "Oct 2018",
      "text": "Aesthetic history is determined by the ways in which the scene of aesthetic representation is represented within the art work or event itself; or, we could say, the way the potential or virtual scene within the scene is represented."
    },
    {
      "slug": "esthetic-oscillations",
      "title": "Esthetic Oscillations",
      "source": "gablog",
      "date": "Dec 2018",
      "text": "What is beautiful is seeing warring, i.e., potentially violent, elements, brought together in a whole that eliminates the possibility of violence while allowing for the expression of all of those elements in relation to each other."
    },
    {
      "slug": "the-aesthetic-as-liminally-scenic",
      "title": "The Aesthetic as Liminally Scenic",
      "source": "gablog",
      "date": "Oct 2020",
      "text": "The resistance to figural art and straightforward representations of beauty—the reason such representations get denounced as “kitsch”—is that they are cynical attempts to simulate the sacral scene, which is precisely what art does not and cannot do."
    },
    {
      "slug": "anthropomorphics-the-aesthetics-of-the-center",
      "title": "The Aesthetics of the Center",
      "source": "book",
      "date": "2020",
      "text": "A broader desacralization is necessary before “art” can take on some kind of independence relative to the sacred, but until that point aesthetic considerations would be critical to representations of the sacred."
    },
    {
      "slug": "the-paradoxical-telos-of-the-aesthetic-gablog",
      "title": "The Paradoxical Telos of the Aesthetic",
      "source": "gablog",
      "date": "May 2019",
      "text": "Any scene becomes an artistic scene insofar as it includes another scene as audience and co-creator, and which turns the artist into a sometime spectator as well—in the end, maybe we can’t tell the difference between one and the other, leaving us with pure oscillation."
    },
    {
      "slug": "relevance",
      "title": "Relevance",
      "source": "gablog",
      "date": "Feb 2019",
      "text": "Modern art and its theoretical defenders were right to defend art against its social utility, which in practice means kitsch, but were mistaken in thinking that rigorous artistic practices meant eliciting desires concealed or suppressed by the civilized social order."
    },
    {
      "slug": "on-the-necessity-and-modes-of-desecration",
      "title": "On the Necessity and Modes of Desecration",
      "source": "gablog",
      "date": "Jul 2015",
      "text": "The kind of conceptual art Place and Goldsmith does is very much in the tradition of Duchamp’s “Fountain,” aimed at transgressing and confusing the boundary between what is art and what is not art."
    }
  ]
},
{
  "id": "literature-and-the-novel",
  "label": "Literature and the novel: literature and scripture, poetry, fiction, avant-garde, oulipo and constraint-based writing, keats, modern literature",
  "spellings": [
    "avantgarde",
    "fiction",
    "keats",
    "literary",
    "literature",
    "novel",
    "novels",
    "oulipo",
    "poem",
    "poetry"
  ],
  "texts": [
    {
      "slug": "fict-tech-tion-archae-tecture",
      "title": "Fict-tech-tion;  Archae-tecture",
      "source": "substack",
      "date": "Apr 29, 2021",
      "text": "Poetry is the cry of abandonment and assurance that it will end; fictional narrative is the continual playing and testing out of the sacrificial practices renounced in scripture."
    },
    {
      "slug": "literature-as-para-data-and-intelligence-exchange-with-the-center",
      "title": "Literature as Para-Data and Intelligence Exchange with the Center",
      "source": "substack",
      "date": "Aug 24, 2022",
      "text": "Only through the literary can we sustain the kind of openness that resists the temptation to found scenes on expulsion, and some form of advanced literary training will be required for the new officer class, the programmers of programmers, the ultra-literate scribes."
    },
    {
      "slug": "language-as-model-for-technics-literature-between-translation-and-transposition",
      "title": "Language as Model for Technics: Literature Between Translation and Transposition",
      "source": "substack",
      "date": "May 19, 2021",
      "text": "Let the question be turned into an issue of technics: my bet is that the literary can reveal the props holding up and effaced by sacrificial narratives and program the design of scenes that recode the mythic as the replenishment of the center through singular succession in perpetuity."
    },
    {
      "slug": "signing-up",
      "title": "Signing Up",
      "source": "gablog",
      "date": "Sep 2018",
      "text": "There is a good reason that pretty much all good modern literature is in one way or another a satire of disciplinary or, more broadly, “hyper-declarative,” thinking."
    },
    {
      "slug": "negative-capability",
      "title": "Negative Capability",
      "source": "substack",
      "date": "Feb 13, 2022",
      "text": "Keats’s reading of Shakespeare already put him on the way toward Girard, who also singled out Shakespeare for his remarkable insight into the mimetic nature of the human."
    },
    {
      "slug": "the-rights-of-the-anyown-2-the-idioms-of-the-anyown",
      "title": "The Rights of the Anyown 2: The Idioms of the Anyown",
      "source": "gablog",
      "date": "Nov 2010",
      "text": "In looking at (“reading” might not be the right word) Kostelanetz’s poems one learns to see words within words and sounds and meanings overlapping with each other, and the minimal element of the letter sending possible discourses in one direction or another."
    },
    {
      "slug": "double-helix-v3-bury-review",
      "title": "Book Review: Exercises in Criticism — Louis Bury (Adam Katz)",
      "source": "pdf",
      "date": "Jan 2015",
      "text": "The playful nature of constraint-based writing is evident, and an important point in its favor."
    },
    {
      "slug": "rendering-is-the-stay-of-frenzy-ou-ga-po",
      "title": "Rendering is the Stay of Frenzy: Ou-GA-po",
      "source": "gablog",
      "date": "Jan 2010",
      "text": "I’ve mentioned a couple of times in the past few posts the literary group Oulipo (the Workshop for Potential Literature), which devises rules and procedures for composing literary texts."
    }
  ]
},
{
  "id": "satire-and-comedy",
  "label": "Satire and comedy: originary satire, non-moral satire, parody, repetition, the satirist, laughter, tv comedy, satire of the disciplines",
  "spellings": [
    "comedy",
    "humor",
    "originarysatire",
    "parody",
    "satire",
    "satiric",
    "satirical",
    "satirist"
  ],
  "texts": [
    {
      "slug": "anthropomorphics-the-aesthetics-of-the-center",
      "title": "The Aesthetics of the Center",
      "source": "book",
      "date": "2020",
      "text": "Satire sees everyone as aspirants for some center who fail to see the inessentiality of that aspiration, which is to say, its roots in mimetic desire and resentment."
    },
    {
      "slug": "logocentrism-media-and-originary-satire",
      "title": "Logocentrism, Media, and Originary Satire",
      "source": "gablog",
      "date": "Nov 2018",
      "text": "Satire doesn’t rely on or desire fake experiences of presence, communion, or F2F encounters—it revels in the distances and alienations that make it possible to carve the caricature, defamiliarize the comforting illusion, de-activate the automatized gesture."
    },
    {
      "slug": "signing-up",
      "title": "Signing Up",
      "source": "gablog",
      "date": "Sep 2018",
      "text": "Satire, more than other literary forms, is based on repetition—it purports, unlike “realism,” to represent actual and not merely possible actions (for satire, even when fictionalized, to work we need to have specific targets in mind), and to do so in a way that is “distorted” from the standpoint of the target but truer for the satirist."
    },
    {
      "slug": "esthetic-oscillations",
      "title": "Esthetic Oscillations",
      "source": "gablog",
      "date": "Dec 2018",
      "text": "The idea that there must always be some “standard” that the satirist is holding up in examining “transgressions” from it is dubious, even if satire can be used in such a way."
    },
    {
      "slug": "idiom-and-the-differend",
      "title": "Idiom and the differend",
      "source": "substack",
      "date": "Mar 01, 2026",
      "text": "Originary satire is “over the top”—it’s “too much,” showing everyone in the most exposed, compromised, humiliating posture imaginable but this very “style” leaves the satirist in the same condition."
    },
    {
      "slug": "crowding-out-the-political-gablog",
      "title": "Crowding Out the Political",
      "source": "gablog",
      "date": "Nov 2018",
      "text": "The beautiful and sublime are, of course, immensely valuable human acquisitions, but if we want to see when and where we are at our worst in thinking we’re at our best, or where our desires and resentments are cloaked in the most beautiful and sublime forms, we need originary satire."
    },
    {
      "slug": "the-paradoxical-telos-of-the-aesthetic-gablog",
      "title": "The Paradoxical Telos of the Aesthetic",
      "source": "gablog",
      "date": "May 2019",
      "text": "The practice of non-moral satire, which aims at an elemental humanness, not simply to hurt and ridicule the other (because, if done right, the practitioner doesn’t escape either), but to represent the most basic materials of any moral order, would be an extremely important thing to teach children at an early age."
    },
    {
      "slug": "staged-succession-marginalizing-the-victimary-and-scapegoating-in-a-single-move",
      "title": "Staged Succession: Marginalizing the Victimary and Scapegoating in a Single Move",
      "source": "substack",
      "date": "Apr 20, 2021",
      "text": "Originary satire can only work in a posture of prostration, a disclaiming of all power and responsibility beyond that which has been delegated and disabled, initiating the satiric gesture."
    },
    {
      "slug": "paradoxicality",
      "title": "Paradoxicality",
      "source": "gablog",
      "date": "Jan 2019",
      "text": "I will propose, hypothetically (hypotheticalism being part of the declarative form of paradoxicality), that if paradoxicality is to replace, because it is the real essence of, the transcendent, then the stage set by the ruler will have to be a satirical one."
    },
    {
      "slug": "the-name-of-god-technomedia-and-the-model-of-the-work-of-art",
      "title": "The Name of God, Technomedia, and the Model of the Work of Art",
      "source": "gablog",
      "date": "Dec 2018",
      "text": "We can train ourselves to become absurdist satirists, which is going to be the only way to intellectually penetrate a liberal order that metastasizes as it decomposes."
    },
    {
      "slug": "mimetic-culture-liminal-culture",
      "title": "Mimetic Culture, Liminal Culture",
      "source": "gablog",
      "date": "Apr 2014",
      "text": "The point of a TV comedy is to make you laugh—it should be judged according to some measure of quality laughs per 23 minutes, not the “lessons” it teaches."
    }
  ]
},
{
  "id": "wierzbicka-and-the-primes",
  "label": "Anna Wierzbicka and the primes: natural semantic metalanguage, semantic primes, paraphrase, translation into the primes, prime verbs, tokenizing the primes",
  "spellings": [
    "annawierzbicka",
    "naturalsemanticmetalanguage",
    "nsm",
    "primes",
    "semanticprimes",
    "semanticprimitives",
    "wierzbicka"
  ],
  "texts": [
    {
      "slug": "anthropomorphics-talk-of-the-center",
      "title": "Talk of the Center",
      "source": "book",
      "date": "2020",
      "text": "Wierzbicka has discovered a set of what she calls “Natural Semantic Primes”—that is, words, exact translations of which exist in every language."
    },
    {
      "slug": "power-and-digital-order",
      "title": "Power and Digital Order",
      "source": "gablog",
      "date": "Oct 2017",
      "text": "The linguist Anna Wierzbicka has developed what she calls a “Natural Semantic Metalanguage” comprised of all the words that are common to all the languages in the world."
    },
    {
      "slug": "moral-thresholds",
      "title": "Moral Thresholds",
      "source": "gablog",
      "date": "Dec 2017",
      "text": "Wierzbicka categorizes these words as “primitives” because they cannot be defined in terms of other words that wouldn’t in turn depend upon these words for their definition."
    },
    {
      "slug": "language-the-deepest-and-most-reliable-tradition",
      "title": "Language, the Deepest and Most Reliable Tradition",
      "source": "gablog",
      "date": "Jan 2017",
      "text": "Wierzbicka’s Natural Semantic Metalanguage, which should be seen as genuinely philosophical, provides a means, for the patient, of translating between all languages and identifying where such translations are needed."
    },
    {
      "slug": "stacked-presencing",
      "title": "Stacked Presencing",
      "source": "substack",
      "date": "Sep 24, 2024",
      "text": "Wierzbicka’s NSM primes provide us with elementary building blocks out of which language is composed—any word or statement or discourse or, for that matter, gesture, can be explicated using the primes."
    },
    {
      "slug": "toward-a-generative-logic-of-translation",
      "title": "Toward a Generative Logic of Translation",
      "source": "gablog",
      "date": "Mar 2020",
      "text": "I think that Anna Wierzbicka’s natural semantic metalanguage (her “primes”) can provide us with the basis of a generative, “anthropomorphic” logic."
    },
    {
      "slug": "hunger-artistry-of-the-word",
      "title": "Hunger Artistry of the Word",
      "source": "gablog",
      "date": "Feb 2020",
      "text": "The centrality of Anna Wierzbicka’s work to my thinking also comes into play here—I find her contention that any theory should be articulable in the primes, and therefore universally intelligible, compelling—especially for a mode of thinking with the kind of universalist and “absolutist” pretensions GA claims."
    },
    {
      "slug": "nominalization-imperativity-and-reading-quick-or-patient",
      "title": "Nominalization, Imperativity and Reading, Quick or Patient",
      "source": "gablog",
      "date": "Apr 2020",
      "text": "Wierzbicka’s primes are very verb heavy: we have say, want, do, happen, feel, happen, see, hear, know, and touch."
    },
    {
      "slug": "anthropomorphics-skewing-toward-the-center",
      "title": "Skewing Toward the Center",
      "source": "book",
      "date": "2020",
      "text": "Wierzbicka, at any rate, never claims that the prime words are the earliest words, even if they are all certainly pre-literate."
    },
    {
      "slug": "algorithmizing-sampling-practices",
      "title": "Algorithmizing Sampling Practices",
      "source": "substack",
      "date": "Mar 5, 2021",
      "text": "The core of the project would be turning Wierzbicka’s primes into a kind of elementary moral idiom, with enough sentences of various types (imperatives, interrogatives, and exclamations—which would function as ostensives) so that unlimited recombinations would be possible."
    },
    {
      "slug": "tokenizing-the-primes",
      "title": "Tokenizing the Primes",
      "source": "substack",
      "date": "Sep 2, 2024",
      "text": "We can treat the primes as an idiom of its own in which we can describe the meaning of each word in its relation to other primes—that is, the primes exhaustively cover the possible semantic space and the boundaries on each word are marked by the other, proximate words."
    },
    {
      "slug": "tokenizing-deferrality",
      "title": "Tokenizing Deferrality",
      "source": "substack",
      "date": "May 1, 2025",
      "text": "With the use of AI, we could explicate entire languages and reveal them to be vast articulations of the primes, articulations that can be revised in real time."
    }
  ]
},
{
  "id": "morality-and-ethics",
  "label": "Morality and ethics: moral model, reciprocity, ethics as self-shaping and practice, moral innovation, equality, linguistic presence, joint attention",
  "spellings": [
    "ethic",
    "ethical",
    "ethics",
    "immoral",
    "moral",
    "morality",
    "moralmodel",
    "morals"
  ],
  "texts": [
    {
      "slug": "crowding-out-the-political-gablog",
      "title": "Crowding Out the Political",
      "source": "gablog",
      "date": "Nov 2018",
      "text": "If ethics is centered upon some good to be obtained, morality defers another kind of centering—the violent centering involved in sacrificial practices."
    },
    {
      "slug": "morality-and-reference",
      "title": "Morality and Reference",
      "source": "gablog",
      "date": "Jun 2018",
      "text": "The most fundamentally moral act, I am assuming, is to sustain linguistic presence by keeping that shared center in view."
    },
    {
      "slug": "fraud-and-force",
      "title": "Fraud and Force",
      "source": "gablog",
      "date": "Aug 2018",
      "text": "No sustainable ethics can be immoral, but morality can’t dictate the content of ethics."
    },
    {
      "slug": "mimeticism-and-morality",
      "title": "Mimeticism and Morality",
      "source": "gablog",
      "date": "Oct 2019",
      "text": "With imitation in mind, a moral practice would be one that transforms negative mimesis into positive mimesis."
    },
    {
      "slug": "moral-thresholds",
      "title": "Moral Thresholds",
      "source": "gablog",
      "date": "Dec 2017",
      "text": "All moral questions come down to when we should tell someone to think, to say, to know, to want, to do, to feel, to see, to hear."
    },
    {
      "slug": "im-morality-and-in-equality-gablog",
      "title": "(Im)morality and (In)equality",
      "source": "gablog",
      "date": "Jun 2017",
      "text": "Morality involves reciprocity and reciprocity not only has nothing to do with equality, but is positively undermined by equality."
    },
    {
      "slug": "moral-modeling-and-ideology",
      "title": "Moral Modeling and Ideology",
      "source": "gablog",
      "date": "Sep 2018",
      "text": "Morality doesn’t counter (“check and balance”) the occupant of the center; rather, it refrains from seeking to tear apart that occupant, whether physically or symbolically."
    },
    {
      "slug": "central-power-and-the-originary-configuration",
      "title": "Central Power and the Originary Configuration",
      "source": "gablog",
      "date": "Oct 2016",
      "text": "The moral model, in my view, need mean nothing more than co-presence and reciprocal acknowledgement—we need not and, in my view, had better not, project back to the originary scene any of our own assumptions of “equality.”"
    },
    {
      "slug": "attentionality-originary-ethics",
      "title": "Attentionality and Originary Ethics: Upclining (Adam Katz)",
      "source": "pdf",
      "date": "",
      "text": "All the resources we need for thinking about ethics lie in joint attention, in our ability to point to something, and approaching ethics in this way might enable us to create more minimal, more pared down, ethical vocabularies."
    },
    {
      "slug": "idioms-of-inquiry-katz",
      "title": "Another Version of \"Idioms of Inquiry\" Despite the Changed Title (Adam Katz)",
      "source": "pdf",
      "date": "Aug 2009",
      "text": "The creation of moral maxims entails obedience to the command to map imperatives onto indicatives; the shaping of ethical habits is obedience to the command to suit imperatives to ostensives."
    },
    {
      "slug": "mimetic-culture-liminal-culture",
      "title": "Mimetic Culture, Liminal Culture",
      "source": "gablog",
      "date": "Apr 2014",
      "text": "There are two kinds of moral innovations: one, upward, in which more distance is created between desire and appropriation; and the other, downward, in which that distance is shrunken by the violation of some prohibition with impunity (the innovation lies in the intimation of unlimited possibility, which mimics the generation of human possibility by the originary act of deferral)."
    },
    {
      "slug": "ve-ortexicality-post-axial-age-morality",
      "title": "Ve/ortexicality: Post-Axial Age Morality",
      "source": "substack",
      "date": "Oct 28, 2025",
      "text": "I’m assuming that post-Axial Age morality will be explicitly inegalitarian, starting off by making explicit the tacit inegalitarianism of any post-Big Man order, including, of course, our own “liberal democracy.”"
    }
  ]
},
{
  "id": "violence",
  "label": "Violence: deferral of violence, mimetic violence, violent imaginary, sacrifice and violent centralizing, honor and vendetta, civilization",
  "spellings": [
    "mimeticviolence",
    "nonviolence",
    "violence",
    "violent"
  ],
  "texts": [
    {
      "slug": "civilization-violence-oblivion",
      "title": "Civilization, Violence, Oblivion",
      "source": "gablog",
      "date": "Dec 2014",
      "text": "Humanity presupposes the deferral of violence; society presupposes shared norms enhancing and regularizing the capacity to defer violence; civilization further presupposes entire zones of existence in which the deferral of violence can be taken for granted, which is to say that means of deferral and rules for their deployment, need not be posited, even tacitly."
    },
    {
      "slug": "the-ends-of-man",
      "title": "The Ends of Man",
      "source": "gablog",
      "date": "Jun 2018",
      "text": "We are always and forever mimetic beings, and deferring violence is what we will always be doing."
    },
    {
      "slug": "gasc-2019-paper",
      "title": "GASC 2019 Paper",
      "source": "gablog",
      "date": "Jun 2019",
      "text": "If language is the deferral of violence, the only thing we are ever talking about is how we are going about deferring violence."
    },
    {
      "slug": "language-policy",
      "title": "Language Policy",
      "source": "gablog",
      "date": "Jun 2019",
      "text": "The first sign deferred imminent violence; subsequent signs may also do so, or they may defer intimations of merely possible violence, raising the threshold of what would count as a cause for violence."
    },
    {
      "slug": "violent-imaginaries",
      "title": "Violent Imaginaries",
      "source": "gablog",
      "date": "Aug 2013",
      "text": "All signs, and all of culture, then, would have to be constituted by some violent imaginary, one we could read negatively off of the signs of culture themselves."
    },
    {
      "slug": "psychogeography",
      "title": "Psychogeography",
      "source": "gablog",
      "date": "May 2014",
      "text": "Modern violent imaginaries seem to oscillate back and forth between fear of a monstrous Big Man and fear of a monstrous anonymous mob."
    },
    {
      "slug": "barbarian-within",
      "title": "Barbarian Within",
      "source": "gablog",
      "date": "Jan 2015",
      "text": "We can assume that the most dangerous forms of violence will be those that threaten to activate the forms of violence characteristic of the honor society directly supplanted by civilized order: violence upon a member of one group answered by violence against members of the other group."
    },
    {
      "slug": "originary-grammar-and-post-sacrificial-semiotic-agency",
      "title": "Originary Grammar and Post-Sacrificial Semiotic Agency",
      "source": "gablog",
      "date": "Mar 2009",
      "text": "The Big Man both defers violence by deflecting resentments within the community and becomes a pole of mimetic attraction and hence a more focused violence."
    },
    {
      "slug": "beyond-post-sacrificial",
      "title": "Beyond “Post-Sacrificial”",
      "source": "gablog",
      "date": "May 2019",
      "text": "Sacrifice is “embarrassing” because it has been discredited, and it has been discredited because the violent centralizing involved in sacrifice—we commit violence against this being that we all focus on in exchange for peace and prosperity—has been revealed as fraudulent."
    },
    {
      "slug": "deferral-of-violence",
      "title": "Lecture 3: Deferral of Violence",
      "source": "pdf",
      "date": "",
      "text": "The concept of deferral also means we cannot really say what exactly, is being deferred—no one could know that violence has been deferred, because no one can know what would have happened without the sign of deferral."
    },
    {
      "slug": "dual-use",
      "title": "Dual Use",
      "source": "substack",
      "date": "Jan 20, 2023",
      "text": "If technics, as per my technological hypothesis, is the work of composing the scene for increasingly complex and variegated rituals, then that every scene counterposes in some way the peaceful to the violent use of some “prop” is a plausible architectural principle."
    },
    {
      "slug": "addressing-an-objection-to-the-originary-hypthesis",
      "title": "Addressing an Objection to the Originary Hypthesis",
      "source": "substack",
      "date": "Oct 15, 2025",
      "text": "What I want to suggest is that there simply is no scenario in which it makes sense to think of a hominin population being unable to control its mimetic violence yet needing to control it."
    }
  ]
},
{
  "id": "science",
  "label": "Science: human and social sciences, scientific method and experiment, scientific revolution, science and the state, scientists, science and the juridical",
  "spellings": [
    "humansciences",
    "science",
    "sciences",
    "scientific",
    "scientism",
    "scientist",
    "scientists",
    "socialscience"
  ],
  "texts": [
    {
      "slug": "disciplinarity-and-the-center",
      "title": "Disciplinarity and the Center",
      "source": "substack",
      "date": "May 13, 2022",
      "text": "I think we will be better able to speak of science, or disciplinarity, if we see it as continuous with ritual and juridical deliberation insofar as it is a mode of exchange with the center—in this case, the desacralized center."
    },
    {
      "slug": "recirculating-the-center",
      "title": "Recirculating the Center",
      "source": "gablog",
      "date": "Jun 2020",
      "text": "The structure of a scientific experiment is similar to that of a sacred ritual insofar as in both cases we have a closed space on which external effects are excluded, we have a precisely organized practice aimed at generating an event with a specific range of expected effects, as a result of which something will be revealed."
    },
    {
      "slug": "generative-anthropology-one-big-discipline",
      "title": "Generative Anthropology as the One Big Discipline (Adam Katz)",
      "source": "pdf",
      "date": "",
      "text": "The notion that the human sciences should be modeled on the physical sciences, presupposing an objective, neutral observer, universally transparent categories and even mathematical methods, and the equivalent of the experimental method, has been discredited."
    },
    {
      "slug": "disciplining-disciplines",
      "title": "Disciplining Disciplines",
      "source": "gablog",
      "date": "Jun 2018",
      "text": "Even in the physical sciences, some project set by the center, whether it be creating a new weapons system or curing a disease, is the enabling background of disciplinary work."
    },
    {
      "slug": "order-and-repetition",
      "title": "Order and Repetition",
      "source": "gablog",
      "date": "Jan 2018",
      "text": "All of the words we use scientifically must have had their origins in some non-scientific use, from which they were lifted and transformed."
    },
    {
      "slug": "paradox-discipline-imperative",
      "title": "Paradox, Discipline, Imperative",
      "source": "gablog",
      "date": "Feb 2019",
      "text": "If the signifying paradox is constitutive of the human, then humanistic inquiry, or the human sciences, really involves nothing more than exposing and exemplifying that paradox in forms where it had previously been invisible."
    },
    {
      "slug": "originary-calculus",
      "title": "Originary Calculus",
      "source": "substack",
      "date": "Apr 22, 2022",
      "text": "The juridical is essential for ensuring that those authorized to generate scientific knowledge are handling their data and its ramifications for the public with probity."
    },
    {
      "slug": "a-brief-addendum-to-originally-leftism-revisited",
      "title": "A Brief Addendum to “Originally Leftism, revisited”",
      "source": "gablog",
      "date": "Jul 2016",
      "text": "I don’t think we would be going too far to say that the origin of the social sciences—economics, sociology, political science, anthropology, psychology, etc.—lies in the imperative to sever the link between discipline and benefit (which would mean all the social sciences are constitutively leftist)."
    },
    {
      "slug": "orders-names-sovereignty",
      "title": "Orders, Names, Sovereignty",
      "source": "gablog",
      "date": "Jul 2017",
      "text": "Just as some persistent and distorting elements of the sovereign, like his priestliness, need to be burned off to solve the problem of centrality, the scientist needs to be shorn of some of his priestly aura, warrior combativeness and even pretensions to sovereignty."
    },
    {
      "slug": "anthropomorphics-turnings-to-the-center",
      "title": "Turnings to the Center",
      "source": "book",
      "date": "2020",
      "text": "In the human sciences, it’s the meaning of “key words” within the disciplines that become anomalous, and eventually take on new meanings."
    },
    {
      "slug": "competence",
      "title": "Competence",
      "source": "gablog",
      "date": "May 2009",
      "text": "An astrologer who stumbled upon the theory of relativity in 1895 would still have been “wrong,” or, more precisely, “not even wrong,” because no one in the scientific community could have done anything with that claim–it didn’t emerge out of some problem recognized by the community, some unanswered question or unresolved anomaly."
    },
    {
      "slug": "quantity",
      "title": "Quantity",
      "source": "gablog",
      "date": "Jun 2006",
      "text": "We might, indeed, locate the origins of social science in the sparagmos, the destruction and devouring of the central object once the originary sign has been emitted and acknowledged by the group."
    }
  ]
},
{
  "id": "work-and-labor",
  "label": "Work and labor: wage labor, working class, division of labor, automation, unions, production and consumption, meaningful work",
  "spellings": [
    "automation",
    "divisionoflabor",
    "employment",
    "labor",
    "laborunions",
    "labour",
    "wageearners",
    "wagelabor",
    "workers",
    "workingclass"
  ],
  "texts": [
    {
      "slug": "automated-stratification",
      "title": "Automated Stratification",
      "source": "gablog",
      "date": "Jul 2016",
      "text": "Marx’s main argument for communism was not the injustice of the exploitation of workers, but the projected consequences of the unlimited technological development capitalism makes possible—if all you need to provide everyone with the food, clothing, shelter and entertainment they need is to flip a switch, what would be the logic of paying people to work?"
    },
    {
      "slug": "the-economic-imperative",
      "title": "The Economic Imperative",
      "source": "gablog",
      "date": "Aug 2009",
      "text": "Labor is still problematic, insofar as it is driven, for most people, by overwhelming imperatives with limited opportunities for ostentation."
    },
    {
      "slug": "social-market-gablog",
      "title": "Social Market",
      "source": "gablog",
      "date": "Oct 2018",
      "text": "Hannah Arendt remarked that Marx never seemed to consider the implications of the end of labor in the fully automated society he projected communism to be for his own anthropology, which defined man as homo laborans."
    },
    {
      "slug": "production-and-consumption-or-modernity-as-civilizing-and-de-civilizing",
      "title": "Production and Consumption; or, Modernity as Civilizing and De-Civilizing",
      "source": "gablog",
      "date": "Feb 2016",
      "text": "If we accept a little metaphorical stretching, though, we might be able to say that the salaried classes are comprised of those who differentiate themselves from each other and other classes through their consumption, while the waged classes express class solidarity and resentment towards the higher classes through their consumption."
    },
    {
      "slug": "absolutist-economies-gablog",
      "title": "Absolutist Economies",
      "source": "gablog",
      "date": "Aug 2017",
      "text": "It should be possible to synthesize the production of consumer goods with respected and meaningful work for most of the population."
    },
    {
      "slug": "they-must-be-represented",
      "title": "They Must Be Represented",
      "source": "gablog",
      "date": "Feb 2016",
      "text": "The problem with the white working class is that their resentments have no clear object, there is no clear way to remedy or defer them; and, at the same time, those resentments are not a particular threat to anyone either—no one needs to be afraid of the white working class."
    },
    {
      "slug": "constrained-economies",
      "title": "Constrained Economies",
      "source": "gablog",
      "date": "Sep 2018",
      "text": "If you listen closely, it’s easy to get the sense both parties hate wage workers."
    },
    {
      "slug": "the-event-of-technology-gablog",
      "title": "The Event of Technology",
      "source": "gablog",
      "date": "May 2019",
      "text": "For quite a while, the development of machinery seemed to track pretty closely intensifications in the division of labor, with each laborer being given increasingly simpler tasks within an increasingly complex process."
    },
    {
      "slug": "the-right-of-the-idiom-2",
      "title": "The Right of the Idiom, 2",
      "source": "gablog",
      "date": "Jul 2010",
      "text": "Those who cannot develop their property within the existing division of labor will directly target weak links in that division of labor; those whose profits are tied to that division of labor will try to reinforce it and treat innovations as usurpation."
    },
    {
      "slug": "the-political-economy-of-freedom-and-sovereignty",
      "title": "The Political Economy of Freedom and Sovereignty",
      "source": "gablog",
      "date": "Oct 2009",
      "text": "The tension between the entrepreneur and the “craftsman” so evident in Veblen’s The Theory of the Leisure Class lies, I think, in the way outlays of capital continually upend—indeed, have their very significance in upending—the existing division of labor."
    }
  ],
  "thin": true
},
{
  "id": "race",
  "label": "Race: race as political category, racism as a term, anti-discrimination law, racial politics, group stereotypes and statistics, white nationalism",
  "spellings": [
    "antiracism",
    "race",
    "races",
    "racial",
    "racialpolitics",
    "racism",
    "racist",
    "whitenationalism",
    "whiteness"
  ],
  "texts": [
    {
      "slug": "more-alt-right-programming",
      "title": "More Alt-Right Programming",
      "source": "gablog",
      "date": "Sep 2016",
      "text": "Whatever the biological reality of race, no race has ever acted as a race, with internal hierarchies, authority structures, forms of obligation, legitimation of violence, all understood to rest on racial grounds."
    },
    {
      "slug": "family-resemblances",
      "title": "Family Resemblances",
      "source": "gablog",
      "date": "May 2016",
      "text": "Here’s the starting point for this reflection: explicit racial politics is noxious, but implicit racial politics is just part, if not much, of politics."
    },
    {
      "slug": "search-term",
      "title": "Search Term",
      "source": "gablog",
      "date": "Apr 2016",
      "text": "The real problem with racialized thinking is that it is intrinsically totalitarian—Hannah Arendt was right, in this regard, about the parallel between “race” and “class” as governing concepts of political order."
    },
    {
      "slug": "regime-transplantation",
      "title": "Regime Transplantation",
      "source": "gablog",
      "date": "Feb 2018",
      "text": "Once you have laws forbidding discrimination on the basis of race, you need a concept like “racism” so that you know who to punish for breaking the law."
    },
    {
      "slug": "dismantling-the-victimocracy",
      "title": "Dismantling the Victimocracy",
      "source": "gablog",
      "date": "Sep 2015",
      "text": "Insofar as our common rejection of “racism” has elevated us morally and protected us from some violent cataclysm (like a civil war) we can never raise the threshold for “racism”—we can only lower it, as new antagonisms that are “like” the ones we have transcended will generate the needed analogies."
    },
    {
      "slug": "stacking-against-the-big-scene",
      "title": "Stacking Against the Big Scene",
      "source": "substack",
      "date": "Feb 02, 2021",
      "text": "The most direct way to opt out of such narrative structures (in which whites and blacks fight, do injustices to each other, reconcile, try to work it out, etc.) is to treat only official names as narrativizable agents."
    },
    {
      "slug": "semiotic-engineering-gablog",
      "title": "Semiotic Engineering",
      "source": "gablog",
      "date": "Nov 2017",
      "text": "If America is a racist society, to eliminate racism in America would be to eliminate America itself; but the problem is that “we” (the “we” accepting the embedded imperative) would be doing so in the name of a presumably racist-free America (otherwise, why single out “America” as the realm to be cleansed?)."
    },
    {
      "slug": "laws-of-probability",
      "title": "Laws of Probability",
      "source": "gablog",
      "date": "Oct 2015",
      "text": "Of course, to conform to statistical reality is to entrench and intensify it."
    }
  ],
  "draft": true
},
{
  "id": "kingship-and-monarchy",
  "label": "Kingship and monarchy: sacral kingship, divine kings, big man, king as scapegoat and sacrifice, royal succession, primogeniture, monarchy",
  "spellings": [
    "divineking",
    "king",
    "kings",
    "kingship",
    "monarch",
    "monarchs",
    "monarchy",
    "royalty",
    "sacralkingship",
    "sacredkingship"
  ],
  "texts": [
    {
      "slug": "the-architecture-of-the-center",
      "title": "The Architecture of the Center",
      "source": "gablog",
      "date": "May 2018",
      "text": "In sacred kingship, the king is the mediator between the community and the supernatural world, or the world created at the origin."
    },
    {
      "slug": "sacral-kingship-and-after-preliminary-reflections",
      "title": "Sacral Kingship and After: Preliminary Reflections",
      "source": "gablog",
      "date": "Jun 2017",
      "text": "Sacral kings are liable for the benefits they are supposed to bring, and the ritual slaughter of sacral kings is quite common, in some cases apparently ritually prescribed."
    },
    {
      "slug": "anthropomorphics-the-generativity-of-the-center",
      "title": "The Generativity of the Center",
      "source": "book",
      "date": "2020",
      "text": "The unity of paradoxical, signifying center and the central figure first evident on the originary scene remains intact in sacral kingship, which no doubt accounts for the pervasiveness and longevity of this social form, and even in the extension of its ramifications into modern political leadership."
    },
    {
      "slug": "formalism-all-the-way-down-gablog",
      "title": "Formalism all the way down",
      "source": "gablog",
      "date": "Aug 2017",
      "text": "The final residue of sacral kingship, which still invests our elected heads of government, is simply that someone must be at the center, and actually being at the center is a kind of a priori proof that it is you that should be there."
    },
    {
      "slug": "way-way-after-sacral-kingship-gablog",
      "title": "Way, Way, After Sacral Kingship",
      "source": "gablog",
      "date": "Jul 2018",
      "text": "We can assume that there were kings who preferred to delay their sacrifice, indefinitely, if possible, and found the means to do so, perhaps deferring the sacrificial ritual to their natural death and burial."
    },
    {
      "slug": "beyond-post-sacrificial",
      "title": "Beyond “Post-Sacrificial”",
      "source": "gablog",
      "date": "May 2019",
      "text": "Divine kings introduced layers of bureaucratic mediation between themselves and those they ruled, so they themselves could no longer be sacrificed."
    },
    {
      "slug": "the-left-classical-and-contemporary-and-sovereignty",
      "title": "The Left, Classical and Contemporary, and Sovereignty",
      "source": "gablog",
      "date": "Jul 2016",
      "text": "Monarchy brings power and responsibility to a single center by essentially making the king the owner of the country: kings would vary in the extent to which they carefully tended to this property, but the identity of property and sovereignty in monarchy is not necessarily a concept we have since improved upon."
    },
    {
      "slug": "sovereign-selection",
      "title": "Sovereign Selection",
      "source": "gablog",
      "date": "Aug 2016",
      "text": "The purpose of primogeniture, of course, was to eliminate rivalries between the children of the monarch by creating criteria that placed the decision beyond their control (criteria that prevented there being a decision)."
    },
    {
      "slug": "continuum-of-power",
      "title": "Continuum of Power",
      "source": "substack",
      "date": "Aug 20, 2024",
      "text": "It is true that monarchy is the only real form of governance—everything else is either mimicking monarchy or predicated on the endless struggle to prevent others from installing “their” king (the “tyrant”)."
    },
    {
      "slug": "rotating-dictatorship",
      "title": "Rotating Dictatorship",
      "source": "substack",
      "date": "Dec 17, 2025",
      "text": "The linear history invented by the Hebrew Bible is essentially the fall of one arrogant king after another until we get to the end when we can all acknowledge God as the only real king."
    },
    {
      "slug": "secular-thinking",
      "title": "Secular Thinking",
      "source": "substack",
      "date": "Jun 29, 2025",
      "text": "I think we can more straightforwardly address the reality of the imperial, which is to say the human usurpation of the sacred center, with its line taking us from the Big Man, through the chiefs, the sacred kings (who can be sacrificed by the people) and the divine kings (who can demand sacrifices from the people)."
    },
    {
      "slug": "originary-reflections-on-eden",
      "title": "Originary Reflections on Eden",
      "source": "substack",
      "date": "Feb 22, 2022",
      "text": "I’m also going to keep things resolutely anthropological regarding God, treating Him as an effect of the problem I’m positing as the root of the story: the unacceptable desire for immortality that is constitutive of kingship, at least once it reaches a certain point of continuity, security and grandeur."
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
  if (!q) return [];
  const exact = SEARCH_TOPICS.filter((t) => t.spellings.includes(q));
  if (exact.length || q.length < 7) return exact;
  // A typo ("central intellignce"): one letter off, two on long words.
  const room = q.length >= 12 ? 2 : 1;
  return SEARCH_TOPICS.filter((t) => t.spellings.some((s) => s.length >= 7 && near(q, s, room)));
}

/** Is the edit distance between a and b at most max? */
function near(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < best) best = cur[j];
    }
    if (best > max) return false;
    prev = cur;
  }
  return prev[b.length] <= max;
}

export function findTopic(query: string): SearchTopic | null {
  const q = norm(query);
  if (!q) return null;
  return SEARCH_TOPICS.find((t) => t.spellings.includes(q)) ?? null;
}
