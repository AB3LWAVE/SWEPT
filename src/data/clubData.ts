export const CLUB_LINKS = {
  whatsapp: 'https://chat.whatsapp.com/Ghmc4w2ZOqM6YJ5UFz159q?s=cl&p=a&iam=2',
  telegram: 'https://t.me/+qJGWwBNTxdFhMjE0',
  facebook: 'https://facebook.com/groups/1047688844310543/',
  kshs: 'https://kshs.academy',
  clubEmail: 'swept2026@gmail.com',
  kshsEmail: 'info@kshs.academy',
  googleTerms: 'https://policies.google.com/terms',
  googlePrivacy: 'https://policies.google.com/privacy',
} as const;

export const ASSETS = {
  sweptLogo: '/swept-logo-tight.png',
  kshsLogo: '/kshs-logo.png',
} as const;

export interface FocusArea {
  id: string;
  tabLabel: string;
  tag: string;
  tagVariant?: 'default' | 'ok' | 'warn';
  title: string;
  summary: string;
  highlights: { title: string; description: string }[];
  detailsTitle: string;
  detailsList: string[];
  folderTree?: string;
}

export const FOCUS_AREAS: FocusArea[] = [
  {
    id: 'software',
    tabLabel: 'Software Development',
    tag: 'Focus Area',
    tagVariant: 'ok',
    title: 'Software Development',
    summary:
      'Exploring how modern web, desktop, and mobile applications are designed, written, tested, and maintained through collaborative coding.',
    highlights: [
      {
        title: 'Web Fundamentals',
        description:
          'Learning HTML, CSS, JavaScript, TypeScript, and modern frameworks to build accessible and responsive web experiences.',
      },
      {
        title: 'Programming Practice',
        description:
          'Strengthening problem-solving skills, algorithms, clean code structure, and version control with Git and GitHub.',
      },
      {
        title: 'Collaborative Building',
        description:
          'Working together to document requirements, review code, test features, and share open learning resources.',
      },
    ],
    detailsTitle: 'How We Approach Software',
    detailsList: [
      'Write clear, readable, and maintainable code.',
      'Start with practical fundamentals before adopting complex tooling.',
      'Use shared documentation so every member can learn and contribute.',
      'Respect software licensing, privacy, and open-source best practices.',
    ],
  },
  {
    id: 'cybersecurity',
    tabLabel: 'Cybersecurity',
    tag: 'Focus Area',
    title: 'Cybersecurity & Digital Safety',
    summary:
      'Promoting practical cybersecurity habits, account protection, responsible digital citizenship, and safe collaboration across student devices and shared spaces.',
    highlights: [
      {
        title: 'Digital Identity Hygiene',
        description:
          'Encouraging strong, unique passphrases, authenticator-app two-factor authentication, and careful recovery setup.',
      },
      {
        title: 'Phishing & Scam Awareness',
        description:
          'Helping students recognize lookalike domains, deceptive messages, urgent social engineering traps, and unsafe links.',
      },
      {
        title: 'Safe Club Collaboration',
        description:
          'Applying least-privilege file sharing and logging out cleanly when using shared school computer labs.',
      },
    ],
    detailsTitle: 'Everyday Digital Safety Habits',
    detailsList: [
      'Never share passwords or one-time verification codes with anyone.',
      'Inspect sender addresses and URLs before clicking or signing in.',
      'Review active devices and connected sessions regularly.',
      'Report suspicious accounts or impersonation promptly.',
    ],
  },
  {
    id: 'engineering',
    tabLabel: 'Engineering & Innovation',
    tag: 'Focus Area',
    title: 'Engineering and Innovation',
    summary:
      'Connecting software thinking with physical systems, electronics, mechanics, and creative problem-solving inspired by hands-on STEM learning.',
    highlights: [
      {
        title: 'Systems Thinking',
        description:
          'Breaking real-world challenges into clear components, constraints, prototypes, and testable improvements.',
      },
      {
        title: 'Hardware & Electronics',
        description:
          'Exploring sensors, microcontrollers, circuits, and how software interacts with physical devices.',
      },
      {
        title: 'Practical Innovation',
        description:
          'Designing simple, resourceful solutions suited to school and local community needs.',
      },
    ],
    detailsTitle: 'Aligned with KSHS STEM Culture',
    detailsList: [
      'Builds curiosity alongside KSHS STEM Center fields: Optics, Mechanics, Electronics, and IT.',
      'Encourages experimentation, careful observation, and clear documentation.',
      'Focuses on safe lab practices and responsible use of equipment.',
    ],
  },
  {
    id: 'education',
    tabLabel: 'Technology Education',
    tag: 'Focus Area',
    title: 'Technology Education & Sharing',
    summary:
      'Creating an encouraging peer-learning environment where curious students can explore computer fundamentals and share curated study guides.',
    highlights: [
      {
        title: 'Organized Knowledge Base',
        description:
          'Structuring tutorials, notes, and helpful links inside shared Google Drive folders and Google Docs.',
      },
      {
        title: 'Peer Learning Sessions',
        description:
          'Hosting open discussions and walkthroughs where students explain concepts in plain, accessible language.',
      },
      {
        title: 'Beginner-Friendly Path',
        description:
          'Welcoming students at every experience level—from first-time coders to experienced builders.',
      },
    ],
    detailsTitle: 'Suggested Shared Drive Structure',
    detailsList: [
      'Centralize study materials in read-only Viewer folders so resources stay accurate.',
      'Keep editable collaborative notes in dedicated working Docs.',
      'Organize materials clearly by topic rather than loose chat messages.',
    ],
    folderTree: `SWEPT SHARED DRIVE/
├── 01. Club Information/
│   ├── About & Guidelines
│   └── Announcements
├── 02. Learning Resources/
│   ├── Programming
│   ├── Cybersecurity
│   ├── Engineering
│   └── Artificial Intelligence
├── 03. Projects & Experiments/
│   ├── Active Ideas
│   └── Documentation (Google Docs)
└── 04. Workshops & Notes/
    └── Session Summaries`,
  },
  {
    id: 'ai',
    tabLabel: 'AI & Digital Innovation',
    tag: 'Focus Area',
    title: 'Artificial Intelligence and Digital Innovation',
    summary:
      'Understanding how artificial intelligence, data literacy, and emerging digital tools work—and exploring how to use them thoughtfully and ethically.',
    highlights: [
      {
        title: 'AI Literacy',
        description:
          'Learning core concepts behind machine learning, models, training data, strengths, and real-world limitations.',
      },
      {
        title: 'Ethical & Responsible Use',
        description:
          'Thinking critically about bias, accuracy, verification, privacy, and academic integrity when using modern tools.',
      },
      {
        title: 'Exploring Future Tools',
        description:
          'Staying curious about cloud services, automation, and responsible digital innovation that supports education.',
      },
    ],
    detailsTitle: 'Guiding Principles for AI Exploration',
    detailsList: [
      'Verify outputs carefully rather than trusting generated content blindly.',
      'Protect personal and school privacy—never paste secrets into external tools.',
      'Use technology to deepen understanding and creativity, not replace learning.',
    ],
  },
];

