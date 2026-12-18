import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase.js";
import { ArrowRight, Menu, X, Search, MapPin, Clock3, IndianRupee, HandHeart, Palette, ShieldCheck, Mail } from "lucide-react";

const sampleWork = [
  { id: 1, title: "Paisley motif Sozni embroidery", area: "Ganderbal", wage: "₹1,200", deadline: "10 days", detail: "Traditional paisley pattern on a pashmina piece. Experience with fine Sozni work preferred.", tag: "Sample listing" },
  { id: 2, title: "Floral border embroidery", area: "Ganderbal", wage: "₹850", deadline: "7 days", detail: "Floral border design requiring careful, detailed hand embroidery.", tag: "Sample listing" },
  { id: 3, title: "Classic kani-inspired motif", area: "Ganderbal", wage: "₹1,500", deadline: "14 days", detail: "A detailed motif for a traditional Kashmiri textile piece.", tag: "Sample listing" }
];

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [role, setRole] = useState("Artisan");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const listings = useMemo(() => sampleWork.filter(item => (item.title + item.area + item.detail).toLowerCase().includes(search.toLowerCase())), [search]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const loadProfile = async user => {
      if (!user) { if (active) setProfile(null); return; }
      const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (!active) return;
      if (error) setAuthError(error.message);
      setProfile(data || null);
      setFullName(data?.full_name || user.user_metadata?.full_name || "");
      setPhone(data?.phone || "");
    };
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      if (data.session?.user) { setRoleOpen(true); loadProfile(data.session.user); }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) { setRoleOpen(true); setTimeout(() => loadProfile(nextSession.user), 0); }
      else setProfile(null);
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  const signInWithGoogle = async () => {
    if (!supabase) { setAuthError("Supabase is not configured. Check the two Cloudflare environment variables."); return; }
    setAuthLoading(true); setAuthError("");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });
    if (error) { setAuthError(error.message); setAuthLoading(false); }
  };

  const saveProfile = async event => {
    event.preventDefault();
    if (!session?.user || !supabase) return;
    setProfileLoading(true); setAuthError("");
    const { data, error } = await supabase.from("profiles").insert({ id: session.user.id, full_name: fullName.trim(), phone: phone.trim() || null, role }).select().single();
    if (error) setAuthError(error.message); else { setProfile(data); setRoleOpen(false); setNotice("Your Kashmiina profile has been created."); }
    setProfileLoading(false);
  };

  const signOut = async () => { if (supabase) await supabase.auth.signOut(); setSession(null); setProfile(null); setRoleOpen(false); };

  const closeMenu = () => setMenuOpen(false);
  const chooseRole = value => {
    setRole(value);
    setRoleOpen(false);
    setNotice("");
  };

  return <div>
    <header className="header">
      <a className="brand" href="#home" onClick={closeMenu}><span className="brand-mark">K</span><span>KASHMIINA<small>CRAFT • CULTURE • CONNECTION</small></span></a>
      <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen ? <X/> : <Menu/>}</button>
      <nav className={menuOpen ? "nav open" : "nav"}>
        <a href="#about" onClick={closeMenu}>About</a><a href="#how" onClick={closeMenu}>How it works</a><a href="#work" onClick={closeMenu}>Explore work</a><a href="#founder" onClick={closeMenu}>Founder</a>
        <button className="nav-cta" onClick={() => {setRoleOpen(true); closeMenu();}}>{session ? "My account" : "Get started"} <ArrowRight size={16}/></button>
      </nav>
    </header>

    <main id="home">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">ROOTED IN KASHMIR · MADE FOR THE WORLD</span>
          <h1>Every thread has a story.<br/><em>Let the world</em> discover it.</h1>
          <p>Kashmiina brings together the people behind Kashmir's beautiful Sozni embroidery — connecting Artisans with skilled Sozankaars through one simple platform.</p>
          <div className="hero-actions"><button className="primary" onClick={() => setRoleOpen(true)}>{session ? "My account" : "Join Kashmiina"} <ArrowRight size={17}/></button><a className="text-link" href="#how">Discover how it works</a></div>
          <div className="hero-note"><MapPin size={16}/> Starting in Ganderbal, Kashmir</div>
        </div>
        <div className="hero-art">
          <div className="art-frame"><div className="art-top">THE ART OF SOZNI</div><div className="motif">✿</div><div className="art-caption">Handcrafted in Kashmir<br/><strong>Tradition in every stitch</strong></div></div>
          <span className="floating-note">A living heritage<br/><b>Since generations</b></span>
        </div>
      </section>

      <section className="trust-strip"><span>CELEBRATING KASHMIRI CRAFT</span><span>CONNECTING LOCAL TALENT</span><span>BUILDING A DIGITAL FUTURE</span></section>

      <section className="section about" id="about">
        <div className="section-kicker">OUR PURPOSE</div><h2>Keeping tradition alive.<br/><em>Creating new possibilities.</em></h2>
        <p className="section-lead">Kashmiina is a digital platform being built to make it easier for Artisans and Sozankaars to find each other, coordinate Sozni work, and preserve the craft for future generations.</p>
        <div className="values"><article><span className="value-icon"><HandHeart/></span><h3>People first</h3><p>Making connections between the people who bring each piece of Sozni to life.</p></article><article><span className="value-icon"><Palette/></span><h3>Craft with pride</h3><p>Giving Kashmiri craftsmanship a place to be seen and appreciated.</p></article><article><span className="value-icon"><ShieldCheck/></span><h3>Clear coordination</h3><p>Helping both sides understand work details, agreed wages and progress.</p></article></div>
      </section>

      <section className="how-section" id="how"><div className="section"><div className="section-kicker">SIMPLE BY DESIGN</div><h2>How Kashmiina <em>works</em></h2><p className="section-lead">Two roles. One shared goal: bringing beautiful Sozni work to life.</p>
        <div className="steps"><article><span>01</span><h3>Artisan posts work</h3><p>The Artisan shares the Sozni work details, photos, wage and expected deadline.</p></article><article><span>02</span><h3>Sozankaar requests</h3><p>Interested Sozankaars can review the details and request the assignment.</p></article><article><span>03</span><h3>Artisan accepts</h3><p>The Artisan reviews requests and chooses a Sozankaar for the work.</p></article><article><span>04</span><h3>Work is completed</h3><p>The Sozankaar completes the embroidery and returns it to the Artisan.</p></article></div>
      </div></section>

      <section className="section work-section" id="work"><div className="work-heading"><div><div className="section-kicker">A FIRST LOOK</div><h2>Explore the <em>workplace</em></h2><p className="section-lead">A preview of the kind of Sozni assignments that can appear on Kashmiina.</p></div><span className="demo-label">DEMO LISTINGS</span></div>
        <div className="searchbox"><Search size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search sample work..." aria-label="Search sample work"/></div>
        <div className="listing-grid">{listings.map(item => <article className="listing" key={item.id}><div className="listing-image"><span>SOZNI • KASHMIR</span><div className="mini-motif">✿</div></div><div className="listing-body"><span className="sample-tag">{item.tag}</span><h3>{item.title}</h3><p>{item.detail}</p><div className="listing-meta"><span><MapPin size={14}/>{item.area}</span><span><Clock3 size={14}/>{item.deadline}</span></div><div className="listing-bottom"><strong><IndianRupee size={16}/>{item.wage.replace("₹","")}</strong><button onClick={() => setNotice("These are sample listings only. Real assignment requests will be enabled after account and database setup.")}>View details <ArrowRight size={15}/></button></div></div></article>)}</div>
        {listings.length === 0 && <p className="empty">No sample listings match that search.</p>}
        <p className="demo-note">These are illustrative examples, not real or available assignments.</p>
      </section>

      <section className="founder-section" id="founder"><div className="founder-card"><div className="founder-mark">K</div><div><div className="section-kicker">THE IDEA BEHIND KASHMIINA</div><h2>Built with a love for <em>Kashmir.</em></h2><p>Kashmiina was founded by <strong>Taha Showket</strong> with a simple ambition: help Kashmiri craftsmanship reach more people while creating better connections for the people who keep these traditions alive.</p><span className="founder-sign">Taha Showket <small>Founder, Kashmiina</small></span></div></div></section>

      <section className="closing"><div className="section-kicker">OUR JOURNEY STARTS HERE</div><h2>Let's carry the craft <em>forward.</em></h2><p>Join the early Kashmiina community as we build a digital home for Sozni craftsmanship.</p><button className="light-button" onClick={() => setRoleOpen(true)}>Get started <ArrowRight size={17}/></button><small>Initial launch area: Ganderbal, Jammu & Kashmir</small></section>
    </main>

    <footer><a className="brand footer-brand" href="#home"><span className="brand-mark">K</span><span>KASHMIINA<small>DIGITIZING THE THREADS OF KASHMIR</small></span></a><div className="footer-links"><a href="#about">About</a><a href="#how">How it works</a><a href="mailto:hello@kashmiina.example"><Mail size={14}/> Contact</a></div><p>© {new Date().getFullYear()} Kashmiina. A project celebrating Kashmiri craftsmanship.</p><p className="footer-disclaimer">Google sign-in is enabled for account access. Assignment, payment and delivery features are still in development.</p></footer>

    {roleOpen && <div className="modal-backdrop" onClick={() => setRoleOpen(false)}><div className="modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setRoleOpen(false)} aria-label="Close"><X/></button><div className="section-kicker">WELCOME TO KASHMIINA</div>
      {session && profile ? <><h2>Welcome to Kashmiina</h2><p>Signed in as {session.user.email}</p><p><b>{profile.full_name}</b><br/>{profile.role}{profile.phone ? " • " + profile.phone : ""}</p><button className="primary" onClick={signOut}>Sign out</button></> : session && !profile ? <><h2>Complete your profile</h2><p>Choose your role carefully. Your account role is fixed after registration.</p><form onSubmit={saveProfile}><label>Full name</label><input required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your full name"/><label>Phone number (optional)</label><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Your phone number"/><label>Your role</label><select value={role} onChange={e => setRole(e.target.value)}><option>Artisan</option><option>Sozankaar</option></select><button className="primary" type="submit" disabled={profileLoading}>{profileLoading ? "Saving..." : "Create profile"}</button></form></> : <><h2>Sign in to Kashmiina</h2><p>Use your Google account to continue. You can then create your Artisan or Sozankaar profile.</p><button className="primary" onClick={signInWithGoogle} disabled={authLoading}>{authLoading ? "Connecting..." : "Continue with Google"} <ArrowRight size={17}/></button><small className="modal-foot">Choose one role when creating your profile. Sign-in does not yet enable assignment, payment or delivery features.</small></>}
      {authError && <p role="alert" style={{color:"#a33",fontSize:"12px",marginTop:"14px"}}>{authError}</p>}
    </div></div>}
  </div>;
}