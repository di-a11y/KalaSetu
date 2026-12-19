import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ShopContext } from '../context/ShopContext';
import ArtisanAvatar from '../components/ArtisanAvatar';

/* ════════════════════════════════════════
   ABOUT KALASETU
   Everything on this page is either true of the shop today, or clearly marked "Coming soon".
   To change the team, edit TEAM below. To move a feature out of "Coming soon" once it is built,
   edit COMING_SOON and add it to PRINCIPLES or HOW_IT_WORKS.
════════════════════════════════════════ */

// From the project README
const TEAM = [
  { name: 'Diya',           role: 'Full Stack Developer' },
  { name: 'Ritika P. Reji', role: 'Frontend Developer' },
  { name: 'Vaishnavi Jha',  role: 'UI/UX Developer' },
];

const PROBLEMS = [
  {
    title: 'Too many hands in between',
    text: 'Between the maker and the buyer sit agents, wholesalers and marketplaces, and each one takes a share. By the time a piece reaches you, the person who made it has often kept very little.',
  },
  {
    title: 'Not built for them',
    text: 'Most online marketplaces are crowded, English-heavy and complicated to sell on. Many skilled artisans never get a fair chance to be seen.',
  },
  {
    title: 'Hard to trust',
    text: 'When you shop online it is difficult to tell what is truly handmade, who made it and where it comes from. Real craft deserves to be recognised.',
  },
];

const HOW_IT_WORKS = [
  { n: '1', title: 'Artisans join and are verified', text: 'Every artisan registers with their craft, their village and their story. Our team reviews each profile before a single product goes live.' },
  { n: '2', title: 'They tell the story of the craft', text: 'Each product page shows who made it, where they are from, the materials used and, when they share one, a video of the craft being made.' },
  { n: '3', title: 'You buy directly', text: 'Choose your piece and pay by UPI QR code or Cash on Delivery. Made-to-order pieces tell you up front how many days they take.' },
  { n: '4', title: 'It reaches your home', text: 'Follow your order from My Orders. Behind every parcel is a real person who is waiting to hear that it arrived safely.' },
];

const SHELVES = [
  { title: 'Clothing', text: 'Handwoven and hand-embroidered kurtas, dresses and more, cut from textiles with generations of skill behind them.', to: '/clothing' },
  { title: 'Handicrafts', text: 'Pottery, paintings, woodwork, metalwork and weaving for the home, made one piece at a time.' },
  { title: 'Accessories', text: 'Jewellery, bags and footwear that carry a regional craft with you wherever you go.' },
  { title: 'Endangered crafts', text: 'Art forms that few artisans still practise. Buying them helps keep them alive.' },
];

const PRINCIPLES = [
  { title: 'Makers come first', text: 'KalaSetu exists to put more of every purchase in the artisan’s hands, and to keep the artisan visible, not hidden behind a brand.' },
  { title: 'Story before product', text: 'A craft is more than an object. We put the maker’s name, place and story next to every piece so you know exactly what you are holding.' },
  { title: 'Honest about origin', text: 'Artisans are reviewed by our team before they can sell, and we show where each craft comes from.' },
  { title: 'Made to order, less waste', text: 'Many pieces are made only after you order them. Nothing sits unsold in a warehouse, and nothing is thrown away.' },
  { title: 'Open to every artisan', text: 'A craft should not need fluent English or a big budget to reach the world. We are building KalaSetu so that it does not.' },
];

// Not built yet. Shown honestly as upcoming.
const COMING_SOON = [
  { title: 'Hindi and regional languages', text: 'Sign-up and selling in the artisan’s own language, with help on WhatsApp.' },
  { title: 'A multilingual shopping assistant', text: 'Ask questions about crafts, orders and care in the language you are most comfortable with.' },
  { title: 'Provenance QR codes', text: 'Scan a piece to see the artisan, the village and the story behind it.' },
  { title: 'See it in your room', text: 'An augmented-reality preview for home décor, so you can try a piece before you buy.' },
  { title: 'Gift builder and tipping', text: 'Build a gift from several artisans, and say thank you with a tip.' },
  { title: 'Faster, fairer payouts', text: 'Transparent commission and quick payments to artisans, so the money reaches them sooner.' },
];