export interface ActivityItem {
  category: string;
  status: 'Planned' | 'Active Resource';
  title: string;
  description: string;
}

export const PROJECTS_AND_ACTIVITIES: ActivityItem[] = [
  {
    category: 'Programming Projects',
    status: 'Planned',
    title: 'Collaborative Student Web & Python Projects',
    description:
      'Small, practical coding projects designed to help members practice version control, clean code structure, and teamwork. No completed project releases are claimed yet.',
  },
  {
    category: 'Cybersecurity Awareness',
    status: 'Active Resource',
    title: 'Interactive Digital Safety Labs',
    description:
      'Live client-side Password & Passphrase Strength Checker and Phishing Spotter Challenge available in the What We Do section for peer demonstrations and self-practice.',
  },
  {
    category: 'Engineering Experiments',
    status: 'Planned',
    title: 'Introductory Electronics & STEM Explorations',
    description:
      'Guided hands-on experiments exploring circuits, microcontrollers, and software-hardware interaction in alignment with school STEM learning.',
  },
  {
    category: 'Workshops',
    status: 'Planned',
    title: 'Beginner-Friendly Tech Workshops',
    description:
      'Student-led workshops introducing programming fundamentals, web building, Git workflows, and everyday cybersecurity habits.',
  },
  {
    category: 'Learning Sessions',
    status: 'Planned',
    title: 'Peer Study Circles & Code Walkthroughs',
    description:
      'Regular informal sessions for sharing tutorials, reviewing programming problems together, and discussing emerging technology topics.',
  },
  {
    category: 'Future Initiatives',
    status: 'Planned',
    title: 'Expanding Open Club Resources & Community Outreach',
    description:
      'Building a curated library of guides on Google Drive and Docs, welcoming new curious students, and organizing community tech awareness initiatives.',
  },
];

export interface HubPlatform {
  badge: string;
  badgeVariant?: 'default' | 'ok' | 'warn';
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
  logo?: string;
}

export const DIGITAL_HUB_PLATFORMS: HubPlatform[] = [
  {
    badge: 'Community Chat',
    badgeVariant: 'ok',
    title: 'WhatsApp',
    description:
      'Everyday club communication, announcements, quick reminders, and peer coordination among SWEPT community members.',
    ctaLabel: 'Join WhatsApp →',
    href: CLUB_LINKS.whatsapp,
  },
  {
    badge: 'Resource Channel',
    badgeVariant: 'ok',
    title: 'Telegram',
    description:
      'Organized sharing for guides, tutorials, study materials, source links, and pinned club updates.',
    ctaLabel: 'Join Telegram →',
    href: CLUB_LINKS.telegram,
  },
  {
    badge: 'Community Updates',
    badgeVariant: 'ok',
    title: 'Facebook',
    description:
      'Public club announcements, community updates, event posters, and engagement with the wider KSHS community.',
    ctaLabel: 'Visit Group →',
    href: CLUB_LINKS.facebook,
  },
  {
    badge: 'Official School',
    title: 'Kallamino Special High School',
    description:
      'Official KSHS portal featuring school history, academics, STEM Center information, and news.',
    ctaLabel: 'kshs.academy →',
    href: CLUB_LINKS.kshs,
    logo: ASSETS.kshsLogo,
  },
];

