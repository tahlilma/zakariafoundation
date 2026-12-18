// Every editable text and image on the public site.
// The admin "Site content" and "Programs" screens are generated from this file.
// Defaults are the wording and pictures from the previous zakariafoundationusa.com.
// Page structure is fixed here; only values change from the admin panel.

const T = (key, label, def, extra = {}) => ({ key, label, type: 'text', default: def, ...extra });
const A = (key, label, def, extra = {}) => ({ key, label, type: 'textarea', default: def, ...extra });
const I = (key, label, def, extra = {}) => ({ key, label, type: 'image', default: def, ...extra });
const L = (key, label, item, def, extra = {}) => ({ key, label, type: 'list', item, default: def, ...extra });

export const PROGRAM_IDS = [
  'education',
  'medical-assistance',
  'self-reliance',
  'zakat',
  'water-for-life',
  'housing-assistance',
  'winter-relief',
];

const PROGRAM_DEFAULTS = {
  education: {
    title: 'Education',
    description: 'Providing scholarships and educational support to underprivileged students.',
    details: 'Your donations help provide school supplies, tuition assistance, and educational resources to deserving students.',
    image: '/img/programs/education.webp',
    heroImage: '/img/hero/education.webp',
    heroText: 'Empowering the next generation through quality education and scholarships.',
    impact: [
      { value: '200+ Students', label: 'Supported' },
      { value: '150+', label: 'Scholarships' },
      { value: '95%', label: 'Success Rate' },
    ],
    features: ['Full tuition scholarships', 'School supplies and books', 'Tutorial support programs', 'Computer literacy training', 'Career counseling services', 'Merit-based awards'],
    quote: 'Read! In the name of your Lord who created.',
    quoteSource: 'Surah Al-Alaq 96:1',
  },
  'medical-assistance': {
    title: 'Medical Assistance',
    description: 'Offering medical aid and healthcare support to those in need.',
    details: 'Support medical treatments, medicine costs, and healthcare facilities for low-income families.',
    image: '/img/programs/medical-assistance.webp',
    heroImage: '/img/hero/medical-assistance.webp',
    heroText: 'Providing essential healthcare and medical aid to vulnerable families.',
    impact: [
      { value: '500+ Patients', label: 'Treated' },
      { value: '200+', label: 'Free Medicines' },
      { value: '50+', label: 'Surgeries Funded' },
    ],
    features: ['Emergency medical assistance', 'Free medicine distribution', 'Surgery cost support', 'Health check-up camps', 'Chronic disease management', 'Medical equipment provision'],
    quote: 'And whoever saves one life - it is as if he had saved mankind entirely.',
    quoteSource: "Surah Al-Ma'idah 5:32",
  },
  'self-reliance': {
    title: 'Self-Reliance',
    description: 'Empowering individuals through skill development and livelihood programs.',
    details: 'Help people become self-sufficient through vocational training, microfinance, and business development support.',
    image: '/img/programs/self-reliance.webp',
    heroImage: '/img/hero/self-reliance.webp',
    heroText: 'Empowering individuals with skills and tools for long-term independence.',
    impact: [
      { value: '100+ People', label: 'Trained' },
      { value: '75+', label: 'Businesses Started' },
      { value: '50+', label: 'Microloans Given' },
    ],
    features: ['Vocational skills training', 'Microfinance programs', 'Business development support', 'Entrepreneurship workshops', 'Market linkage assistance', 'Follow-up mentoring'],
    quote: 'Indeed, Allah will not change the condition of a people until they change what is in themselves.',
    quoteSource: "Surah Ar-Ra'd 13:11",
  },
  zakat: {
    title: 'Zakat',
    description: 'Collecting and distributing Zakat to eligible recipients.',
    details: 'Ensure your Zakat reaches those who need it most through our transparent distribution system.',
    image: '/img/programs/zakat.webp',
    heroImage: '/img/hero/zakat.webp',
    heroText: 'Distributing Zakat transparently to those eligible and in need.',
    impact: [
      { value: '300+ Families', label: 'Benefited' },
      { value: '100%', label: 'Transparency' },
      { value: '৳5L+', label: 'Distributed' },
    ],
    features: ['Proper zakat calculation', 'Eligible recipient verification', 'Transparent distribution', 'Year-round collection', 'Emergency zakat fund', 'Detailed reporting'],
    quote: 'The example of those who spend their wealth in the way of Allah is like a seed which grows seven spikes; in each spike is a hundred grains.',
    quoteSource: 'Surah Al-Baqarah 2:261',
  },
  'water-for-life': {
    title: 'Water for Life',
    description: 'Providing clean water access and sanitation facilities.',
    details: 'Help us install tube wells, water purification systems, and ensure clean drinking water for communities in need.',
    image: '/img/programs/water-for-life.webp',
    heroImage: '/img/hero/water-for-life.webp',
    heroText: 'Providing clean drinking water through tube wells and purification.',
    impact: [
      { value: '500+ People', label: 'Served' },
      { value: '100%', label: 'Clean Water' },
      { value: '20+', label: 'Wells Drilled' },
    ],
    features: ['Water well drilling', 'Water purification systems', 'Community water tanks', 'Water distribution networks', 'Hygiene education programs', 'Sustainable water management'],
    quote: "The Prophet (SM) was asked, 'Which charity is best?' He replied, 'Providing water.'",
    quoteSource: 'Sunan Abu Dawood 1679',
  },
  'housing-assistance': {
    title: 'Housing Assistance',
    description: 'Helping families secure safe and affordable housing.',
    details: 'Support housing repairs, rent assistance, and shelter programs for homeless and low-income families.',
    image: '/img/programs/housing-assistance.webp',
    heroImage: '/img/hero/housing-assistance.webp',
    heroText: 'Building and repairing homes for families in need of safe shelter.',
    impact: [
      { value: '30+ Homes', label: 'Built/Repaired' },
      { value: '15 Families', label: 'Rehoused' },
      { value: '100%', label: 'Safe Shelter' },
    ],
    features: ['New home construction', 'House repair and renovation', 'Rent assistance programs', 'Emergency shelter provision', 'Building materials support', 'Safe housing verification'],
    quote: 'And Allah has made for you from your homes a place of rest.',
    quoteSource: 'Surah An-Nahl 16:80',
  },
  'winter-relief': {
    title: 'Winter Relief',
    description: 'Distributing warm clothes and blankets during cold months.',
    details: 'Provide winter clothing, blankets, and heating support to keep vulnerable families warm during harsh winters.',
    image: '/img/programs/winter-relief.webp',
    heroImage: '/img/hero/winter-relief.webp',
    heroText: 'Protecting the vulnerable from the harsh cold with blankets and clothing.',
    impact: [
      { value: '500+ People', label: 'Rescued' },
      { value: '200+', label: 'Relief Packages' },
      { value: '24/7', label: 'Response Ready' },
    ],
    features: ['Rapid emergency response', 'Relief material distribution', 'Temporary shelter setup', 'Medical emergency care', 'Rehabilitation support', 'Long-term recovery aid'],
    quote: 'They give food in spite of love for it to the needy, the orphan, and the captive.',
    quoteSource: 'Surah Al-Insan 76:8',
  },
};

