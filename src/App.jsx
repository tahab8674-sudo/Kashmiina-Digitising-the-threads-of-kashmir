import { useCallback, useEffect, useState } from "react";
import { supabase, supabaseReady } from "./lib/supabase.js";

const money = value => "₹" + Number(value || 0).toLocaleString("en-IN");
const dateText = value => value ? new Date(value).toLocaleDateString("en-IN") : "Flexible";

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showAccount, setShowAccount] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("Artisan");
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [wage, setWage] = useState("");
  const [deadline, setDeadline] = useState("");
  const [area, setArea] = useState("Ganderbal");

  const loadUserData = useCallback(async user => {
    if (!user || !supabase) { setProfile(null); setAssignments([]); setRequests([]); return; }
    const profileResult = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
    if (profileResult.error) throw profileResult.error;
    setProfile(profileResult.data || null);
    setFullName(profileResult.data?.full_name || user.user_metadata?.full_name || user.email || "");
    setPhone(profileResult.data?.phone || "");
    if (!profileResult.data) return;
    const assignmentResult = profileResult.data.role === "Artisan"
      ? await supabase.from("assignments").select("*").eq("artisan_id", user.id).order("created_at", { ascending: false })
      : await supabase.from("assignments").select("*").eq("status", "Published").order("created_at", { ascending: false });
    if (assignmentResult.error) throw assignmentResult.error;
    setAssignments(assignmentResult.data || []);
    const requestResult = profileResult.data.role === "Artisan"
      ? await supabase.from("assignment_requests").select("*, assignments(title)").eq("artisan_id", user.id).order("created_at", { ascending: false })
      : await supabase.from("assignment_requests").select("*, assignments(title)").eq("sozankaar_id", user.id).order("created_at", { ascending: false });
    if (requestResult.error) throw requestResult.error;
    setRequests(requestResult.data || []);
  }, []);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let alive = true;
    const start = async () => {
      try {
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (!alive) return;
        setSession(data.session);
        if (data.session?.user) await loadUserData(data.session.user);
      } catch (e) { if (alive) setError(e.message || "Could not load your account."); }
      finally { if (alive) setLoading(false); }
    };
    start();
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!alive) return;
      setSession(nextSession);
      if (!nextSession) { setProfile(null); setAssignments([]); setRequests([]); setLoading(false); }
      else Promise.resolve().then(() => loadUserData(nextSession.user)).catch(e => alive && setError(e.message || "Could not load profile."));
    });
    return () => { alive = false; authListener.subscription.unsubscribe(); };
  }, [loadUserData]);

  const signIn = async () => {
    if (!supabase) return setError("Supabase is not connected. Check the two VITE_ environment variables in Cloudflare.");
    setBusy(true); setError("");
    const { error: authError } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });
    if (authError) { setError(authError.message); setBusy(false); }
  };

  const saveProfile = async event => {
    event.preventDefault();
    if (!session?.user || !supabase) return;
    setBusy(true); setError("");
    const { data, error: saveError } = await supabase.from("profiles").insert({
      id: session.user.id, full_name: fullName.trim(), phone: phone.trim() || null, role
    }).select().single();
    if (saveError) setError(saveError.message);
    else { setProfile(data); setShowAccount(false); setMessage("Your profile is ready."); await loadUserData(session.user); }
    setBusy(false);
  };

  const createAssignment = async event => {
    event.preventDefault();
    if (!session?.user || profile?.role !== "Artisan") return;
    setBusy(true); setError(""); setMessage("");
    const { error: insertError } = await supabase.from("assignments").insert({
      artisan_id: session.user.id, title: title.trim(), description: description.trim(),
      wage: Number(wage), deadline: deadline || null, area, status: "Published"
    });
    if (insertError) setError(insertError.message);
    else { setTitle(""); setDescription(""); setWage(""); setDeadline(""); setShowCreate(false); setMessage("Your assignment is published."); await loadUserData(session.user); }
    setBusy(false);
  };

  const requestAssignment = async assignment => {
    if (!session?.user) return;
    setBusy(true); setError(""); setMessage("");
    const { error: requestError } = await supabase.from("assignment_requests").insert({
      assignment_id: assignment.id, artisan_id: assignment.artisan_id, sozankaar_id: session.user.id, status: "Pending"
    });
    if (requestError) setError(requestError.message);
    else { setMessage("Your request has been sent."); await loadUserData(session.user); }
    setBusy(false);
  };

  const updateRequest = async (request, status) => {
    setBusy(true); setError(""); setMessage("");
    const { error: updateError } = await supabase.from("assignment_requests").update({ status }).eq("id", request.id);
    if (updateError) setError(updateError.message);
    else { setMessage("Request updated."); await loadUserData(session.user); }
    setBusy(false);
  };

  const signOut = async () => { await supabase?.auth.signOut(); setShowAccount(false); };

  return <div className="site">
    <header className="topbar">
      <a className="brand" href="#top"><span className="brand-icon">K</span><span>KASHMIINA<small>DIGITIZING THE THREADS OF KASHMIR</small></span></a>
      <nav><a href="#about">Our purpose</a><a href="#how">How it works</a><a href="#work">Explore work</a></nav>
      <button className="button button-dark" onClick={() => session ? setShowAccount(true) : signIn()}>{session ? "My account" : "Sign in"}</button>
    </header>

    <main id="top">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">KASHMIRI CRAFT · LOCAL CONNECTION · NEW OPPORTUNITY</span>
          <h1>Every thread carries a story.<br/><i>Let it travel further.</i></h1>
          <p>Kashmiina connects Artisans who have Sozni work with skilled Sozankaars who bring each piece to life — starting in Ganderbal.</p>
          <div className="hero-actions"><button className="button button-gold" onClick={() => session ? setShowAccount(true) : signIn()}>Join Kashmiina <span>↗</span></button><a href="#how" className="underlink">Discover how it works</a></div>
          <div className="launch-note">⌖ &nbsp; Launching in Ganderbal, Jammu & Kashmir</div>
        </div>
        <div className="hero-art"><div className="fabric"><span className="fabric-label">THE ART OF SOZNI</span><div className="flower">✿</div><span className="fabric-caption">A heritage stitched by hand</span></div><div className="floating-card">CRAFTED IN KASHMIR<br/><b>Made to be cherished</b></div></div>
      </section>

      <section className="ticker"><span>CELEBRATING KASHMIRI CRAFT</span><span>CONNECTING LOCAL TALENT</span><span>BUILDING A DIGITAL FUTURE</span></section>
      <section className="section intro" id="about"><span className="eyebrow">OUR PURPOSE</span><h2>Tradition deserves <i>new opportunities.</i></h2><p className="lead">Kashmiina is being built to make Sozni work easier to discover, coordinate and complete — while keeping the people behind the craft at the centre.</p><div className="three"><article><b>01</b><h3>People first</h3><p>Helping Artisans and Sozankaars connect directly and clearly.</p></article><article><b>02</b><h3>Respect the craft</h3><p>Making the skill and effort behind Kashmiri embroidery more visible.</p></article><article><b>03</b><h3>Clear agreements</h3><p>Keeping work details, wages and progress visible to both sides.</p></article></div></section>

      <section className="how" id="how"><div className="section"><span className="eyebrow">A SIMPLE WORKFLOW</span><h2>Two roles. <i>One shared craft.</i></h2><div className="steps"><article><b>01</b><h3>Artisan posts work</h3><p>Shares the design, details, agreed wage and deadline.</p></article><article><b>02</b><h3>Sozankaar requests</h3><p>Reviews available work and sends a request.</p></article><article><b>03</b><h3>Artisan chooses</h3><p>Reviews requests and accepts a suitable Sozankaar.</p></article><article><b>04</b><h3>Work is completed</h3><p>Both sides coordinate handover and completion.</p></article></div></div></section>

      <section className="section work" id="work">
        <div className="section-head"><div><span className="eyebrow">KASHMIINA WORKSPACE</span><h2>{profile ? "Your " + (profile.role === "Artisan" ? "assignments" : "available work") : "Explore Sozni work"}</h2><p className="lead">{profile ? "Work connected to your Kashmiina account." : "Sign in to see live assignments and request work."}</p></div>
        {profile?.role === "Artisan" && <button className="button button-dark" onClick={() => setShowCreate(!showCreate)}>＋ Post an assignment</button>}
      </div>
      {showCreate && <form className="create-form" onSubmit={createAssignment}><h3>New Sozni assignment</h3><label>Work title<input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Floral border embroidery"/></label><label>Work details<textarea required rows="3" value={description} onChange={e=>setDescription(e.target.value)} placeholder="Describe the design, material and work required."/></label><div className="form-row"><label>Agreed wage (₹)<input required min="1" type="number" value={wage} onChange={e=>setWage(e.target.value)}/></label><label>Deadline<input type="date" value={deadline} onChange={e=>setDeadline(e.target.value)}/></label><label>Area<select value={area} onChange={e=>setArea(e.target.value)}><option>Ganderbal</option><option>Srinagar</option></select></label></div><button className="button button-gold" disabled={busy}>{busy ? "Publishing…" : "Publish assignment"}</button></form>}
      {loading ? <p className="state">Loading Kashmiina…</p> : !session ? <div className="empty-state"><h3>Sign in to enter the workspace</h3><p>Use Google sign-in to create an Artisan or Sozankaar account.</p><button className="button button-dark" onClick={signIn}>Continue with Google</button></div> : !profile ? <div className="empty-state"><h3>Complete your profile</h3><p>Choose the role you will use on Kashmiina.</p><button className="button button-gold" onClick={() => setShowAccount(true)}>Set up my account</button></div> : assignments.length === 0 ? <div className="empty-state"><h3>No assignments yet</h3><p>{profile.role === "Artisan" ? "Post your first Sozni assignment when you are ready." : "New published assignments will appear here."}</p></div> : <div className="assignment-grid">{assignments.map(item=><article className="assignment" key={item.id}><span className="pill">{item.status}</span><h3>{item.title}</h3><p>{item.description}</p><div className="assignment-meta"><span>⌖ {item.area}</span><span>Deadline: {dateText(item.deadline)}</span></div><strong className="wage">{money(item.wage)}</strong>{profile.role === "Sozankaar" && <button className="button button-dark full" disabled={busy || requests.some(r=>r.assignment_id===item.id)} onClick={()=>requestAssignment(item)}>{requests.some(r=>r.assignment_id===item.id) ? "Request sent" : "Request this work"}</button>}</article>)}</div>}
      {profile && requests.length > 0 && <div className="requests"><h3>{profile.role === "Artisan" ? "Requests received" : "Your requests"}</h3>{requests.map(r=><div className="request-row" key={r.id}><span>{r.assignments?.title || "Sozni assignment"}</span><span className="pill">{r.status}</span>{profile.role === "Artisan" && r.status === "Pending" && <div><button onClick={()=>updateRequest(r,"Accepted")} disabled={busy}>Accept</button><button onClick={()=>updateRequest(r,"Rejected")} disabled={busy}>Decline</button></div>}</div>)}</div>}
    </section>

    <section className="founder"><div className="founder-mark">K</div><div><span className="eyebrow">THE IDEA BEHIND KASHMIINA</span><h2>Built with a love for <i>Kashmir.</i></h2><p>Kashmiina was founded by <b>Taha Showket</b> with the ambition of helping Kashmiri craftsmanship reach more people and creating better connections for the people who keep these traditions alive.</p><span className="signature">Taha Showket <small>Founder, Kashmiina</small></span></div></section>
    <section className="closing"><span className="eyebrow">OUR JOURNEY STARTS HERE</span><h2>Carry the craft <i>forward.</i></h2><p>Join the early Kashmiina community in Ganderbal.</p><button className="button button-gold" onClick={() => session ? setShowAccount(true) : signIn()}>Get started ↗</button></section>
    </main>

    <footer><a className="brand" href="#top"><span className="brand-icon">K</span><span>KASHMIINA<small>DIGITIZING THE THREADS OF KASHMIR</small></span></a><p>© {new Date().getFullYear()} Kashmiina. Celebrating Kashmiri craftsmanship.</p><small>Early platform version. Payments and managed delivery are not yet available.</small></footer>

    {(showAccount || (session && !profile && !loading)) && <div className="overlay" onClick={()=>setShowAccount(false)}><section className="dialog" onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setShowAccount(false)}>×</button>{!session ? <><span className="eyebrow">WELCOME TO KASHMIINA</span><h2>Sign in to continue</h2><p>Use your Google account to access the workspace.</p><button className="button button-dark full" onClick={signIn} disabled={busy}>{busy ? "Connecting…" : "Continue with Google"}</button></> : profile ? <><span className="eyebrow">YOUR ACCOUNT</span><h2>Hello, {profile.full_name}</h2><p>{session.user.email}</p><p><b>{profile.role}</b>{profile.phone ? " · " + profile.phone : ""}</p><button className="button button-dark full" onClick={signOut}>Sign out</button></> : <><span className="eyebrow">ONE LAST STEP</span><h2>Create your profile</h2><p>Your role is used to show the correct Kashmiina workspace.</p><form onSubmit={saveProfile}><label>Full name<input required value={fullName} onChange={e=>setFullName(e.target.value)} /></label><label>Phone number (optional)<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="For coordination only"/></label><label>Choose your role<select value={role} onChange={e=>setRole(e.target.value)}><option>Artisan</option><option>Sozankaar</option></select></label><button className="button button-gold full" disabled={busy}>{busy ? "Saving…" : "Create profile"}</button></form></>}{error && <p className="alert">{error}</p>}</section></div>}
    {error && !showAccount && <div className="notice error">{error}<button onClick={()=>setError("")}>×</button></div>}
    {message && <div className="notice">{message}<button onClick={()=>setMessage("")}>×</button></div>}
    {!supabaseReady && <div className="notice error">Supabase is not configured. Sign-in is unavailable until Cloudflare environment variables are set.</div>}
  </div>;
}