const FAQS = [
  { q: 'How do I know a product is really handmade?', a: 'Every artisan on KalaSetu is reviewed by our team before they can list anything. Each product page names the maker, shows where they are from and, when they have shared it, explains the materials and the craft.' },
  { q: 'How can I pay?', a: 'You can pay with a UPI QR code from any UPI app (Google Pay, PhonePe, Paytm and others), or choose Cash on Delivery. More payment options are on the way.' },
  { q: 'What does “made to order” mean?', a: 'It means the artisan makes your piece after you order it, rather than keeping it in stock. The product page tells you how many days to expect before it ships.' },
  { q: 'Where can I see my orders?', a: 'Sign in and open My Orders from the profile menu. Your order appears there once it is placed, and the status updates as it moves along.' },
  { q: 'I am an artisan. How do I sell on KalaSetu?', a: 'Artisans have their own Artisan Studio, where you register with your craft and your story and add your products. Our team reviews every profile before it goes live. Get in touch with us and we will help you get started.' },
];

const Eyebrow = ({ children }) => (
  <p className="text-[11px] font-bold tracking-[0.25em] uppercase mb-3" style={{ color: '#8b6914' }}>{children}</p>
);

const SectionTitle = ({ eyebrow, children, center = false }) => (
  <div className={center ? 'text-center mb-10' : 'mb-8'}>
    {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
    <h2 className="text-3xl sm:text-4xl font-bold leading-tight" style={{ fontFamily: 'Georgia, serif', color: '#2c1a0e' }}>{children}</h2>
  </div>
);

/* A row of diamonds that separates sections */
const Divider = () => (
  <div className="flex items-center justify-center gap-3 py-2" aria-hidden="true">
    <span className="h-px w-16 sm:w-28" style={{ background: '#c9a96e' }} />
    {[0, 1, 2].map((i) => (
      <span key={i} className="block rotate-45" style={{ width: i === 1 ? 9 : 6, height: i === 1 ? 9 : 6, background: '#b5883a' }} />
    ))}
    <span className="h-px w-16 sm:w-28" style={{ background: '#c9a96e' }} />
  </div>
);

/* The bridge: the maker on one side, your home on the other */
const BridgeIllustration = () => (
  <svg viewBox="0 0 560 300" className="w-full max-w-xl mx-auto" role="img" aria-label="A bridge joining an artisan’s pot on one side with a home on the other">
    <defs>
      <linearGradient id="about-arch" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#8b6914" />
        <stop offset="1" stopColor="#c9a96e" />
      </linearGradient>
    </defs>

    {/* ground */}
    <path d="M0 252 H560" stroke="#c9a96e" strokeWidth="2" />
    <path d="M0 252 Q70 230 140 252 M420 252 Q490 230 560 252" fill="none" stroke="#e2c98a" strokeWidth="2" />

    {/* the arch and its hangers */}
    <path d="M70 232 Q280 18 490 232" fill="none" stroke="url(#about-arch)" strokeWidth="7" strokeLinecap="round" />
    {[130, 180, 230, 280, 330, 380, 430].map((x) => {
      const t = (x - 70) / 420;
      const y = (1 - t) * (1 - t) * 232 + 2 * (1 - t) * t * 18 + t * t * 232;
      return <line key={x} x1={x} y1={y + 3} x2={x} y2="232" stroke="#b5883a" strokeWidth="2" opacity="0.7" />;
    })}
    <path d="M60 232 H500" stroke="#5c3d0a" strokeWidth="9" strokeLinecap="round" />

    {/* the maker: a clay pot */}
    <g transform="translate(18 150)">
      <ellipse cx="42" cy="94" rx="30" ry="6" fill="#e2c98a" />
      <path d="M22 28 Q8 60 26 88 H58 Q76 60 62 28 Z" fill="#c2693a" stroke="#8b3d1a" strokeWidth="2.5" />
      <path d="M26 20 H58 V30 H26 Z" fill="#a8532b" stroke="#8b3d1a" strokeWidth="2.5" />
      <path d="M24 56 H60 M25 68 H59" stroke="#f0d080" strokeWidth="3" strokeDasharray="5 4" />
    </g>

    {/* the home */}
    <g transform="translate(446 150)">
      <ellipse cx="48" cy="94" rx="34" ry="6" fill="#e2c98a" />
      <path d="M8 52 L48 14 L88 52 V90 H8 Z" fill="#fdf6e3" stroke="#5c3d0a" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="38" y="62" width="20" height="28" fill="#EACD84" stroke="#5c3d0a" strokeWidth="2" />
      <rect x="16" y="58" width="14" height="14" fill="#EACD84" stroke="#5c3d0a" strokeWidth="2" />
      <rect x="66" y="58" width="14" height="14" fill="#EACD84" stroke="#5c3d0a" strokeWidth="2" />
    </g>

    <text x="62" y="288" textAnchor="middle" fontSize="13" fontFamily="Georgia, serif" fill="#6b5a3a">The maker</text>
    <text x="494" y="288" textAnchor="middle" fontSize="13" fontFamily="Georgia, serif" fill="#6b5a3a">Your home</text>
    <text x="280" y="288" textAnchor="middle" fontSize="15" fontStyle="italic" fontFamily="Georgia, serif" fill="#8b6914">KalaSetu</text>
  </svg>
);

const Faq = ({ item, open, onToggle, id }) => (
  <div className="border-b" style={{ borderColor: '#e2c98a' }}>
    <h3>
      <button
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        id={`${id}-button`}
        className="w-full flex items-center justify-between gap-4 py-5 text-left font-semibold hover:opacity-70 transition-opacity"
      >
        <span>{item.q}</span>
        <svg className={`w-4 h-4 flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
    </h3>
    {open && (
      <div id={`${id}-panel`} role="region" aria-labelledby={`${id}-button`} className="pb-5 text-sm leading-relaxed" style={{ color: '#5c4a2a' }}>
        {item.a}
      </div>
    )}
  </div>
);

const About = ({ focus }) => {
  const { backendUrl, products = [] } = useContext(ShopContext);
  const [artisans, setArtisans] = useState([]);
  const [openFaq, setOpenFaq] = useState(-1);

  // Real numbers from the shop (artisans who are verified, and products that are live)
  useEffect(() => {
    let cancelled = false;
    if (!backendUrl) return undefined;
    axios.get(`${backendUrl}/api/artisan/list`)
      .then((res) => { if (!cancelled && res.data.success) setArtisans(res.data.artisans); })
      .catch((err) => console.log(err));
    return () => { cancelled = true; };
  }, [backendUrl]);

  // "Team" in the menu opens this page at the team section
  useEffect(() => {
    window.scrollTo(0, 0);
    if (!focus) return undefined;
    const timer = setTimeout(() => document.getElementById(focus)?.scrollIntoView?.({ behavior: 'smooth' }), 60);
    return () => clearTimeout(timer);
  }, [focus]);

  const distinct = (key) => new Set(artisans.map((a) => String(a[key] || '').trim().toLowerCase()).filter(Boolean)).size;
  const stats = [
    { value: artisans.length, label: artisans.length === 1 ? 'verified artisan' : 'verified artisans' },
    { value: distinct('state'), label: distinct('state') === 1 ? 'state' : 'states' },
    { value: distinct('craft'), label: distinct('craft') === 1 ? 'craft' : 'crafts' },
    { value: products.length, label: products.length === 1 ? 'product' : 'products' },
  ].filter((s) => s.value > 0);

  return (
    <div style={{ color: '#2c1a0e' }}>

      {/* ── HERO ── */}
      <section
        id="mission"
        style={{
          background: '#fdf6e3',
          backgroundImage: 'radial-gradient(circle, rgba(139,105,20,0.14) 1.2px, transparent 1.4px)',
          backgroundSize: '24px 24px',
          borderBottom: '1px solid #ecdcae',
        }}
      >
        <div className="max-w-screen-xl mx-auto px-4 sm:px-8 py-14 sm:py-20 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <Eyebrow>About KalaSetu</Eyebrow>
            <h1 className="font-serif font-bold leading-none" style={{ fontSize: 'clamp(3.5rem, 9vw, 6rem)' }}>
              <span>कला</span> <span style={{ color: '#8b6914' }}>सेतु</span>
            </h1>
            <p className="mt-3 text-sm italic" style={{ color: '#8a7650' }}>
              <em>kalā</em> means art or craft. <em>setu</em> means bridge.
            </p>
            <p className="mt-6 text-2xl sm:text-3xl leading-snug" style={{ fontFamily: 'Georgia, serif' }}>
              A bridge between the hands that make and the homes that cherish.
            </p>
            <p className="mt-5 text-base leading-relaxed max-w-xl" style={{ color: '#5c4a2a' }}>
              KalaSetu is an online marketplace where Indian artisans sell their handcrafted work directly to you,
              with their name, their village and their story attached to every piece.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/clothing" className="px-7 py-3.5 bg-black text-white text-sm font-bold uppercase tracking-wide hover:bg-gray-800 transition-colors">
                Explore crafts
              </Link>
              <Link to="/artisans" className="px-7 py-3.5 text-sm font-bold uppercase tracking-wide border border-black hover:bg-black hover:text-white transition-colors">
                Meet the artisans
              </Link>
            </div>
          </div>
          <BridgeIllustration />
        </div>
      </section>

      {/* ── WHY WE BUILT IT ── */}
      <section className="max-w-screen-xl mx-auto px-4 sm:px-8 py-16">
        <div className="grid lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2">
            <SectionTitle eyebrow="Why we built it">The people who keep a tradition alive should be the ones who benefit from it.</SectionTitle>
            <p className="leading-relaxed" style={{ color: '#5c4a2a' }}>
              India’s handicraft traditions are among the richest in the world. Yet the artisans who carry them
              forward are often the least visible and the least rewarded. We started KalaSetu to change that, by
              building the bridge the market never gave them.
            </p>
          </div>
          <div className="lg:col-span-3 grid sm:grid-cols-3 gap-4">
            {PROBLEMS.map((p) => (
              <div key={p.title} className="p-5" style={{ background: '#fdf6e3', border: '1px solid #e2c98a' }}>
                <h3 className="font-bold mb-2" style={{ fontFamily: 'Georgia, serif' }}>{p.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: '#5c4a2a' }}>{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Divider />

      {/* ── HOW IT WORKS ── */}
      <section id="how" className="max-w-screen-xl mx-auto px-4 sm:px-8 py-16">
        <SectionTitle eyebrow="How it works" center>From the artisan’s hands to your door</SectionTitle>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOW_IT_WORKS.map((step) => (
            <li key={step.n} className="relative pt-8">
              <span
                className="absolute top-0 left-0 w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold font-serif"
                style={{ background: '#EACD84', border: '1px solid #c9a96e' }}
                aria-hidden="true"
              >
                {step.n}
              </span>
              <div className="ml-6 pl-8 pt-2 border-l-2 border-dashed" style={{ borderColor: '#c9a96e' }}>
                <h3 className="font-bold mb-2" style={{ fontFamily: 'Georgia, serif' }}>{step.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: '#5c4a2a' }}>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ── WHAT YOU'LL FIND ── */}
      <section style={{ background: '#fdf6e3', borderTop: '1px solid #ecdcae', borderBottom: '1px solid #ecdcae' }}>
        <div className="max-w-screen-xl mx-auto px-4 sm:px-8 py-16">
          <SectionTitle eyebrow="What you will find" center>Crafts from across India</SectionTitle>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SHELVES.map((shelf) => (
              <div key={shelf.title} className="p-6 bg-white flex flex-col" style={{ border: '1px solid #e2c98a' }}>
                <h3 className="text-xl font-bold mb-2" style={{ fontFamily: 'Georgia, serif' }}>{shelf.title}</h3>
                <p className="text-sm leading-relaxed flex-1" style={{ color: '#5c4a2a' }}>{shelf.text}</p>
                {shelf.to && (
                  <Link to={shelf.to} className="mt-4 text-sm font-semibold underline underline-offset-4 hover:opacity-70">Browse {shelf.title.toLowerCase()} →</Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── WHAT WE STAND FOR ── */}
      <section className="max-w-screen-xl mx-auto px-4 sm:px-8 py-16">
        <SectionTitle eyebrow="What we stand for" center>The promises behind the name</SectionTitle>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-8 max-w-5xl mx-auto">
          {PRINCIPLES.map((p, i) => (
            <div key={p.title} className="flex gap-4">
              <span className="font-serif text-4xl leading-none" style={{ color: '#c9a96e' }} aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3 className="font-bold mb-1" style={{ fontFamily: 'Georgia, serif' }}>{p.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: '#5c4a2a' }}>{p.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── LIVE NUMBERS ── */}
      <section style={{ background: '#B7A167' }}>
        <div className="max-w-screen-xl mx-auto px-4 sm:px-8 py-14 text-center">
          <p className="text-[11px] font-bold tracking-[0.25em] uppercase mb-6" style={{ color: '#2f2616' }}>KalaSetu today</p>
          {stats.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {stats.map((s) => (
                <div key={s.label}>
                  <p className="font-serif font-bold text-5xl">{s.value}</p>
                  <p className="text-sm mt-1" style={{ color: '#2f2616' }}>{s.label}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="font-serif text-2xl">We are just getting started. Our first artisans are joining now.</p>
          )}
        </div>
      </section>

      {/* ── SOME OF OUR ARTISANS ── */}
      {artisans.length > 0 && (
        <section className="max-w-screen-xl mx-auto px-4 sm:px-8 py-16">
          <SectionTitle eyebrow="The people" center>Some of our artisans</SectionTitle>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {artisans.slice(0, 3).map((a) => (
              <Link key={a._id} to={`/artisan/${a._id}`} className="group flex items-center gap-4 p-5 bg-white hover:shadow-md transition-shadow" style={{ border: '1px solid #e2c98a' }}>
                <ArtisanAvatar src={a.photo} name={a.name} size={64} />
                <div className="min-w-0">
                  <p className="font-semibold truncate group-hover:underline">{a.name}</p>
                  <p className="text-sm truncate" style={{ color: '#8b6914' }}>{a.craft}</p>
                  {(a.village || a.state) && <p className="text-xs truncate" style={{ color: '#8a7650' }}>{[a.village, a.state].filter(Boolean).join(', ')}</p>}
                </div>
              </Link>
            ))}
          </div>
          <p className="text-center mt-8">
            <Link to="/artisans" className="text-sm font-semibold underline underline-offset-4 hover:opacity-70">See all artisans →</Link>
          </p>
        </section>
      )}

      {/* ── COMING SOON ── */}
      <section style={{ background: '#fdf6e3', borderTop: '1px solid #ecdcae', borderBottom: '1px solid #ecdcae' }}>
        <div className="max-w-screen-xl mx-auto px-4 sm:px-8 py-16">
          <SectionTitle eyebrow="Coming soon" center>What we are building next</SectionTitle>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {COMING_SOON.map((item) => (
              <div key={item.title} className="p-5 bg-white" style={{ border: '1px dashed #c9a96e' }}>
                <span className="inline-block text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 mb-3" style={{ background: '#EACD84', color: '#2f2616' }}>Coming soon</span>
                <h3 className="font-bold mb-1" style={{ fontFamily: 'Georgia, serif' }}>{item.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: '#5c4a2a' }}>{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TEAM ── */}
      {TEAM.length > 0 && (
        <section id="team" className="max-w-screen-xl mx-auto px-4 sm:px-8 py-16">
          <SectionTitle eyebrow="The team" center>The people behind KalaSetu</SectionTitle>
          <p className="text-center max-w-2xl mx-auto mb-10 leading-relaxed" style={{ color: '#5c4a2a' }}>
            KalaSetu is built by a small team who believe a great craft deserves a great audience.
          </p>
          <div className="flex flex-wrap justify-center gap-6">
            {TEAM.map((person) => (
              <div key={person.name} className="w-56 text-center p-6 bg-white" style={{ border: '1px solid #e2c98a' }}>
                <div className="flex justify-center mb-3"><ArtisanAvatar name={person.name} size={72} /></div>
                <p className="font-bold" style={{ fontFamily: 'Georgia, serif' }}>{person.name}</p>
                <p className="text-sm" style={{ color: '#8b6914' }}>{person.role}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── FAQ ── */}
      <section className="max-w-3xl mx-auto px-4 sm:px-8 pb-16">
        <SectionTitle eyebrow="Questions" center>Good to know</SectionTitle>
        <div className="border-t" style={{ borderColor: '#e2c98a' }}>
          {FAQS.map((item, i) => (
            <Faq key={item.q} id={`faq-${i}`} item={item} open={openFaq === i} onToggle={() => setOpenFaq(openFaq === i ? -1 : i)} />
          ))}
        </div>
      </section>

      {/* ── CLOSING ── */}
      <section style={{ background: '#EACD84', borderTop: '1px solid #c9a96e' }}>
        <div className="max-w-screen-xl mx-auto px-4 sm:px-8 py-14 text-center">
          <p className="font-serif italic text-3xl sm:text-4xl">Every Purchase Preserves a Tradition.</p>
          <p className="mt-3 text-sm" style={{ color: '#2f2616' }}>Thank you for being the other side of the bridge.</p>
          <div className="mt-7 flex flex-wrap gap-3 justify-center">
            <Link to="/clothing" className="px-7 py-3.5 bg-black text-white text-sm font-bold uppercase tracking-wide hover:bg-gray-800 transition-colors">Start shopping</Link>
            <Link to="/contact" className="px-7 py-3.5 text-sm font-bold uppercase tracking-wide border border-black hover:bg-black hover:text-white transition-colors">Get in touch</Link>
          </div>
        </div>
      </section>

    </div>
  );
};

export default About;
