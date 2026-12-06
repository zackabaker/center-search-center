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
  "id": "men-and-women",
  "label": "Men and women: marriage and monogamy, consent and sexual politics, feminism, patriarchy, and kinship formed through marriage",
  "spellings": [
    "boyfriend",
    "chastity",
    "dating",
    "familyformation",
    "feminism",
    "feminist",
    "feminists",
    "genderroles",
    "girlfriend",
    "husbandandwife",
    "marriage",
    "marriages",
    "menandwomen",
    "monogamy",
    "patriarchy",
    "sexes",
    "sexualrelations",
    "thesexes",
    "virginity",
    "wives",
    "woman",
    "women",
    "womenandmen"
  ],
  "texts": [
    {
      "slug": "the-androsphere-or-the-return-of-the-big-man-who-never-really-left",
      "title": "The Androsphere, or the Return of the Big Man (Who Never Really Left)",
      "source": "gablog",
      "date": "Feb 2016",
      "text": "In monogamy, the male sacrifices his polygamous desires, the woman renounces her hypergamous strivings."
    },
    {
      "slug": "queering-the-normal-norming-the-queer-taking-thought-before-the-lights-go-out",
      "title": "Queering the Normal, Norming the Queer: Taking Thought before the Lights Go Out",
      "source": "gablog",
      "date": "Jun 2015",
      "text": "Marriage used to be union between a man and a woman, implicitly (there wouldn’t have been any need to spell it out) for the purpose of grounding the link between sexuality and procreation in the shared and publicly recognized responsibility of the parties involved."
    },
    {
      "slug": "consent",
      "title": "Consent",
      "source": "gablog",
      "date": "May 2016",
      "text": "At root is what cannot be discussed openly—the complementary relations between men and women and the asymmetry of the sexual relation."
    },
    {
      "slug": "the-counter-inquisition-gablog",
      "title": "The Counter-Inquisition",
      "source": "gablog",
      "date": "Dec 2017",
      "text": "“Consent” can only emerge as a concept once relations between the sexes are abstracted from their embedment within familial, community and state structures."
    },
    {
      "slug": "nationalism-and-biopolitics",
      "title": "Nationalism and Biopolitics",
      "source": "gablog",
      "date": "Feb 2016",
      "text": "Feminist critiques of liberalism (like, e.g., Carole Pateman’s) hit on a crucial point: by pointing out that the presumed or iconic liberal subject was the bourgeois male property owner, with no wife and children or, for that matter, no parents or previous childhood, to shape his entry into the marketplace, such critiques revealed liberalism’s horror of biology."
    },
    {
      "slug": "sovereignty-difference-reciprocity-nature-value",
      "title": "Sovereignty, Difference, Reciprocity, Nature, Value",
      "source": "gablog",
      "date": "Nov 2016",
      "text": "Some kind of patriarchal and monogamous order is implicit in such an arrangement, and so a system of male-female reciprocities must be formalized consistent with it."
    },
    {
      "slug": "originary-reflections-on-eden",
      "title": "Originary Reflections on Eden",
      "source": "substack",
      "date": "Feb 22, 2022",
      "text": "If knowledge of good and evil makes sexual desire, openly displayed at least, shameful, that must be because that knowledge brings us into a civilized state, which has also constrained expressions of sexual desire."
    },
    {
      "slug": "reconstituting-kinship",
      "title": "Reconstituting Kinship",
      "source": "substack",
      "date": "Jul 31, 2024",
      "text": "We will know that kinship has been genuinely restored when we see a return to kin alliances being arranged through marriage—which would also, incidentally, signal the end of the influence of Romanticism in Western culture."
    },
    {
      "slug": "marginalism-as-minimal-secession",
      "title": "Marginalism as Minimal Secession",
      "source": "gablog",
      "date": "Feb 2010",
      "text": "So, the way out: take marriage out of the hands of the state altogether—return it to the religious institutions and private contractual arrangements."
    }
  ]
},
{
  "id": "children-and-family",
  "label": "Children and family: raising children, parents' authority, marriage, kinship, and the state's reach into the home",
  "spellings": [
    "child",
    "childrearing",
    "children",
    "daughter",
    "daughters",
    "families",
    "family",
    "fatherhood",
    "grandchild",
    "grandchildren",
    "kids",
    "kinship",
    "motherhood",
    "parent",
    "parenting",
    "parents",
    "soninlaw"
  ],
  "texts": [
    {
      "slug": "the-right-of-the-idiom-2",
      "title": "The Right of the Idiom, 2",
      "source": "gablog",
      "date": "Jul 2010",
      "text": "But the pleasures of family life seem to me to coincide with its political significance: what the family, or familial love, teaches above all else, is resentment on behalf of the other."
    },
    {
      "slug": "queering-the-normal-norming-the-queer-taking-thought-before-the-lights-go-out",
      "title": "Queering the Normal, Norming the Queer: Taking Thought before the Lights Go Out",
      "source": "gablog",
      "date": "Jun 2015",
      "text": "Since marriage is no longer a natural relationship merely sponsored and regulated by the government but, rather, is a government created relationship, the relationship between parents and children is likewise to be presumed to be legitimate only upon the sufferance of the government."
    },
    {
      "slug": "reconstituting-kinship",
      "title": "Reconstituting Kinship",
      "source": "substack",
      "date": "Jul 31, 2024",
      "text": "You can’t rely upon people unused to exercising a full range of responsibilities; even for the purposes of data gathering formalized sites of judgment below the juridical must be multiplied—the juridical was not designed to settle disputes between parent and child over curfew times, and parents prohibited from making such decisions will ultimately be useless as reliable witnesses and defenders of everyday norms."
    },
    {
      "slug": "barbarian-within",
      "title": "Barbarian Within",
      "source": "gablog",
      "date": "Jan 2015",
      "text": "Moral panics regarding sexual predators have often been the pretext for the tightening of restrictions on children, but I think what lies behind it is a squeamishness regarding the patent barbarism of children left to their own devices."
    },
    {
      "slug": "the-loves-that-will-dare-not-speak-their-names",
      "title": "The Loves that will Dare not Speak Their Names",
      "source": "gablog",
      "date": "Mar 2013",
      "text": "Childbirth and parenthood are now state-sponsored and regulated activities like any other."
    },
    {
      "slug": "sovereign-as-onomastician-in-chief",
      "title": "Sovereign as Onomastician-in-Chief",
      "source": "gablog",
      "date": "Jul 2017",
      "text": "In giving actual names to children, parents select from among all these relations and references, and thereby position the child within the field of the system of names."
    },
    {
      "slug": "fathers-and-sovereigns",
      "title": "Fathers and Sovereigns",
      "source": "gablog",
      "date": "Feb 2017",
      "text": "We all enter the world helpless and dependent, heirs to traditions, members of families and ethnic groups, subjects of states, with a sex, and so on."
    },
    {
      "slug": "identities",
      "title": "Identities",
      "source": "gablog",
      "date": "Mar 2019",
      "text": "Any individual life can be traced from center to center: the parent(s) at the center of the family, the teacher at the center of the classroom, the principal at the center of the school, the cool kid at the center of the peer group, the boss at the center of the workplace, and many more."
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