const STAT = [{ name: 'value', label: 'Number' }, { name: 'label', label: 'Label' }];
const ONE = (label = 'Text') => [{ name: 'text', label }];
const STEPS = [{ name: 'text', label: 'Step' }];

function programGroup(id) {
  const d = PROGRAM_DEFAULTS[id];
  const k = (s) => `program.${id}.${s}`;
  return {
    id: `program-${id}`,
    label: d.title,
    kind: 'program',
    programId: id,
    sections: [
      {
        label: 'Card and heading',
        fields: [
          T(k('title'), 'Program name', d.title),
          A(k('description'), 'Short description (cards and page heading)', d.description),
          A(k('details'), 'Longer description (Our Programs page and "About this program")', d.details),
          I(k('image'), 'Card and page photo', d.image),
        ],
      },
      {
        label: 'Home page slide',
        fields: [
          I(k('heroImage'), 'Slide photo', d.heroImage),
          A(k('heroText'), 'Slide sentence', d.heroText),
          T(k('heroButton'), 'Slide button', `Donate to ${d.title}`),
        ],
      },
      {
        label: 'Program page',
        fields: [
          L(k('impact'), 'Impact numbers', STAT, d.impact),
          A(k('about'), 'About this program, second paragraph', 'Through this program, we work directly with community members to identify needs and provide targeted support. Every donation goes directly to those who need it most, with full transparency and accountability.'),
          L(k('features'), 'What we provide', ONE('Item'), d.features.map((text) => ({ text }))),
          A(k('quote'), 'Quote', d.quote),
          T(k('quoteSource'), 'Quote source', d.quoteSource),
        ],
      },
    ],
  };
}

