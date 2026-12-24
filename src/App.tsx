import { useEffect, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { Loader2, LogOut } from 'lucide-react';
import { auth, persistenceReady } from './firebase';
import {
  ASSETS,
  CLUB_LINKS,
  DIGITAL_HUB_PLATFORMS,
  FOCUS_AREAS,
  PROJECTS_AND_ACTIVITIES,
  RESOURCE_CATEGORIES,
} from './data/clubData';
import CyberAwarenessLabs from './components/CyberAwarenessLabs';
import AuthPage from './components/AuthPage';
import ProfileModal from './components/ProfileModal';
import {
  buildProfileFromAuth,
  formatAuthError,
  isSafeHttpsUrl,
  type UserProfileRecord,
} from './services/authService';

const NAV_ITEMS = [
  { href: '#home', label: 'Home' },
  { href: '#about', label: 'About' },
  { href: '#what-we-do', label: 'What We Do' },
  { href: '#projects', label: 'Projects & Activities' },
  { href: '#office', label: 'Digital Hub' },
  { href: '#resources', label: 'Resources' },
] as const;

function getShortInitials(profile: UserProfileRecord | null): string {
  if (!profile) return 'SW';
  const source = (profile.displayName || profile.email || profile.phoneNumber || 'S').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.replace(/^\+/, '').slice(0, 2).toUpperCase() || 'SW';
}

function getShortLabel(profile: UserProfileRecord | null): string {
  if (!profile) return 'Profile';
  if (profile.displayName) return profile.displayName.split(/\s+/)[0].slice(0, 14);
  if (profile.email) return profile.email.split('@')[0].slice(0, 14);
  return 'Profile';
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authUnavailable, setAuthUnavailable] = useState<string | null>(null);
  const [authRetryKey, setAuthRetryKey] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const [navAvatarFailed, setNavAvatarFailed] = useState(false);

  const [navOpen, setNavOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [activeAreaId, setActiveAreaId] = useState(FOCUS_AREAS[0].id);

  // Preview-only contact form state (validates locally, never claims to send)
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactStatus, setContactStatus] = useState<null | { ok: boolean; text: string }>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    setAuthLoading(true);
    setAuthUnavailable(null);

    persistenceReady
      .catch(() => {
        // Proceed with Firebase default session persistence
      })
      .finally(() => {
        if (!active) return;
        try {
          unsubscribe = onAuthStateChanged(
            auth,
            (nextUser) => {
              if (!active) return;
              setUser(nextUser);
              setProfile(nextUser ? buildProfileFromAuth(nextUser) : null);
              setNavAvatarFailed(false);
              setAuthLoading(false);
              if (nextUser) {
                setAuthNotice(null);
              }
            },
            (err) => {
              if (!active) return;
              const code = (err as { code?: string })?.code || '';
              if (code === 'auth/user-token-expired' || code === 'auth/requires-recent-login') {
                setUser(null);
                setProfile(null);
                setAuthNotice('Your session has expired. Please sign in again to continue.');
              } else {
                setAuthUnavailable(formatAuthError(err));
              }
              setAuthLoading(false);
            }
          );
        } catch (err) {
          if (!active) return;
          setAuthUnavailable(formatAuthError(err));
          setAuthLoading(false);
        }
      });

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [authRetryKey]);

  useEffect(() => {
    if (!user) return;
    const sections = document.querySelectorAll('section[id]');
    if (!sections.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            if (id) setActiveSection(id);
          }
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [user]);

  const activeArea = FOCUS_AREAS.find((a) => a.id === activeAreaId) ?? FOCUS_AREAS[0];

  function handleAuthenticated(nextUser: User) {
    setUser(nextUser);
    setProfile(buildProfileFromAuth(nextUser));
    setNavAvatarFailed(false);
    setAuthNotice(null);
    setActiveSection('home');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  async function handleLogout() {
    try {
      await signOut(auth);
      setProfileOpen(false);
      setNavOpen(false);
      setUser(null);
      setProfile(null);
      setAuthNotice(null);
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch (err) {
      setAuthNotice(formatAuthError(err));
    }
  }

  function handleContactSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = contactName.trim();
    const email = contactEmail.trim();
    const msg = contactMsg.trim();
    if (!name || !email || !msg) {
      setContactStatus({
        ok: false,
        text: 'Please fill in your name, email or handle, and message to validate the preview.',
      });
      return;
    }
    setContactStatus({
      ok: true,
      text: `Thanks, ${name}. Your entries passed local validation, but this preview form does not send messages. Please email ${CLUB_LINKS.clubEmail} directly or reach out through our WhatsApp, Telegram, or Facebook group.`,
    });
  }

  if (authLoading) {
    return (
      <div className="auth-screen">
        <div className="container auth-container">
          <div className="auth-card card auth-loading-card" role="status" aria-live="polite">
            <div className="brand-logos">
              <img src={ASSETS.sweptLogo} alt="SWEPT Logo" className="auth-swept-logo" />
              <span className="brand-divider" aria-hidden="true" />
              <img src={ASSETS.kshsLogo} alt="Kallamino Special High School Logo" className="auth-kshs-logo" />
            </div>
            <Loader2 size={24} className="auth-spinner" style={{ color: 'var(--accent)' }} />
            <p style={{ margin: 0, fontSize: '0.92rem' }}>Checking your SWEPT session…</p>
          </div>
        </div>
      </div>
    );
  }

  if (authUnavailable) {
    return (
      <div className="auth-screen">
        <div className="container auth-container">
          <div className="auth-card card auth-loading-card" role="alert">
            <div className="brand-logos">
              <img src={ASSETS.sweptLogo} alt="SWEPT Logo" className="auth-swept-logo" />
              <span className="brand-divider" aria-hidden="true" />
              <img src={ASSETS.kshsLogo} alt="Kallamino Special High School Logo" className="auth-kshs-logo" />
            </div>
            <h1 className="auth-title" style={{ marginTop: '0.5rem' }}>
              Authentication Service Unavailable
            </h1>
            <p style={{ margin: 0, fontSize: '0.92rem' }}>{authUnavailable}</p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setAuthRetryKey((k) => k + 1)}
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage initialNotice={authNotice} onAuthenticated={handleAuthenticated} />;
  }

  const navPhoto =
    profile?.photoURL && isSafeHttpsUrl(profile.photoURL) && !navAvatarFailed
      ? profile.photoURL
      : null;

  return (
    <>
      {/* Header / Navigation */}
      <header className="site-header">
        <div className="container nav-inner">
          <a href="#home" className="brand" id="nav-brand">
            <div className="brand-logos">
              <img src={ASSETS.sweptLogo} alt="SWEPT Logo" />
              <span className="brand-divider" aria-hidden="true" />
              <img
                src={ASSETS.kshsLogo}
                alt="Kallamino Special High School Logo"
                className="brand-kshs-img"
              />
            </div>
            <div className="brand-text">
              <span className="brand-name">SWEPT</span>
              <span className="brand-sub">Kallamino Special High School</span>
            </div>
          </a>

          <button
            type="button"
            className="nav-toggle"
            id="nav-toggle"
            aria-label="Toggle navigation"
            aria-expanded={navOpen}
            onClick={() => setNavOpen((o) => !o)}
          >
            ☰
          </button>

          <ul className={`nav-links${navOpen ? ' open' : ''}`} id="nav-links">
            {NAV_ITEMS.map((item) => {
              const id = item.href.slice(1);
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className={activeSection === id ? 'active' : undefined}
                    onClick={() => setNavOpen(false)}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
            <li>
              <a
                href="#contact"
                className={`nav-cta${activeSection === 'contact' ? ' active' : ''}`}
                onClick={() => setNavOpen(false)}
              >
                Contact
              </a>
            </li>
            <li className="nav-auth-item">
              <button
                type="button"
                className="nav-profile-btn"
                id="nav-profile-btn"
                onClick={() => {
                  setProfileOpen(true);
                  setNavOpen(false);
                }}
              >
                {navPhoto ? (
                  <img
                    src={navPhoto}
                    alt={profile?.displayName || 'User profile'}
                    className="nav-avatar"
                    referrerPolicy="no-referrer"
                    onError={() => setNavAvatarFailed(true)}
                  />
                ) : (
                  <span className="nav-avatar nav-avatar-fallback" aria-hidden="true">
                    {getShortInitials(profile)}
                  </span>
                )}
                <span className="nav-profile-label">{getShortLabel(profile)}</span>
              </button>
              <button
                type="button"
                className="nav-logout-btn"
                id="nav-logout-btn"
                onClick={handleLogout}
                aria-label="Log out"
              >
                <LogOut size={14} aria-hidden="true" />
                <span>Log Out</span>
              </button>
            </li>
          </ul>
        </div>
      </header>

      <main>
        {/* Home / Hero */}
        <section className="hero" id="home">
          <div className="container">
            <div className="hero-grid">
              <div>
                <div className="hero-eyebrow">
                  Kallamino Special High School • Student-Led Technology Club
                </div>
                <h1>Software, Engineering, Programming and Technology.</h1>
                <p className="hero-lead">
                  Welcome to SWEPT — a student-led technology community dedicated to exploring
                  software, engineering, programming, and technology. We bring curious minds
                  together to learn, experiment, build, and develop solutions through collaboration
                  and creativity.
                </p>
                <div className="hero-actions">
                  <a href="#about" className="btn btn-primary" id="hero-explore-btn">
                    Explore SWEPT
                  </a>
                  <a href="#what-we-do" className="btn btn-secondary" id="hero-whatwedo-btn">
                    Discover What We Do
                  </a>
                  <a href="#contact" className="btn btn-secondary" id="hero-join-btn">
                    Join Our Community
                  </a>
                </div>

                <div className="hero-meta">
                  <div>
                    <div className="meta-label">Institution</div>
                    <div className="meta-value">Kallamino Special High School</div>
                  </div>
                  <div>
                    <div className="meta-label">Location</div>
                    <div className="meta-value">Mekelle, Tigray, Ethiopia</div>
                  </div>
                  <div>
                    <div className="meta-label">Core Focus</div>
                    <div className="meta-value">Software • Engineering • Tech</div>
                  </div>
                </div>
              </div>

              <div className="hero-emblem-wrap">
                <img src={ASSETS.sweptLogo} alt="SWEPT metallic circuit emblem" />
                <div className="emblem-caption">
                  Official Club Emblem • Mekelle, Tigray, Ethiopia
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* About SWEPT */}
        <section className="section section-alt" id="about">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">About SWEPT</div>
              <h2>Rooted in KSHS Excellence. Built by Curious Students.</h2>
              <p>
                SWEPT (Software, Engineering, Programming and Technology) is a student-led
                technology community at Kallamino Special High School (KSHS) in Mekelle, Tigray,
                Ethiopia. We provide a welcoming space for students to deepen their technical
                knowledge, explore engineering and digital innovation, and practice collaborative
                problem-solving together.
              </p>
            </div>

            <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
              <article className="card">
                <span className="tag">Mission</span>
                <h3 style={{ marginTop: '0.7rem' }}>Practical Learning &amp; Building</h3>
                <p>
                  Encourage KSHS students to explore software, engineering, programming, and digital
                  safety through curiosity, teamwork, and hands-on experimentation.
                </p>
              </article>
              <article className="card">
                <span className="tag">Vision</span>
                <h3 style={{ marginTop: '0.7rem' }}>A Collaborative Tech Community</h3>
                <p>
                  Foster an inclusive, forward-looking student community that nurtures problem
                  solvers, ethical technologists, and lifelong learners.
                </p>
              </article>
              <article className="card">
                <span className="tag">Objectives</span>
                <h3 style={{ marginTop: '0.7rem' }}>Grow, Share &amp; Innovate</h3>
                <p>
                  Share reliable learning resources, encourage cybersecurity awareness, explore
                  engineering concepts, and support student-driven ideas from concept to practice.
                </p>
              </article>
            </div>

            <div className="grid-2">
              <article className="card">
                <span className="tag tag-ok">Core Values</span>
                <h3 style={{ marginTop: '0.7rem' }}>What Guides Our Community</h3>
                <ul className="clean-list" style={{ marginTop: '0.5rem' }}>
                  <li>
                    <strong>Curiosity:</strong> Asking thoughtful questions and learning continuously.
                  </li>
                  <li>
                    <strong>Collaboration:</strong> Sharing knowledge openly and supporting peers at
                    every skill level.
                  </li>
                  <li>
                    <strong>Integrity &amp; Safety:</strong> Practicing honesty, respect, privacy, and
                    responsible use of technology.
                  </li>
                  <li>
                    <strong>Creativity:</strong> Applying structured thinking to build practical,
                    thoughtful solutions.
                  </li>
                </ul>
              </article>

              <article className="card">
                <div className="card-kshs-row">
                  <img
                    src={ASSETS.kshsLogo}
                    alt="Kallamino Special High School Official Logo"
                    className="kshs-crest"
                  />
                  <div>
                    <span className="tag">Our Institution</span>
                    <h3 style={{ marginTop: '0.6rem' }}>Kallamino Special High School (KSHS)</h3>
                    <p style={{ fontSize: '0.92rem' }}>
                      Founded on December 6, 1997 by the Tigray Development Association (TDA), KSHS
                      is a full-scholarship residential secondary school in Mekelle, Tigray. It is
                      home to the Kallamino STEM Center (est. 2011), featuring hands-on labs in
                      Optics, Mechanics, Electronics &amp; Electrical Engineering, and IT — guided by
                      the motto <em>“Inside every child is a scientist.”</em>
                    </p>
                    <a
                      href={CLUB_LINKS.kshs}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      Visit kshs.academy →
                    </a>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* What We Do */}
        <section className="section" id="what-we-do">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">What We Do</div>
              <h2>Core Areas of Interest</h2>
              <p>
                SWEPT brings students together around five interconnected pillars of modern
                technology. Select an area below to explore what we focus on.
              </p>
            </div>

            <div className="area-tabs" role="tablist" aria-label="SWEPT areas of interest">
              {FOCUS_AREAS.map((area) => {
                const isActive = area.id === activeArea.id;
                return (
                  <button
                    key={area.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`area-tab${isActive ? ' active' : ''}`}
                    onClick={() => setActiveAreaId(area.id)}
                  >
                    {area.tabLabel}
                  </button>
                );
              })}
            </div>

            <div className="area-panel" role="tabpanel" key={activeArea.id}>
              <div className="area-hero">
                <div>
                  <span
                    className={`tag${
                      activeArea.tagVariant === 'ok'
                        ? ' tag-ok'
                        : activeArea.tagVariant === 'warn'
                          ? ' tag-warn'
                          : ''
                    }`}
                  >
                    {activeArea.tag}
                  </span>
                  <h3>{activeArea.title}</h3>
                  <p style={{ maxWidth: '68ch', marginBottom: 0 }}>{activeArea.summary}</p>
                </div>
                <a href="#resources" className="btn btn-secondary btn-sm">
                  Browse Resources
                </a>
              </div>

              <div className="grid-3">
                {activeArea.highlights.map((item) => (
                  <article className="card" key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </article>
                ))}
              </div>

              {activeArea.folderTree ? (
                <div className="grid-2" style={{ marginTop: '1.5rem' }}>
                  <div className="card">
                    <h3>{activeArea.detailsTitle}</h3>
                    <pre className="folder-tree">{activeArea.folderTree}</pre>
                  </div>
                  <div className="card">
                    <h3>Sharing &amp; Study Practices</h3>
                    <ul className="clean-list">
                      {activeArea.detailsList.map((entry) => (
                        <li key={entry}>{entry}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="card" style={{ marginTop: '1.5rem' }}>
                  <h3>{activeArea.detailsTitle}</h3>
                  <ul className="clean-list">
                    {activeArea.detailsList.map((entry) => (
                      <li key={entry}>{entry}</li>
                    ))}
                  </ul>
                </div>
              )}

              {activeArea.id === 'cybersecurity' && <CyberAwarenessLabs />}
            </div>
          </div>
        </section>

        {/* Projects & Activities */}
        <section className="section section-alt" id="projects">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">Projects &amp; Activities</div>
              <h2>Planned Initiatives &amp; Active Learning Resources</h2>
              <p>
                As a growing student-led club, we are open about what is planned versus what is
                already live on this site. Below is our current roadmap of activities—no fabricated
                awards or unverified completed projects.
              </p>
            </div>

            <div className="grid-3">
              {PROJECTS_AND_ACTIVITIES.map((item) => (
                <article className="card" key={item.title}>
                  <span className={`tag${item.status === 'Active Resource' ? ' tag-ok' : ' tag-warn'}`}>
                    {item.status}
                  </span>
                  <h3 style={{ marginTop: '0.7rem' }}>{item.title}</h3>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.45rem' }}>
                    {item.category}
                  </p>
                  <p style={{ fontSize: '0.92rem' }}>{item.description}</p>
                </article>
              ))}
            </div>

            <div className="notice" style={{ marginTop: '1.5rem' }}>
              <strong>Try the Live Awareness Labs:</strong> Visit the{' '}
              <a
                href="#what-we-do"
                onClick={() => setActiveAreaId('cybersecurity')}
              >
                Cybersecurity tab under What We Do
              </a>{' '}
              to test sample passphrases in the client-side Strength Checker or practice with the
              Phishing Spotter Challenge.
            </div>
          </div>
        </section>

        {/* Digital Hub */}
        <section className="section" id="office">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">Connected Platforms</div>
              <h2>Digital Hub</h2>
              <p>
                Quick links connecting SWEPT’s community communication channels and the official
                Kallamino Special High School website.
              </p>
            </div>

            <div className="grid-2">
              {DIGITAL_HUB_PLATFORMS.map((platform) => (
                <article className="card" key={platform.title}>
                  <span
                    className={`tag${
                      platform.badgeVariant === 'ok'
                        ? ' tag-ok'
                        : platform.badgeVariant === 'warn'
                          ? ' tag-warn'
                          : ''
                    }`}
                  >
                    {platform.badge}
                  </span>
                  {platform.logo ? (
                    <div className="card-header-with-logo" style={{ marginTop: '0.7rem' }}>
                      <img src={platform.logo} alt={`${platform.title} logo`} />
                      <h3 style={{ margin: 0 }}>{platform.title}</h3>
                    </div>
                  ) : (
                    <h3 style={{ marginTop: '0.65rem' }}>{platform.title}</h3>
                  )}
                  <p>{platform.description}</p>
                  <a
                    href={platform.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    {platform.ctaLabel}
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Learning Resources */}
        <section className="section section-alt" id="resources">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">Learning Resources</div>
              <h2>Curated Free Guides &amp; Documentation</h2>
              <p>
                Official, free-to-access learning platforms and documentation organized across our
                core areas of interest.
              </p>
            </div>

            <div className="grid-3">
              {RESOURCE_CATEGORIES.map((category) => (
                <article className="card" key={category.title}>
                  <h3>{category.title}</h3>
                  <p style={{ fontSize: '0.88rem', marginBottom: '0.85rem' }}>{category.summary}</p>
                  <ul className="clean-list" style={{ fontSize: '0.88rem' }}>
                    {category.links.map((link) => (
                      <li key={link.href}>
                        <a href={link.href} target="_blank" rel="noopener noreferrer">
                          {link.label} →
                        </a>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Privacy & Security */}
        <section className="section" id="privacy-security">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">Digital Safety &amp; Privacy</div>
              <h2>Privacy &amp; Security Policy</h2>
              <p>
                How SWEPT approaches member safety, shared cloud files, and basic privacy across our
                website and connected platforms.
              </p>
            </div>

            <div className="policy-grid">
              <article className="card">
                <h3>Cloud Platform Basics</h3>
                <ul className="clean-list">
                  <li>
                    <strong>Ownership:</strong> Creators retain ownership of content they share on
                    Google Drive and Google Docs; always review platform terms before uploading.
                  </li>
                  <li>
                    <strong>Acceptable Use:</strong> Keep shared spaces free of malware, phishing
                    links, copyright violations, spam, or disrespectful behavior.
                  </li>
                  <li>
                    <strong>Account Security:</strong> Use accurate recovery details and turn on
                    2-Step Verification on accounts that manage club resources.
                  </li>
                  <li>
                    <strong>Authentication &amp; Analytics:</strong> Access to this portal is
                    protected by Firebase Authentication (Google Sign-In and Phone SMS). Minimal
                    profile details are kept private to each signed-in account, and Firebase
                    Analytics measures general usage. The interactive password checker runs strictly
                    in your browser and never transmits or stores entered text.
                  </li>
                </ul>
              </article>

              <article className="card">
                <h3>SWEPT Digital Safety Guidelines</h3>
                <ul className="clean-list">
                  <li>
                    <strong>Least Privilege:</strong> Grant <em>Editor</em> access only when needed
                    and share general learning resources as <em>Viewer</em>.
                  </li>
                  <li>
                    <strong>No Public Secrets:</strong> Never upload passwords, OTP codes, ID scans,
                    or private contact lists into shared folders or public channels.
                  </li>
                  <li>
                    <strong>Shared Device Hygiene:</strong> Sign out of personal accounts and close
                    private tabs after using shared school computers.
                  </li>
                  <li>
                    <strong>Continuity:</strong> Keep trusted club organizers informed so shared
                    resources remain accessible to future student generations.
                  </li>
                </ul>
              </article>
            </div>

            <div className="notice" style={{ marginTop: '1.35rem' }}>
              <strong>Note:</strong> These guidelines outline our club’s general digital safety
              practices and are not legal advice. For official Google policies, review{' '}
              <a href={CLUB_LINKS.googleTerms} target="_blank" rel="noopener noreferrer">
                policies.google.com/terms
              </a>{' '}
              and{' '}
              <a href={CLUB_LINKS.googlePrivacy} target="_blank" rel="noopener noreferrer">
                policies.google.com/privacy
              </a>
              .
            </div>
          </div>
        </section>

        {/* Contact */}
        <section className="section section-alt" id="contact">
          <div className="container">
            <div className="grid-2" style={{ alignItems: 'start' }}>
              <div>
                <div className="section-kicker">Contact &amp; Community</div>
                <h2 style={{ fontSize: 'clamp(1.6rem,2.6vw,2.1rem)' }}>Connect with SWEPT</h2>
                <p>
                  Interested in exploring software, engineering, programming, cybersecurity, and
                  technology with fellow students at Kallamino Special High School?
                </p>

                <div className="card" style={{ marginBottom: '1rem' }}>
                  <span className="tag tag-ok">Open to Curious Minds</span>
                  <h3 style={{ marginTop: '0.55rem' }}>Join Our Community Channels</h3>
                  <p style={{ fontSize: '0.9rem', marginBottom: '0.9rem' }}>
                    Connect directly through our active groups for announcements, discussions, and
                    shared learning resources.
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                    <a
                      href={CLUB_LINKS.whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      WhatsApp
                    </a>
                    <a
                      href={CLUB_LINKS.telegram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      Telegram
                    </a>
                    <a
                      href={CLUB_LINKS.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      Facebook
                    </a>
                  </div>
                </div>

                <div className="card">
                  <p style={{ marginBottom: '0.45rem' }}>
                    <strong>Campus:</strong> Kallamino Special High School, Mekelle, Tigray,
                    Ethiopia
                  </p>
                  <p style={{ marginBottom: '0.45rem' }}>
                    <strong>Club Email:</strong>{' '}
                    <a href={`mailto:${CLUB_LINKS.clubEmail}`}>
                      <code>{CLUB_LINKS.clubEmail}</code>
                    </a>
                  </p>
                  <p style={{ marginBottom: '0.45rem' }}>
                    <strong>School Email:</strong>{' '}
                    <a href={`mailto:${CLUB_LINKS.kshsEmail}`}>
                      <code>{CLUB_LINKS.kshsEmail}</code>
                    </a>
                  </p>
                  <p style={{ marginBottom: 0 }}>
                    <strong>School Website:</strong>{' '}
                    <a href={CLUB_LINKS.kshs} target="_blank" rel="noopener noreferrer">
                      https://kshs.academy
                    </a>
                  </p>
                </div>
              </div>

              <div className="card">
                <h3>Inquiry Form (Preview Only)</h3>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  Preview form only — validates your input locally in the browser and does{' '}
                  <strong>not</strong> send messages. To reach SWEPT directly, email{' '}
                  <a href={`mailto:${CLUB_LINKS.clubEmail}`}>{CLUB_LINKS.clubEmail}</a> or use one
                  of the community links.
                </p>
                <form className="form-grid" id="contact-form" onSubmit={handleContactSubmit}>
                  <div className="field">
                    <label htmlFor="c-name">Full Name</label>
                    <input
                      className="input"
                      id="c-name"
                      type="text"
                      placeholder="Your name"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="c-email">Email or Handle</label>
                    <input
                      className="input"
                      id="c-email"
                      type="text"
                      placeholder="student@example.com"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="c-msg">Message</label>
                    <textarea
                      className="textarea"
                      id="c-msg"
                      rows={4}
                      placeholder="How would you like to learn or collaborate with SWEPT?"
                      value={contactMsg}
                      onChange={(e) => setContactMsg(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" id="c-submit">
                    Validate Preview Form
                  </button>
                  {contactStatus && (
                    <div className={`feedback ${contactStatus.ok ? 'ok' : 'bad'}`}>
                      {contactStatus.text}
                    </div>
                  )}
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <a href="#home" className="brand" style={{ marginBottom: '0.8rem' }}>
                <img src={ASSETS.sweptLogo} alt="SWEPT Logo" />
                <div className="brand-text">
                  <span className="brand-name">SWEPT</span>
                  <span className="brand-sub">Software, Engineering, Programming &amp; Technology</span>
                </div>
              </a>
              <p style={{ fontSize: '0.88rem', maxWidth: '42ch' }}>
                A student-led technology club at Kallamino Special High School (KSHS), Mekelle,
                Tigray, Ethiopia.
              </p>
            </div>

            <div>
              <h4
                style={{
                  fontSize: '0.88rem',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: 'var(--text-muted)',
                }}
              >
                Navigation
              </h4>
              <ul className="footer-links">
                <li>
                  <a href="#home">Home</a>
                </li>
                <li>
                  <a href="#about">About</a>
                </li>
                <li>
                  <a href="#what-we-do">What We Do</a>
                </li>
                <li>
                  <a href="#projects">Projects &amp; Activities</a>
                </li>
                <li>
                  <a href="#office">Digital Hub</a>
                </li>
                <li>
                  <a href="#resources">Resources</a>
                </li>
                <li>
                  <a href="#privacy-security">Privacy &amp; Security</a>
                </li>
              </ul>
            </div>

            <div>
              <h4
                style={{
                  fontSize: '0.88rem',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: 'var(--text-muted)',
                }}
              >
                Official Links
              </h4>
              <ul className="footer-links">
                <li>
                  <a href={CLUB_LINKS.kshs} target="_blank" rel="noopener noreferrer">
                    KSHS Website
                  </a>
                </li>
                <li>
                  <a href={CLUB_LINKS.whatsapp} target="_blank" rel="noopener noreferrer">
                    WhatsApp Group
                  </a>
                </li>
                <li>
                  <a href={CLUB_LINKS.telegram} target="_blank" rel="noopener noreferrer">
                    Telegram Group
                  </a>
                </li>
                <li>
                  <a href={CLUB_LINKS.facebook} target="_blank" rel="noopener noreferrer">
                    Facebook Group
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© 2026 SWEPT — Kallamino Special High School. Student-led technology club.</span>
            <span>
              <a href="#privacy-security" style={{ color: 'var(--text-muted)' }}>
                Privacy &amp; Security
              </a>{' '}
              • Learn • Innovate • Build
            </span>
          </div>
        </div>
      </footer>

      <ProfileModal
        user={user}
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        onLogout={handleLogout}
        onProfileUpdated={(updated) => {
          setProfile(updated);
          setNavAvatarFailed(false);
        }}
      />
    </>
  );
}
