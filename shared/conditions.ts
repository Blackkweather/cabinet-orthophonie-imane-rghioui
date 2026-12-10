/**
 * Condition pages. One entry = one indexable page at /troubles/<slug>.
 * Wording is general information, drawn from the services the cabinet lists publicly.
 * It promises no outcome: Imane should review it before launch.
 */
export type Condition = {
  slug: string;
  /** Short name used in nav, cards and breadcrumbs. */
  name: string;
  title: string;
  description: string;
  /** Headline: two lines, the second one is set in italics. */
  h1: [string, string];
  lead: string;
  intro: string[];
  signs: string[];
  signsNote?: string;
  how: string[];
  faq: Array<{ q: string; a: string }>;
  /** Header photo: file name (without extension) in /assets/photo-<name>.webp and its focal point. */
  photo: { name: string; pos: string };
  /** Share-image text and crop (see scripts/make-images.ts). */
  card: { lines: string[]; crop: { left: number; top: number; width: number; height: number }; side: "left" | "right" };
};

export const CONDITIONS: Condition[] = [
  {
    slug: "begaiement",
    photo: { name: "begaiement", pos: "70% 30%" },
    name: "Bégaiement",
    title: "Bégaiement : orthophoniste à Tanger | Imane Rghioui",
    description: "Bégaiement ou bredouillement, de l’enfant à l’adulte : évaluation et rééducation de la fluidité au cabinet d’orthophonie d’Imane Rghioui, à Tanger.",
    h1: ["Parler avec", "plus de confiance."],
    lead: "Répétitions, blocages, prolongations : le bégaiement ne se résume pas à ce que l’on entend.",
    intro: [
      "Le bégaiement est un trouble de la fluidité de la parole. La partie visible, ce sont les répétitions de sons ou de mots, les prolongations et les blocages. Mais il existe aussi une partie moins visible : la gêne, la crainte du regard de l’autre, l’évitement de certaines situations.",
      "C’est pourquoi le suivi tient compte de la personne dans son ensemble, et pas seulement de sa façon de parler. Le bredouillement, une parole trop rapide ou désorganisée, est évalué et accompagné dans le même esprit.",
    ],
    signs: [
      "Répétitions de sons, de syllabes ou de mots",
      "Blocages : le mot ne sort pas, malgré l’effort",
      "Sons ou mots étirés plus que d’habitude",
      "Tension du visage, mouvements associés pendant la parole",
      "Évitement de certains mots, de certaines situations ou de la prise de parole",
    ],
    signsNote: "Chez le jeune enfant, une période d’hésitations est fréquente. Si elle dure, ou si elle inquiète l’enfant ou la famille, un avis permet d’y voir clair.",
    how: [
      "Un bilan pour comprendre la fluidité, mais aussi le vécu : ce que la personne ressent et ce qu’elle évite.",
      "Un suivi adapté à l’âge, avec des outils pour parler plus sereinement et pour gérer les situations difficiles.",
      "Pour l’enfant, un accompagnement des parents : comment réagir, comment échanger à la maison.",
    ],
    faq: [
      { q: "À partir de quand consulter ?", a: "Dès que les hésitations durent, reviennent souvent ou gênent l’enfant. Il vaut mieux demander un avis tôt qu’attendre." },
      { q: "Le bégaiement est-il lié au stress ou à l’éducation ?", a: "Le bégaiement n’est pas causé par les parents. Les émotions peuvent le faire varier, mais ce n’est pas leur faute." },
      { q: "Est-ce que cela concerne aussi les adultes ?", a: "Oui. Le cabinet accompagne des enfants, des adolescents et des adultes." },
    ],
    card: { lines: ["Parler avec", "plus de confiance."], crop: { left: 980, top: 300, width: 1700, height: 893 }, side: "left" },
  },
  {
    slug: "retard-de-langage",
    photo: { name: "retard", pos: "35% 55%" },
    name: "Retard de langage et de parole",
    title: "Retard de langage de l’enfant | Orthophoniste Tanger",
    description: "Votre enfant parle peu ou se fait mal comprendre ? Bilan et suivi du retard de langage et de parole à Tanger, avec guidance des parents.",
    h1: ["Aider l’enfant", "à trouver ses mots."],
    lead: "Chaque enfant avance à son rythme. Parfois, un petit coup de pouce aide le langage à démarrer.",
    intro: [
      "Le retard de langage correspond à un développement du langage plus lent que celui attendu pour l’âge : l’enfant parle peu, construit peu de phrases ou comprend moins bien ce qu’on lui dit. Le retard de parole concerne plutôt la prononciation des sons.",
      "Un bilan orthophonique permet de savoir si l’enfant a simplement besoin de temps ou s’il a besoin d’un accompagnement, et de le mettre en place le plus tôt possible.",
    ],
    signs: [
      "Peu ou pas de mots, ou très peu de nouveaux mots avec le temps",
      "Phrases très courtes pour son âge",
      "Difficulté à comprendre les consignes simples",
      "Parole difficile à comprendre pour l’entourage",
      "Frustration quand il n’arrive pas à se faire comprendre",
    ],
    how: [
      "Un bilan pour situer la compréhension, l’expression et la prononciation.",
      "Des séances fondées sur le jeu, pour donner à l’enfant l’envie de communiquer.",
      "Des conseils concrets aux parents, pour que le travail continue à la maison au quotidien.",
    ],
    faq: [
      { q: "Mon enfant est-il simplement en retard ?", a: "C’est possible, et c’est justement le rôle du bilan : il ne s’agit pas de s’inquiéter à l’avance, mais de vérifier." },
      { q: "Faut-il attendre l’école pour consulter ?", a: "Non. Plus l’accompagnement commence tôt, plus il est simple à mettre en place." },
      { q: "Les parents sont-ils impliqués ?", a: "Oui, c’est une part importante du suivi : vous repartez avec des idées simples à pratiquer à la maison." },
    ],
    card: { lines: ["Aider l’enfant", "à trouver ses mots."], crop: { left: 640, top: 420, width: 1500, height: 788 }, side: "left" },
  },
  {
    slug: "dyslexie",
    photo: { name: "dyslexie", pos: "40% 55%" },
    name: "Dyslexie et troubles des apprentissages",
    title: "Dyslexie et dysorthographie | Orthophoniste Tanger",
    description: "Difficultés de lecture et d’écriture, dyslexie, dysorthographie : bilan et rééducation du langage écrit à Tanger, au cabinet d’orthophonie d’Imane Rghioui.",
    h1: ["Lire et écrire,", "à son rythme."],
    lead: "Quand lire, écrire ou orthographier devient un effort constant malgré les efforts de l’enfant.",
    intro: [
      "La dyslexie est une difficulté durable d’apprentissage de la lecture. Elle s’accompagne souvent de difficultés en orthographe, la dysorthographie. Elles ne sont ni un manque d’intelligence ni un manque de travail.",
      "Le bilan du langage oral et écrit permet de comprendre précisément où se situent les difficultés, puis de construire une rééducation ciblée et d’orienter la famille et l’école vers des aménagements utiles.",
    ],
    signs: [
      "Lecture lente, hésitante, avec beaucoup d’erreurs",
      "Confusion entre des lettres ou des sons proches",
      "Orthographe très instable, même sur des mots connus",
      "Fatigue et découragement devant la lecture et l’écriture",
      "Difficultés à l’école alors que l’enfant comprend bien à l’oral",
    ],
    how: [
      "Un bilan du langage oral et écrit pour repérer les points forts et les points fragiles.",
      "Une rééducation individualisée, avec des exercices courts et motivants.",
      "Un travail pour redonner confiance : l’enfant doit pouvoir voir ses progrès.",
    ],
    faq: [
      { q: "Comment savoir si c’est de la dyslexie ?", a: "Seul un bilan peut le dire. Il distingue un simple retard d’apprentissage d’un trouble durable." },
      { q: "Peut-on rééduquer la dyslexie ?", a: "La rééducation aide l’enfant à progresser et à mieux compenser. Elle s’adapte à chaque profil." },
      { q: "Et les adolescents ?", a: "Le suivi est aussi proposé aux adolescents, avec des stratégies adaptées aux exigences du collège et du lycée." },
    ],
    card: { lines: ["Lire et écrire,", "à son rythme."], crop: { left: 0, top: 180, width: 1700, height: 893 }, side: "right" },
  },
  {
    slug: "aphasie",
    photo: { name: "aphasie", pos: "65% 30%" },
    name: "Aphasie et rééducation neurologique",
    title: "Aphasie et rééducation neurologique | Orthophoniste Tanger",
    description: "Troubles du langage après un AVC ou une lésion cérébrale : évaluation et rééducation de l’aphasie à Tanger, avec soutien de la famille.",
    h1: ["Retrouver", "la communication."],
    lead: "Après une atteinte cérébrale, parler, comprendre, lire ou écrire peut devenir difficile.",
    intro: [
      "L’aphasie est un trouble du langage qui survient après une lésion du cerveau, par exemple un accident vasculaire cérébral. Elle ne se limite pas à une difficulté à articuler : elle peut toucher la compréhension, le choix des mots, la lecture ou l’écriture.",
      "Le langage est lié à la mémoire, à l’attention et à l’organisation. L’évaluation regarde donc la personne dans son ensemble, pas seulement ses erreurs de langage.",
    ],
    signs: [
      "Difficulté à trouver ses mots ou à construire des phrases",
      "Mots remplacés par d’autres, ou déformés",
      "Difficulté à comprendre ce qu’on lui dit",
      "Gêne pour lire ou écrire qui n’existait pas avant",
      "Fatigue, retrait, découragement dans les échanges",
    ],
    how: [
      "Une évaluation fine du profil : ce qui est atteint et ce qui est préservé.",
      "Un programme individualisé, qui s’appuie sur les capacités de réorganisation du cerveau et sur les moyens de compensation.",
      "Un soutien à la famille : comment communiquer au quotidien avec un proche aphasique.",
    ],
    faq: [
      { q: "Quand commencer la rééducation ?", a: "Dès que le médecin le permet. Un avis orthophonique après un AVC est recommandé sans attendre." },
      { q: "Faut-il une ordonnance ?", a: "Elle est souvent demandée pour les démarches médicales. Le mieux est de nous appeler pour en parler." },
      { q: "Les proches peuvent-ils venir aux séances ?", a: "Oui, leur présence est utile : ce sont eux qui communiquent avec la personne tous les jours." },
    ],
    card: { lines: ["Retrouver", "la communication."], crop: { left: 1250, top: 420, width: 1300, height: 683 }, side: "left" },
  },
  {
    slug: "autisme",
    photo: { name: "autisme", pos: "75% 40%" },
    name: "Autisme (TSA) et troubles du développement",
    title: "Autisme (TSA) et Trisomie 21 | Orthophoniste Tanger",
    description: "Accompagnement orthophonique des enfants avec autisme (TSA) ou Trisomie 21 à Tanger : communication, langage et soutien des parents, au cabinet d’Imane Rghioui.",
    h1: ["Communiquer,", "à sa manière."],
    lead: "Pour les enfants avec un trouble du spectre de l’autisme ou une Trisomie 21, communiquer se construit pas à pas.",
    intro: [
      "L’orthophonie aide l’enfant à développer sa communication : se faire comprendre, comprendre les autres, interagir. Cela passe parfois par la parole, parfois par d’autres moyens, selon ce qui convient à l’enfant.",
      "Chaque enfant a son profil. Le suivi part de ses intérêts et de ses capacités, et travaille avec la famille pour que les progrès se retrouvent à la maison.",
    ],
    signs: [
      "Peu ou pas de langage, ou un langage peu utilisé pour communiquer",
      "Peu de regard, de gestes ou d’échanges avec l’entourage",
      "Difficulté à comprendre les consignes ou les situations sociales",
      "Besoin de repères et de routines très marqués",
      "Un langage qui se développe lentement, par exemple dans la Trisomie 21",
    ],
    how: [
      "Un bilan de la communication, du langage et de la compréhension.",
      "Des séances qui s’appuient sur le jeu et les centres d’intérêt de l’enfant.",
      "Un travail avec les parents et, si besoin, avec les autres intervenants et l’école.",
    ],
    faq: [
      { q: "Mon enfant ne parle pas encore : est-ce trop tard ?", a: "Non. On peut travailler la communication à tout âge, et pas seulement la parole." },
      { q: "Faut-il un diagnostic pour consulter ?", a: "Non, un bilan peut être demandé dès que vous avez des inquiétudes sur la communication de votre enfant." },
      { q: "Comment les parents participent-ils ?", a: "Vous êtes guidés pour reprendre à la maison les outils vus en séance : c’est ce qui rend le suivi efficace." },
    ],
    card: { lines: ["Communiquer,", "à sa manière."], crop: { left: 920, top: 470, width: 1800, height: 800 }, side: "left" },
  },
];

export const findCondition = (slug: string) => CONDITIONS.find(c => c.slug === slug);