export interface ResourceCategory {
  title: string;
  summary: string;
  links: { label: string; href: string }[];
}

export const RESOURCE_CATEGORIES: ResourceCategory[] = [
  {
    title: 'Programming',
    summary: 'Core language guides and interactive practice to build strong coding foundations.',
    links: [
      { label: 'Python Official Tutorial', href: 'https://docs.python.org/3/tutorial/' },
      { label: 'freeCodeCamp Curriculum', href: 'https://www.freecodecamp.org/learn/' },
      { label: 'MDN JavaScript Guide', href: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide' },
    ],
  },
  {
    title: 'Software Development',
    summary: 'Practical documentation for web building, version control, and team workflows.',
    links: [
      { label: 'MDN Web Docs', href: 'https://developer.mozilla.org/en-US/docs/Web' },
      { label: 'GitHub Getting Started', href: 'https://docs.github.com/en/get-started' },
      { label: 'The Odin Project', href: 'https://www.theodinproject.com/' },
    ],
  },
  {
    title: 'Cybersecurity',
    summary: 'Official digital safety guidance on strong accounts, phishing defense, and secure habits.',
    links: [
      { label: 'Google 2-Step Verification', href: 'https://support.google.com/accounts/answer/185839' },
      { label: 'CISA Secure Our World', href: 'https://www.cisa.gov/secure-our-world' },
      { label: 'OWASP Cheat Sheets', href: 'https://cheatsheetseries.owasp.org/' },
    ],
  },
  {
    title: 'Computer Fundamentals',
    summary: 'Essential computing concepts, algorithms, and everyday digital skills.',
    links: [
      { label: 'Harvard CS50x', href: 'https://cs50.harvard.edu/x/' },
      { label: 'Khan Academy Computing', href: 'https://www.khanacademy.org/computing' },
      { label: 'Computer Hope Basics', href: 'https://www.computerhope.com/' },
    ],
  },
  {
    title: 'Engineering',
    summary: 'Open engineering coursework, electronics fundamentals, and KSHS STEM context.',
    links: [
      { label: 'Arduino Documentation', href: 'https://docs.arduino.cc/' },
      { label: 'MIT OpenCourseWare', href: 'https://ocw.mit.edu/' },
      { label: 'KSHS Official Website', href: CLUB_LINKS.kshs },
    ],
  },
  {
    title: 'Artificial Intelligence',
    summary: 'Accessible introductions to AI concepts, responsible use, and practical machine learning.',
    links: [
      { label: 'Elements of AI', href: 'https://www.elementsofai.com/' },
      { label: 'Google AI', href: 'https://ai.google/' },
      { label: 'PyTorch Tutorials', href: 'https://pytorch.org/tutorials/' },
    ],
  },
];

export interface PhishingCase {
  from: string;
  subject: string;
  body: string;
  isPhish: boolean;
  explain: string;
}

export const PHISHING_CASES: PhishingCase[] = [
  {
    from: 'security-alert@g00gle-verify-kshs.net',
    subject: 'URGENT: Your SWEPT Google Drive will be deleted in 2 hours!',
    body: 'Click http://kshs-drive-unlock.example/login immediately and enter your Gmail password to keep your club files.',
    isPhish: true,
    explain:
      'Phishing! Notice the lookalike domain (g00gle-verify-kshs.net), urgent threat, unencrypted HTTP link, and direct request for your password.',
  },
  {
    from: 'SWEPT Club Admin (via Google Drive)',
    subject: 'Folder shared with you: "SWEPT SHARED DRIVE"',
    body: 'You were invited to view the folder at https://drive.google.com/. Sign in directly from your own browser if prompted.',
    isPhish: false,
    explain:
      'Legitimate pattern. It points to the real drive.google.com domain and does not ask you to reply with a password.',
  },
  {
    from: 'prize-dept@telegram-bonus-free.xyz',
    subject: 'Congratulations student! Claim a free 10,000 ETB Tech Grant',
    body: 'Forward your 6-digit Telegram/WhatsApp verification code so we can transfer your winning prize today.',
    isPhish: true,
    explain:
      'Phishing / Account Takeover! Never share a 6-digit OTP or verification code with anyone — it hands over control of your account.',
  },
  {
    from: 'SWEPT Community Update (confirmed in group)',
    subject: 'Reminder: Weekend Programming Study Session',
    body: 'Bring your notes and questions if you would like to review Python basics together this weekend. No login link required.',
    isPhish: false,
    explain:
      'Legitimate communication. No suspicious links, no request for credentials, and clear, verified context.',
  },
];