export const CONTENT_GROUPS = [
  {
    id: 'site',
    label: 'Whole site',
    sections: [
      {
        label: 'Name and logo',
        fields: [
          T('site.name', 'Organization name', 'Zakaria Foundation, USA'),
          T('site.tagline', 'Tagline', 'Serving Humanity'),
          I('site.logo', 'Logo', '/img/logo.png', { help: 'A square image. It is shown in a circle.' }),
          A('site.metaDescription', 'Search engine description', 'Zakaria Foundation, USA is a non-profit organization dedicated to empowering communities through education, medical assistance, self-reliance, and emergency relief.'),
          I('site.shareImage', 'Image shown when the site is shared', '/img/meta.png'),
          T('site.taxId', 'Tax ID', '39-4549730'),
        ],
      },
      {
        label: 'Header and menu',
        fields: [
          T('nav.home', 'Menu: Home', 'Home'),
          T('nav.about', 'Menu: About', 'About Us'),
          T('nav.programs', 'Menu: Programs', 'Our Programs'),
          T('nav.active', 'Menu: Active events', 'Active Events'),
          T('nav.past', 'Menu: Past events', 'Past Events'),
          T('nav.contact', 'Menu: Contact', 'Contact'),
          T('nav.donate', 'Donate button', 'Donate Now'),
        ],
      },
      {
        label: 'Contact details',
        fields: [
          A('contact.bdAddress', 'Bangladesh office address', 'Village: Joynagar, Union: Salimpur,\nPost Office: Joynagar, Post Code: 6620,\nThana: Ishwardi, District: Pabna, Bangladesh'),
          T('contact.phone', 'Phone', '+880-1886-195472'),
          T('contact.email', 'Email', 'inquiry@zakariafoundationusa.com'),
          T('contact.hours', 'Office hours', 'Sunday - Thursday: 9:00 AM - 5:00 PM'),
          A('contact.usAddress', 'USA mailing address', 'PO BOX 26\nBREA, CA 92822'),
        ],
      },
      {
        label: 'Footer',
        fields: [
          A('footer.about', 'About text', 'Dedicated to human welfare since 2025, providing education, healthcare, and support to those in need across Ishwardi, Pabna and beyond.'),
          A('footer.legal', 'Nonprofit statement', 'Zakaria Foundation, USA is a 501(c)(3) nonprofit organization (Tax ID # 39-4549730)'),
          T('footer.quickLinks', 'Heading: links', 'Quick Links'),
          T('footer.contactTitle', 'Heading: contact', 'Contact Info'),
          T('footer.programsTitle', 'Heading: programs', 'Our Programs'),
          T('footer.rights', 'Copyright line (year is added automatically)', 'Zakaria Foundation, USA. All rights reserved.'),
          T('footer.adminLink', 'Admin link', 'Admin Portal'),
          T('footer.webmailLink', 'Webmail link', 'Webmail Access'),
          T('footer.webmailUrl', 'Webmail address', '/webmail'),
        ],
      },
    ],
  },
  {
    id: 'home',
    label: 'Home page',
    sections: [
      {
        label: 'Opening slides',
        help: 'The large photo at the top rotates through the programs. Each slide uses the program\'s slide photo, sentence and button from Programs. Choose the order here.',
        fields: [
          L('home.slides', 'Slides', [{ name: 'program', label: 'Program', type: 'program' }], [
            'education', 'winter-relief', 'water-for-life', 'self-reliance', 'zakat', 'housing-assistance', 'medical-assistance',
          ].map((program) => ({ program }))),
        ],
      },
      {
        label: 'Side panels next to the slides',
        fields: [
          T('home.panel1.title', 'Green panel title', 'Our Programs'),
          T('home.panel2.title', 'Blue panel title', 'Make a Donation'),
          L('home.panel2.lines', 'Blue panel lines', ONE('Line'), [
            { text: 'Card payment from the USA' },
            { text: 'Zelle from the USA' },
            { text: 'bKash or Nagad from Bangladesh' },
          ]),
        ],
      },
      {
        label: 'About',
        fields: [
          T('home.about.title', 'Title', 'About Zakaria Foundation, USA'),
          A('home.about.text', 'Text', 'Zakaria Foundation, USA started its journey in Ishwardi, Pabna with a vow of human welfare. Our temporary office was inaugurated on Friday, January 3, 2025, in Joynagar village of Salimpur Union. Our 11-member committee is committed to serving those in need through 7 comprehensive welfare programs.'),
          T('home.about.button', 'Button', 'Learn More About Us'),
          I('home.about.image', 'Photo', '/img/programs/education.webp'),
        ],
      },
      {
        label: 'Areas of work',
        fields: [
          T('home.areas.title', 'Title', 'Our Areas of Work'),
          T('home.areas.subtitle', 'Subtitle', 'Supporting communities through diverse programs'),
          T('home.areas.cardButton', 'Card link', 'Learn More'),
          T('home.areas.button', 'Button', 'View All Programs'),
        ],
      },
      {
        label: 'Impact',
        fields: [
          T('home.impact.title', 'Title', 'Our Impact Since 2025'),
          T('home.impact.subtitle', 'Subtitle', 'Making a difference in our community'),
          L('home.impact.stats', 'Numbers', STAT, [
            { value: '500+', label: 'People Helped' },
            { value: '20+', label: 'Scholarships Given' },
            { value: '800+', label: 'Medical Treatments' },
            { value: '7', label: 'Active Programs' },
          ]),
        ],
      },
      {
        label: 'Closing invitation',
        fields: [
          T('home.cta.title', 'Title', 'Join Us in Making a Difference'),
          A('home.cta.text', 'Text', 'Your contribution can transform lives and strengthen our community'),
          T('home.cta.primary', 'Main button', 'Donate Now'),
          T('home.cta.secondary', 'Second button', 'Volunteer With Us'),
          I('home.cta.image', 'Photo', '/img/programs/zakat.webp'),
        ],
      },
    ],
  },
  {
    id: 'about',
    label: 'About page',
    sections: [
      {
        label: 'Heading',
        fields: [
          T('about.hero.title', 'Title', 'About Us'),
          A('about.hero.subtitle', 'Subtitle', 'Dedicated to human welfare since 2025, serving communities across Ishwardi, Pabna, Bangladesh'),
          I('about.hero.image', 'Photo', '/img/programs/housing-assistance.webp'),
        ],
      },
      {
        label: 'Our story',
        fields: [
          T('about.story.title', 'Title', 'Our Story'),
          A('about.story.text', 'Text (leave a blank line between paragraphs)', 'Zakaria Foundation, USA started its journey in Ishwardi, Pabna with a solemn vow of human welfare. Our temporary office was inaugurated on Friday, January 3, 2025, in Joynagar village of Salimpur Union, marking the beginning of our mission to serve humanity.\n\nOur dedicated 11-member committee is committed to providing comprehensive support to those in need. From scholarships for underprivileged students to medical assistance for the sick, and winter clothes distribution to the needy, we work tirelessly to make a difference.\n\nOur foundation operates across 7 key sectors of human welfare, touching lives through Education, Medical Assistance, Self-Reliance, Housing Assistance, Winter Relief, Water for Life, and Zakat. Every initiative is driven by our core belief in compassion, transparency, and community empowerment.', { rows: 10 }),
          I('about.story.image', 'Image beside the story', '/img/logo.png'),
        ],
      },
      {
        label: 'Core values',
        fields: [
          T('about.values.title', 'Title', 'Our Core Values'),
          T('about.values.subtitle', 'Subtitle', 'The principles that guide our mission'),
          L('about.values.items', 'Values', [{ name: 'title', label: 'Value' }, { name: 'text', label: 'Description' }], [
            { title: 'Compassion', text: 'Serving humanity with empathy and understanding' },
            { title: 'Transparency', text: 'Complete accountability in all our operations' },
            { title: 'Community', text: 'Building stronger, more resilient communities' },
            { title: 'Excellence', text: 'Delivering quality support and services' },
          ]),
        ],
      },
      {
        label: 'Milestones',
        fields: [
          T('about.milestones.title', 'Title', 'Key Milestones'),
          T('about.milestones.subtitle', 'Subtitle', 'Our journey of service and impact'),
          L('about.milestones.items', 'Milestones', [{ name: 'date', label: 'When' }, { name: 'text', label: 'What happened', type: 'textarea' }], [
            { date: 'January 3, 2025', text: 'Official inauguration of our temporary office in Joynagar village, Salimpur Union, marking the beginning of our mission.' },
            { date: '2025', text: 'Established 7 key programs covering Education, Medical Assistance, Self-Reliance, Housing Assistance, Winter Relief, Water for Life, and Zakat.' },
            { date: 'Ongoing Impact', text: 'Serving 500+ individuals, provided 20+ scholarships and 800+ medical treatments, and continuously expanding our reach to help more families in need.' },
          ]),
        ],
      },
      {
        label: 'Closing invitation',
        fields: [
          T('about.cta.title', 'Title', 'Join Us in Our Mission'),
          A('about.cta.text', 'Text', 'Be part of our journey to serve humanity. Your support helps us continue making a difference in the lives of those who need it most.'),
          T('about.cta.primary', 'Main button', 'Donate Now'),
          T('about.cta.secondary', 'Second button', 'Contact Us'),
        ],
      },
    ],
  },
  {
    id: 'programs',
    label: 'Our Programs page',
    sections: [
      {
        label: 'Heading',
        fields: [
          T('programs.hero.title', 'Title', 'Our Programs'),
          A('programs.hero.subtitle', 'Subtitle', 'Discover how Zakaria Foundation, USA is making a difference across 7 key sectors of human welfare'),
          I('programs.hero.image', 'Photo', '/img/programs/education.webp'),
        ],
      },
      {
        label: 'Introduction',
        fields: [
          T('programs.intro.title', 'Title', 'Areas of Impact'),
          A('programs.intro.text', 'Text', 'We work across diverse sectors to address the most pressing needs of our community in Ishwardi, Pabna, Bangladesh.'),
          T('programs.cardButton', 'Program link', 'Learn More & Donate'),
        ],
      },
      {
        label: 'Closing invitation',
        fields: [
          T('programs.cta.title', 'Title', 'Ready to Make a Difference?'),
          A('programs.cta.text', 'Text', 'Every contribution, no matter the size, helps us continue our mission of serving humanity. Choose a program that resonates with you and start making an impact today.'),
          T('programs.cta.primary', 'Main button', 'Donate Now'),
          T('programs.cta.secondary', 'Second button', 'Contact Us'),
        ],
      },
      {
        label: 'Labels on every program page',
        fields: [
          T('program.back', 'Back link', 'Back to Programs'),
          T('program.donateButton', 'Donate button (program name is added)', 'Donate to'),
          T('program.impactTitle', 'Impact title', 'Our Impact'),
          T('program.impactSubtitle', 'Impact subtitle', 'Real results making a real difference'),
          T('program.aboutTitle', 'About title', 'About This Program'),
          T('program.supportButton', 'Support button', 'Support This Program'),
          T('program.featuresTitle', 'List title', 'What We Provide'),
          T('program.galleryTitle', 'Gallery title', 'Program Gallery'),
          T('program.gallerySubtitle', 'Gallery subtitle', 'See our work in action'),
          T('program.galleryEmptyTitle', 'Empty gallery title', 'No images uploaded yet'),
          T('program.galleryEmptyText', 'Empty gallery text', 'Check back later to see our progress in this program.'),
          T('program.splitTitle', 'Donation breakdown title', 'How Your Donation Helps'),
          T('program.splitSubtitle', 'Donation breakdown subtitle', '100% of your donation goes directly to program beneficiaries'),
          L('program.split', 'Donation breakdown', STAT, [
            { value: '85%', label: 'Direct Assistance' },
            { value: '10%', label: 'Program Development' },
            { value: '2.5%', label: 'Administrative' },
            { value: '2.5%', label: 'Fundraising Costs' },
          ]),
        ],
      },
    ],
  },
  ...PROGRAM_IDS.map(programGroup),
  {
    id: 'events',
    label: 'Events pages',
    sections: [
      {
        label: 'Heading',
        fields: [
          T('events.hero.title', 'Title (all events)', 'Our Events'),
          T('events.hero.activeTitle', 'Title (active events)', 'Active Events'),
          T('events.hero.pastTitle', 'Title (past events)', 'Past Events'),
          A('events.hero.subtitle', 'Subtitle', 'Join us in our community initiatives and outreach programs'),
          I('events.hero.image', 'Photo', '/img/programs/winter-relief.webp'),
        ],
      },
      {
        label: 'Labels',
        fields: [
          T('events.allTab', 'Tab: all', 'All'),
          T('events.activeTab', 'Tab: active', 'Active'),
          T('events.pastTab', 'Tab: past', 'Past'),
          T('events.readMore', 'Card link', 'Learn More'),
          T('events.emptyTitle', 'No events title', 'No Events Yet'),
          T('events.emptyText', 'No events text', 'Check back soon for upcoming community events'),
          T('events.back', 'Back link', 'Back to Events'),
          T('events.galleryTitle', 'Event gallery title', 'Event Gallery'),
          T('events.locationLabel', 'Location label', 'Location'),
          T('events.mapLink', 'Map link', 'Open in Maps'),
          T('events.donateTitle', 'Event page donate title', 'Support this work'),
          T('events.donateButton', 'Event page donate button', 'Donate Now'),
        ],
      },
    ],
  },
  {
    id: 'donate',
    label: 'Donate page',
    sections: [
      {
        label: 'Heading',
        fields: [
          T('donate.hero.title', 'Title', 'Make a Donation'),
          A('donate.hero.subtitle', 'Subtitle', 'Your generosity transforms lives and strengthens our community'),
          I('donate.hero.image', 'Photo', '/img/programs/zakat.webp'),
        ],
      },
      {
        label: 'Form',
        fields: [
          T('donate.form.title', 'Title', 'Donation Information'),
          T('donate.form.subtitle', 'Subtitle', 'Please fill out your details to complete your donation'),
          T('donate.form.methodLabel', 'Payment method question', 'How would you like to give?'),
          T('donate.form.generalFund', 'General fund option', 'General Fund - Where needed most'),
          T('donate.form.secure', 'Security note under the button', 'Secured & Encrypted Transaction'),
          T('donate.verifyNote', 'Verification note', 'Donations are typically verified within 24 hours.'),
          T('donate.instructionsTitle', 'Instructions title', 'Donation Instructions'),
          T('donate.stepsTitle', 'Steps title', 'Step-by-Step:'),
        ],
      },
      {
        label: 'Card payment (Stripe)',
        fields: [
          T('donate.card.tab', 'Tab name', 'USA (Card Payment)'),
          T('donate.card.secureTitle', 'Box title', 'Secured by Stripe'),
          A('donate.card.secureText', 'Box text', 'Pay securely using your credit or debit card. Your information is encrypted and handled exclusively by Stripe.'),
          T('donate.card.taxTitle', 'Tax box title', 'Tax Deductible'),
          A('donate.card.taxText', 'Tax box text', 'Zakaria Foundation, USA is a registered 501(c)(3) nonprofit. Your donations are tax-deductible to the extent allowed by law.'),
        ],
      },
      {
        label: 'Zelle',
        fields: [
          T('donate.zelle.tab', 'Tab name', 'USA (Zelle)'),
          T('donate.zelle.accountTitle', 'Account title', 'Zelle Account Number'),
          T('donate.zelle.number', 'Zelle number', '714-499-7351'),
          T('donate.zelle.name', 'Account name', 'Zakaria Foundation, USA'),
          L('donate.zelle.steps', 'Steps', STEPS, [
            { text: 'Open your banking app or Zelle app' },
            { text: 'Select "Send Money with Zelle"' },
            { text: 'Enter number: 714-499-7351' },
            { text: 'Complete transaction and copy the Transaction ID' },
          ]),
        ],
      },
      {
        label: 'bKash',
        fields: [
          T('donate.bkash.tab', 'Tab name', 'Bangladesh (bKash)'),
          T('donate.bkash.accountTitle', 'Numbers title', 'bKash Account Numbers'),
          L('donate.bkash.numbers', 'bKash numbers', ONE('Number'), [{ text: '01886-195472' }, { text: '01712-195472' }, { text: '01742-016359' }]),
          L('donate.bkash.steps', 'Steps', STEPS, [
            { text: 'Open your bKash mobile app' },
            { text: 'Select "Send Money"' },
            { text: 'Enter one of the bKash numbers listed above' },
            { text: 'Copy the Transaction ID' },
          ]),
        ],
      },
      {
        label: 'Nagad',
        help: 'Add the Nagad numbers that should receive donations. Until a number is added, the page asks donors to call the office for it.',
        fields: [
          T('donate.nagad.tab', 'Tab name', 'Bangladesh (Nagad)'),
          T('donate.nagad.accountTitle', 'Numbers title', 'Nagad Account Numbers'),
          L('donate.nagad.numbers', 'Nagad numbers', ONE('Number'), []),
          T('donate.nagad.missing', 'Shown when no number is added', 'Please call our office for the Nagad number before sending.'),
          L('donate.nagad.steps', 'Steps', STEPS, [
            { text: 'Open your Nagad mobile app' },
            { text: 'Select "Send Money"' },
            { text: 'Enter one of the Nagad numbers listed above' },
            { text: 'Copy the Transaction ID' },
          ]),
        ],
      },
    ],
  },
  {
    id: 'contact',
    label: 'Contact page',
    sections: [
      {
        label: 'Heading',
        fields: [
          T('contact.hero.title', 'Title', 'Contact Us'),
          A('contact.hero.subtitle', 'Subtitle', "Get in touch with our team - we're here to help"),
          I('contact.hero.image', 'Photo', '/img/programs/medical-assistance.webp'),
        ],
      },
      {
        label: 'Form',
        fields: [
          T('contact.form.title', 'Title', 'Send us a Message'),
          A('contact.form.text', 'Text', "We'd love to hear from you. Send us a message and we'll respond as soon as possible."),
          T('contact.form.button', 'Button', 'Send Message'),
        ],
      },
      {
        label: 'Offices',
        fields: [
          T('contact.bd.title', 'Bangladesh office title', 'Bangladesh Office'),
          T('contact.bd.subtitle', 'Bangladesh office subtitle', 'Visit us at our temporary office location'),
          T('contact.us.title', 'USA office title', 'USA Office'),
          T('contact.us.subtitle', 'USA office subtitle', 'Our USA contact information'),
        ],
      },
      {
        label: 'Closing invitation',
        fields: [
          T('contact.cta.title', 'Title', 'Ready to Make a Difference?'),
          A('contact.cta.text', 'Text', 'Your support helps us continue our mission of serving those in need'),
          T('contact.cta.primary', 'Main button', 'Donate Now'),
          T('contact.cta.secondary', 'Second button', 'Learn More'),
        ],
      },
    ],
  },
  {
    id: 'messages',
    label: 'Thank-you and error pages',
    sections: [
      {
        label: 'After a donation',
        fields: [
          T('thanks.donation.title', 'Title', 'Thank You for Your Donation!'),
          A('thanks.donation.text', 'Text', 'Your generosity makes a real difference in our community'),
          T('thanks.donation.pendingLabel', 'Status while being checked', 'Waiting for verification'),
          T('thanks.donation.approvedLabel', 'Status when confirmed', 'Confirmed'),
          T('thanks.donation.nextTitle', 'Next steps title', 'What Happens Next?'),
          L('thanks.donation.steps', 'Next steps (bKash, Nagad and Zelle)', STEPS, [
            { text: 'Our team will verify your transaction' },
            { text: "You'll receive an email confirmation with your official receipt" },
            { text: 'Your donation will be allocated to your chosen sector' },
            { text: "You'll receive updates on how your donation is making an impact" },
          ]),
          L('thanks.donation.cardSteps', 'Next steps (card)', STEPS, [
            { text: 'Your receipt has been sent to your email' },
            { text: 'Your donation will be allocated to your chosen sector' },
            { text: "You'll receive updates on how your donation is making an impact" },
          ]),
          A('thanks.donation.help', 'Help line', "If you have any questions or concerns, please don't hesitate to contact us."),
        ],
      },
      {
        label: 'After a message',
        fields: [
          T('thanks.contact.title', 'Title', 'Message Received!'),
          A('thanks.contact.text', 'Text', 'Thank you for reaching out to Zakaria Foundation, USA'),
          T('thanks.contact.subtitle', 'Second title', "We'll Be In Touch Soon"),
          A('thanks.contact.body', 'Body', 'Your message has been successfully submitted. Our team will review it and respond to you within 24-48 hours.'),
          L('thanks.contact.steps', 'Steps', STEPS, [
            { text: 'Our team will carefully review your message' },
            { text: "You'll receive a response via email or phone within 24-48 hours" },
            { text: 'For urgent matters, we recommend calling us directly' },
          ]),
        ],
      },
      {
        label: 'Page not found',
        fields: [
          T('notfound.title', 'Title', 'Page Not Found'),
          A('notfound.text', 'Text', "We're sorry, but the page you're looking for doesn't exist or has been moved."),
          T('notfound.prompt', 'Prompt', 'Looking for something specific?'),
        ],
      },
    ],
  },
];

export const FIELDS = new Map();
for (const g of CONTENT_GROUPS) for (const s of g.sections) for (const f of s.fields) FIELDS.set(f.key, f);
