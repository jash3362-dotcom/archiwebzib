import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowUpRight, Bell, BookOpen, BriefcaseBusiness, Check, ChevronDown, Compass,
  GraduationCap, Globe2, Handshake, Heart, Layers3, Menu, MessageCircle,
  Plus, Search, ShieldCheck, Sparkles, Users, X, CalendarDays, SlidersHorizontal,
  MapPin, Clock3, Bookmark, Send, CircleHelp, Network, Lightbulb, FileText
} from "lucide-react";
import "./styles.css";

type Section = "Overview" | "Discover" | "Thesis & Research" | "Exam Preparation" | "Skill Exchange" | "Career Exploration" | "My Connections";
type Kind = "Thesis" | "Exam prep" | "Skill exchange" | "Career" | "Research";
type Member = { id:number; name:string; initials:string; country:string; discipline:string; verified:boolean; bio:string; skills:string[]; interests:string[]; };
type Opportunity = { id:number; kind:Kind; title:string; description:string; host:string; country:string; discipline:string; tags:string[]; format:string; time:string; members:number; verified:boolean; };

const members: Member[] = [
  {id:1,name:"Maya R.",initials:"MR",country:"India",discipline:"Architecture",verified:true,bio:"Junior architect exploring BIM workflows, urban design and computational methods.",skills:["AutoCAD","SketchUp","Architectural drafting"],interests:["Urban mobility","Thesis research","BIM"]},
  {id:2,name:"Daniel K.",initials:"DK",country:"Germany",discipline:"Architecture",verified:true,bio:"BIM coordinator interested in helping early-career designers build practical workflows.",skills:["Revit","BIM coordination","Navisworks"],interests:["BIM","Digital construction","Mentoring"]},
  {id:3,name:"Amara O.",initials:"AO",country:"Nigeria",discipline:"Interior Design",verified:true,bio:"Visualisation artist and design researcher. Interested in collaborative learning.",skills:["3D visualisation","Lumion","Photoshop"],interests:["Design research","Visual storytelling"]},
  {id:4,name:"Lucas M.",initials:"LM",country:"Brazil",discipline:"Urban Planning",verified:false,bio:"GIS and urban research enthusiast working on equitable public spaces.",skills:["QGIS","GIS","Mapping"],interests:["Urban mobility","Research methods"]},
  {id:5,name:"Aisha S.",initials:"AS",country:"United Arab Emirates",discipline:"Civil Engineering",verified:true,bio:"Graduate researcher interested in sustainable materials and building performance.",skills:["Energy modelling","Research writing"],interests:["Sustainability","Building performance"]},
  {id:6,name:"Noah T.",initials:"NT",country:"Singapore",discipline:"Product Design",verified:true,bio:"Product designer learning service design and mentoring students on portfolios.",skills:["Figma","Prototyping","Design systems"],interests:["Career transition","Design thinking"]}
];

const opportunities: Opportunity[] = [
  {id:101,kind:"Thesis",title:"Urban mobility and the 15-minute neighbourhood",description:"Looking for architecture and planning students researching walkability, access and neighbourhood-scale mobility. Let's exchange case studies and methods.",host:"Maya R.",country:"India",discipline:"Architecture / Urban Planning",tags:["Thesis","Urban design","Case studies"],format:"Small group · Online",time:"Flexible",members:4,verified:true},
  {id:102,kind:"Exam prep",title:"GATE Architecture & Planning 2027 — peer study circle",description:"Weekly peer-led sessions for aptitude, building materials, structures and planning. Share practice questions and keep each other accountable.",host:"Arjun P.",country:"India",discipline:"Architecture",tags:["GATE AR","2027","Study group"],format:"Group · Online",time:"Weekends",members:8,verified:true},
  {id:103,kind:"Skill exchange",title:"Revit BIM foundations ↔ Photoshop post-production",description:"I can help with Revit modelling and documentation. Looking to improve architectural visualisation and presentation workflows.",host:"Daniel K.",country:"Germany",discipline:"Architecture",tags:["Revit","Photoshop","Reciprocal"],format:"1:1 · Online",time:"UTC+1 evenings",members:2,verified:true},
  {id:104,kind:"Career",title:"Exploring a move from BIM into urban planning",description:"A peer discussion for people questioning their current path, comparing transferable skills and learning what other fields actually involve.",host:"Lucas M.",country:"Brazil",discipline:"Urban Planning",tags:["Career change","BIM","Urban planning"],format:"Conversation · Online",time:"Flexible",members:3,verified:false},
  {id:105,kind:"Research",title:"Research methods: literature review and citations",description:"Let's compare literature review structures, research questions and responsible ways to manage references. Open to all disciplines.",host:"Aisha S.",country:"United Arab Emirates",discipline:"Interdisciplinary",tags:["Research","Writing","Methods"],format:"Peer circle · Online",time:"Twice monthly",members:5,verified:true},
  {id:106,kind:"Thesis",title:"Motorsport architecture and integrated campus design",description:"Connecting people interested in motorsport facilities, sports architecture, track planning and academy programmes.",host:"Maya R.",country:"India",discipline:"Architecture",tags:["Thesis","Sports architecture","Motorsport"],format:"Small group · Online",time:"Flexible",members:3,verified:true}
];

const sections: {name:Section; icon:any; group?:string}[] = [
  {name:"Overview",icon:Layers3},
  {name:"Discover",icon:Compass},
  {name:"Thesis & Research",icon:BookOpen,group:"Explore"},
  {name:"Exam Preparation",icon:GraduationCap},
  {name:"Skill Exchange",icon:Handshake},
  {name:"Career Exploration",icon:BriefcaseBusiness},
  {name:"My Connections",icon:Users,group:"Your space"}
];

const kindColor: Record<Kind,string> = {"Thesis":"mint","Exam prep":"gold","Skill exchange":"blue","Career":"lavender","Research":"peach"};

function App() {
  const [section,setSection] = useState<Section>("Overview");
  const [query,setQuery] = useState("");
  const [kind,setKind] = useState("All");
  const [country,setCountry] = useState("All countries");
  const [modal,setModal] = useState<"join"|"create"|"verification"|"detail"|null>(null);
  const [selected,setSelected] = useState<Opportunity|null>(null);
  const [joined,setJoined] = useState<number[]>([]);
  const [saved,setSaved] = useState<number[]>([]);
  const [requests,setRequests] = useState<number[]>([]);
  const [mobileNav,setMobileNav] = useState(false);
  const [notice,setNotice] = useState("Preview mode · Sample members and opportunities are illustrative, not real users.");
  const [showNotice,setShowNotice] = useState(true);
  const [created,setCreated] = useState<Opportunity[]>([]);
  const [profileName,setProfileName] = useState("");
  const [profileEmail,setProfileEmail] = useState("");
  const [profileDiscipline,setProfileDiscipline] = useState("Architecture");
  const [profileCountry,setProfileCountry] = useState("India");
  const [goal,setGoal] = useState("Find people to collaborate with");
  const [createTitle,setCreateTitle] = useState("");
  const [createDesc,setCreateDesc] = useState("");
  const [createKind,setCreateKind] = useState<Kind>("Thesis");

  const allOpportunities = [...opportunities,...created];
  const filtered = useMemo(()=>allOpportunities.filter(o=>{
    const text = `${o.title} ${o.description} ${o.host} ${o.country} ${o.discipline} ${o.tags.join(" ")}`.toLowerCase();
    const kindOk = kind==="All" || o.kind===kind;
    const countryOk = country==="All countries" || o.country===country;
    const sectionOk = section==="Thesis & Research" ? ["Thesis","Research"].includes(o.kind)
      : section==="Exam Preparation" ? o.kind==="Exam prep"
      : section==="Skill Exchange" ? o.kind==="Skill exchange"
      : section==="Career Exploration" ? o.kind==="Career"
      : true;
    return text.includes(query.toLowerCase()) && kindOk && countryOk && sectionOk;
  }),[allOpportunities,query,kind,country,section]);

  function notify(message:string){setNotice(message);setShowNotice(true);}
  function openDetail(o:Opportunity){setSelected(o);setModal("detail");}
  function requestConnection(id:number){
    setRequests(prev=>prev.includes(id)?prev:[...prev,id]);
    notify("Connection request saved in this preview. Live requests require backend setup.");
  }
  function toggleSave(id:number){setSaved(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);}
  function joinCircle(id:number){
    setJoined(prev=>prev.includes(id)?prev:[...prev,id]);
    notify("You joined this preview group. Sign-in and live group access will be enabled with backend integration.");
  }
  function createOpportunity(e:FormEvent){
    e.preventDefault();
    if(!createTitle.trim()||!createDesc.trim()) return;
    const item:Opportunity={id:Date.now(),kind:createKind,title:createTitle,description:createDesc,host:"You",country:profileCountry,discipline:profileDiscipline,tags:[createKind,"Community"],format:"Online",time:"To be agreed",members:1,verified:false};
    setCreated(prev=>[item,...prev]);setCreateTitle("");setCreateDesc("");setModal(null);setSection("Discover");notify("Your draft opportunity has been added to this local preview.");
  }
  function submitJoin(e:FormEvent){
    e.preventDefault();setModal(null);notify("Profile preview created. Connect authentication to create a real account.");
  }

  const heading = section==="Overview"?"Knowledge without borders.":section;
  const subtitle = section==="Overview"?"Find people to learn with, build with and move forward with — across disciplines and borders."
    :section==="Thesis & Research"?"Find research partners, thesis peers and interdisciplinary collaborators."
    :section==="Exam Preparation"?"Prepare together, share resources and stay accountable with peer study circles."
    :section==="Skill Exchange"?"Share what you know. Learn what you don't. Build skills without money changing hands."
    :section==="Career Exploration"?"Explore a new direction with people who understand the work and the possibilities."
    :section==="My Connections"?"Keep track of the people and collaborations you are building."
    :"Discover people and opportunities aligned with your interests.";

  return <div className="app">
    <aside className={`sidebar ${mobileNav?"show":""}`}>
      <div className="brand"><span className="brand-icon"><Network size={19}/></span><span>ARCHIWEBZIB<span className="brand-period">.</span></span></div>
      <div className="workspace-label">GLOBAL COMMUNITY</div>
      <nav className="side-nav">
        {sections.map((s,i)=>{const Icon=s.icon;return <div key={s.name}>
          {s.group&&<div className="nav-group-label">{s.group}</div>}
          <button className={`side-link ${section===s.name?"selected":""}`} onClick={()=>{setSection(s.name);setMobileNav(false);}}>
            <Icon size={17}/><span>{s.name}</span>{s.name==="My Connections"&&requests.length>0&&<b className="nav-count">{requests.length}</b>}
          </button>
        </div>})}
      </nav>
      <div className="sidebar-bottom">
        <div className="trust-card"><div className="trust-icon"><ShieldCheck size={17}/></div><strong>Trust comes first</strong><p>Email to join. Eligibility verification unlocks full collaboration.</p><button onClick={()=>setModal("verification")}>How verification works <ArrowUpRight size={13}/></button></div>
        <div className="side-profile"><div className="avatar avatar-self">G</div><div><strong>Guest preview</strong><small>Not signed in</small></div><ChevronDown size={15}/></div>
      </div>
    </aside>

    <main className="main">
      <header className="topbar">
        <button className="icon-btn mobile-toggle" onClick={()=>setMobileNav(!mobileNav)} aria-label="Toggle navigation"><Menu size={20}/></button>
        <div className="crumb"><span>Community</span><span className="crumb-slash">/</span><strong>{section}</strong></div>
        <div className="top-actions"><div className="global-pill"><Globe2 size={14}/> Global network</div><button className="icon-btn" onClick={()=>notify("Notifications will appear here after account and messaging setup.")} aria-label="Notifications"><Bell size={18}/></button><button className="button button-primary button-small" onClick={()=>setModal("join")}>Join free <ArrowUpRight size={14}/></button></div>
      </header>

      <div className="page">
        {section==="Overview"&&<section className="hero">
          <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot"/> A GLOBAL KNOWLEDGE NETWORK</div><h1>Knowledge without<br/><em>borders.</em></h1><p>Find people to learn with, build with and move forward with — across disciplines and borders. No fees. No gatekeeping. Just meaningful exchange.</p><div className="hero-buttons"><button className="button button-lime" onClick={()=>setModal("join")}>Create free account <ArrowUpRight size={15}/></button><button className="button button-ghost" onClick={()=>setSection("Discover")}>Explore the community</button></div><div className="hero-proof"><span><Check size={14}/> Free to participate</span><span><Check size={14}/> Global by design</span><span><Check size={14}/> People-first matching</span></div></div>
          <div className="hero-visual"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="orbit-core"><Network size={36}/><span>KNOWLEDGE<br/>CONNECTS US</span></div><div className="orbit-person person-a"><i>MR</i><span>Architecture</span></div><div className="orbit-person person-b"><i>DK</i><span>BIM</span></div><div className="orbit-person person-c"><i>AS</i><span>Research</span></div><div className="orbit-person person-d"><i>LM</i><span>Urban planning</span></div><div className="orbit-caption cap-a">SHARE</div><div className="orbit-caption cap-b">LEARN</div></div>
          <div className="hero-bottom"><span>One network. Many disciplines.</span><span>Knowledge without borders.</span></div>
        </section>}

        <section className="welcome-row">
          <div><div className="eyebrow muted-eyebrow">{section==="Overview"?"START EXPLORING":"COMMUNITY DIRECTORY"}</div><h2>{section==="Overview"?"Find your people. Find your next step.":heading}</h2><p>{subtitle}</p></div>
          <button className="button button-outline" onClick={()=>setModal("create")}><Plus size={16}/> Create an opportunity</button>
        </section>

        {section==="Overview"&&<section className="pillar-grid">
          <button className="pillar-card" onClick={()=>setSection("Thesis & Research")}><span className="pillar-icon mint-bg"><BookOpen size={20}/></span><span className="pillar-index">01 / ACADEMIA</span><strong>Thesis & research</strong><p>Find peers working on related topics, exchange methods and collaborate across institutions.</p><span className="pillar-link">Explore research <ArrowUpRight size={14}/></span></button>
          <button className="pillar-card" onClick={()=>setSection("Exam Preparation")}><span className="pillar-icon gold-bg"><GraduationCap size={20}/></span><span className="pillar-index">02 / PREPARATION</span><strong>Exam preparation</strong><p>Build study circles for GATE, NATA, CEED, university entrances and more.</p><span className="pillar-link">Find study partners <ArrowUpRight size={14}/></span></button>
          <button className="pillar-card" onClick={()=>setSection("Skill Exchange")}><span className="pillar-icon blue-bg"><Handshake size={20}/></span><span className="pillar-index">03 / SKILLS</span><strong>Skill exchange</strong><p>Teach what you know and learn something new through reciprocal exchange.</p><span className="pillar-link">Exchange skills <ArrowUpRight size={14}/></span></button>
          <button className="pillar-card" onClick={()=>setSection("Career Exploration")}><span className="pillar-icon lavender-bg"><Compass size={20}/></span><span className="pillar-index">04 / DIRECTION</span><strong>Career exploration</strong><p>Talk to people in other fields before deciding where your next chapter leads.</p><span className="pillar-link">Explore pathways <ArrowUpRight size={14}/></span></button>
        </section>}

        <section className="discovery">
          <div className="section-title-row"><div><div className="eyebrow muted-eyebrow">{section==="Overview"?"OPEN CALLS & CONNECTIONS":"FIND YOUR NEXT CONNECTION"}</div><h2>{section==="Overview"?"Opportunities worth exploring":"Explore opportunities"}</h2></div><button className="text-link" onClick={()=>setSection("Discover")}>View all <ArrowUpRight size={14}/></button></div>
          <div className="filter-row">
            <div className="search-field"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search topics, skills, exams, people..."/></div>
            <div className="select-wrap"><SlidersHorizontal size={15}/><select value={kind} onChange={e=>setKind(e.target.value)}><option>All</option><option>Thesis</option><option>Exam prep</option><option>Skill exchange</option><option>Career</option><option>Research</option></select></div>
            <div className="select-wrap"><Globe2 size={15}/><select value={country} onChange={e=>setCountry(e.target.value)}><option>All countries</option>{["India","Germany","Nigeria","Brazil","Singapore","United Arab Emirates"].map(c=><option key={c}>{c}</option>)}</select></div>
          </div>
          <div className="opportunity-grid">
            {filtered.slice(0,section==="Overview"?3:12).map(o=><article className="opportunity-card" key={o.id}>
              <div className="op-card-top"><span className={`kind-badge ${kindColor[o.kind]}`}>{o.kind}</span><button className={`save-btn ${saved.includes(o.id)?"saved":""}`} onClick={()=>toggleSave(o.id)} aria-label="Save opportunity"><Bookmark size={16}/></button></div>
              <h3>{o.title}</h3><p>{o.description}</p>
              <div className="tag-row">{o.tags.slice(0,3).map(t=><span key={t}>{t}</span>)}</div>
              <div className="op-meta"><span><MapPin size={13}/>{o.country}</span><span><Users size={13}/>{o.members} interested</span></div>
              <div className="op-footer"><div className="host-avatar">{o.host.split(" ").map(x=>x[0]).join("").slice(0,2)}</div><div className="host-details"><strong>{o.host}</strong><small>{o.discipline} {o.verified&&<span className="verified-dot"><ShieldCheck size={11}/> Verified</span>}</small></div><button className="card-arrow" onClick={()=>openDetail(o)} aria-label="View opportunity"><ArrowUpRight size={17}/></button></div>
            </article>)}
          </div>
          {filtered.length===0&&<div className="empty-results"><Search size={24}/><strong>No matching opportunities yet</strong><span>Try another keyword or clear your filters.</span><button className="text-link" onClick={()=>{setQuery("");setKind("All");setCountry("All countries");}}>Clear filters</button></div>}
        </section>

        <section className="how-section">
          <div className="how-intro"><div className="eyebrow muted-eyebrow">BUILT AROUND TRUST</div><h2>Easy to join.<br/><em>Safe to connect.</em></h2><p>Start with an email. Build your profile. Verify your student or professional status when you're ready for full collaboration.</p><button className="text-link" onClick={()=>setModal("verification")}>Understand verification <ArrowUpRight size={14}/></button></div>
          <div className="steps">
            <div className="step"><span>01</span><div><strong>Join with email</strong><p>Create a free account and tell the community what interests you.</p></div><MailIcon/></div>
            <div className="step"><span>02</span><div><strong>Discover people and projects</strong><p>Find relevant peers, study circles, research partners and skills.</p></div><Search size={20}/></div>
            <div className="step"><span>03</span><div><strong>Verify to collaborate fully</strong><p>Private eligibility review unlocks verified collaboration features.</p></div><ShieldCheck size={20}/></div>
          </div>
        </section>

        <section className="closing">
          <div><div className="eyebrow">YOUR KNOWLEDGE HAS VALUE</div><h2>Your knowledge has value.<br/><em>Share it freely.</em></h2></div><button className="button button-lime" onClick={()=>setModal("join")}>Join the community <ArrowUpRight size={15}/></button>
        </section>
        <footer className="footer"><div className="brand footer-brand"><span className="brand-icon"><Network size={17}/></span><span>ARCHIWEBZIB<span className="brand-period">.</span></span></div><span>Independent. Global. Free.</span><div><button onClick={()=>setModal("verification")}>Trust & safety</button><button onClick={()=>notify("Community guidelines will be published before public launch.")}>Community guidelines</button></div><small>Working name · Preview build · © 2026</small></footer>
      </div>
    </main>

    {showNotice&&<div className="notice"><span className="notice-indicator"/><span>{notice}</span><button onClick={()=>setShowNotice(false)} aria-label="Dismiss"><X size={14}/></button></div>}

    {modal&&<div className="modal-backdrop" onClick={()=>setModal(null)}><div className="modal" onClick={e=>e.stopPropagation()}>
      <button className="modal-close" onClick={()=>setModal(null)} aria-label="Close"><X size={19}/></button>
      {modal==="join"&&<><div className="modal-eyebrow">START WITH AN EMAIL</div><h2>Find your people.</h2><p className="modal-lead">Create a free profile to discover people, projects and learning circles. Eligibility verification comes later.</p><form onSubmit={submitJoin} className="modal-form"><label>Your name<input required value={profileName} onChange={e=>setProfileName(e.target.value)} placeholder="How should we call you?"/></label><label>Email address<input type="email" required value={profileEmail} onChange={e=>setProfileEmail(e.target.value)} placeholder="you@example.com"/></label><div className="form-two"><label>Discipline<select value={profileDiscipline} onChange={e=>setProfileDiscipline(e.target.value)}><option>Architecture</option><option>Urban Planning</option><option>Engineering</option><option>Design</option><option>Business</option><option>Computer Science</option><option>Other</option></select></label><label>Country<input value={profileCountry} onChange={e=>setProfileCountry(e.target.value)} placeholder="Country"/></label></div><label>What brings you here?<select value={goal} onChange={e=>setGoal(e.target.value)}><option>Find people to collaborate with</option><option>Find a thesis or research partner</option><option>Prepare for an examination</option><option>Exchange skills</option><option>Explore a career direction</option><option>Share what I know</option></select></label><button className="button button-primary full-button" type="submit">Continue <ArrowUpRight size={15}/></button><small className="privacy-note"><ShieldCheck size={13}/> Your email is not shown publicly. This is a front-end preview, not a live registration.</small></form></>}
      {modal==="verification"&&<><div className="modal-eyebrow">TRUST & ELIGIBILITY</div><h2>Progressive verification.</h2><p className="modal-lead">We want joining to be easy while keeping full collaboration spaces accountable.</p><div className="verify-step"><span>01</span><div><strong>Email verified</strong><p>Browse public profiles, build a basic profile and send limited connection requests.</p></div><Check size={18}/></div><div className="verify-step"><span>02</span><div><strong>Student / graduate / professional evidence</strong><p>Submit relevant evidence privately for review. It is never displayed on your public profile.</p></div><ShieldCheck size={18}/></div><div className="verify-step"><span>03</span><div><strong>Verified member</strong><p>Unlock full collaboration features and verified-only groups.</p></div><Users size={18}/></div><div className="privacy-box"><LockIcon/><span>Verification status is not an endorsement of someone's expertise. Evidence retention and deletion rules must be finalised before launch.</span></div></>}
      {modal==="create"&&<><div className="modal-eyebrow">START SOMETHING TOGETHER</div><h2>Create an opportunity.</h2><p className="modal-lead">Invite others into a thesis, study circle, skill exchange or career conversation.</p><form className="modal-form" onSubmit={createOpportunity}><label>Opportunity type<select value={createKind} onChange={e=>setCreateKind(e.target.value as Kind)}><option>Thesis</option><option>Exam prep</option><option>Skill exchange</option><option>Career</option><option>Research</option></select></label><label>Title<input required value={createTitle} onChange={e=>setCreateTitle(e.target.value)} placeholder="What do you want to work on?"/></label><label>Details<textarea required rows={4} value={createDesc} onChange={e=>setCreateDesc(e.target.value)} placeholder="What are you looking for? What can you contribute?"/></label><button className="button button-primary full-button" type="submit">Publish preview opportunity <ArrowUpRight size={15}/></button><small className="privacy-note">This creates a local preview card only. Live publishing needs account and database integration.</small></form></>}
      {modal==="detail"&&selected&&<><div className="modal-eyebrow">{selected.kind.toUpperCase()} · {selected.country.toUpperCase()}</div><h2>{selected.title}</h2><p className="modal-lead">{selected.description}</p><div className="detail-host"><div className="host-avatar large">{selected.host.split(" ").map(x=>x[0]).join("").slice(0,2)}</div><div><strong>{selected.host}</strong><small>{selected.discipline} {selected.verified&&"· Verified member"}</small></div></div><div className="detail-info"><span><Users size={15}/>{selected.members} interested</span><span><Globe2 size={15}/>{selected.format}</span><span><Clock3 size={15}/>{selected.time}</span></div><div className="tag-row detail-tags">{selected.tags.map(t=><span key={t}>{t}</span>)}</div><button className="button button-primary full-button" onClick={()=>{requestConnection(selected.id);setModal(null);}}>Request to connect <Send size={15}/></button><small className="privacy-note">Requests are simulated in this preview. No message or real account is created.</small></>}
    </div></div>}
  </div>;
}

function MailIcon(){return <MessageCircle size={20}/>}
function LockIcon(){return <ShieldCheck size={17}/>}
export default App;
