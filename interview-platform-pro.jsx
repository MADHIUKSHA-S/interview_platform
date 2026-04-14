import { useState, useEffect, useRef, useCallback } from "react";

/* ═══════════════════════════════════════════════════════════════
   MOCK DATABASE (In-Memory — replace with MySQL/Supabase in prod)
   Tables: users, questions, submissions, streaks
══════════════════════════════════════════════════════════════════ */
const DB = {
  users: [],
  questions: [],
  submissions: [],
  _nextId: { user: 1, sub: 1 },
};

/* ═══════════════════════════════════════════════════════════════
   QUESTION BANK
══════════════════════════════════════════════════════════════════ */
const QUESTION_BANK = {
  frontend: [
    { id: 1, question: "Explain the difference between `let`, `const`, and `var` in JavaScript.", difficulty: "Easy", topic: "JavaScript", company: ["Google", "Meta"] },
    { id: 2, question: "What is the Virtual DOM and how does React use it to optimize rendering?", difficulty: "Medium", topic: "React", company: ["Meta", "Netflix"] },
    { id: 3, question: "Describe CSS specificity and how conflicts between rules are resolved.", difficulty: "Easy", topic: "CSS", company: ["Amazon"] },
    { id: 4, question: "What are React Hooks? Explain `useState` and `useEffect` with real-world examples.", difficulty: "Medium", topic: "React", company: ["Meta", "Airbnb"] },
    { id: 5, question: "How does the browser event loop work? Explain microtasks vs macrotasks.", difficulty: "Hard", topic: "JavaScript", company: ["Google"] },
    { id: 6, question: "What is code splitting and how would you implement lazy loading in a React app?", difficulty: "Hard", topic: "Performance", company: ["Netflix"] },
    { id: 7, question: "Explain the difference between `==` and `===` in JavaScript with examples.", difficulty: "Easy", topic: "JavaScript", company: ["Microsoft"] },
    { id: 8, question: "What is memoization in React? When would you use `useMemo` vs `useCallback`?", difficulty: "Medium", topic: "React", company: ["Google", "Meta"] },
  ],
  backend: [
    { id: 9, question: "What is the difference between REST and GraphQL? When would you choose one?", difficulty: "Medium", topic: "API Design", company: ["Meta", "Shopify"] },
    { id: 10, question: "Explain database indexing and how it improves query performance.", difficulty: "Medium", topic: "Database", company: ["Amazon", "Google"] },
    { id: 11, question: "What are the SOLID principles in software design? Give a practical example.", difficulty: "Hard", topic: "Design Patterns", company: ["Microsoft"] },
    { id: 12, question: "How do you handle authentication and authorization in a Node.js REST API?", difficulty: "Medium", topic: "Security", company: ["Google", "Amazon"] },
    { id: 13, question: "What is the difference between SQL and NoSQL databases? When to use each?", difficulty: "Easy", topic: "Database", company: ["Amazon"] },
    { id: 14, question: "Explain microservices architecture and its trade-offs vs monolithic architecture.", difficulty: "Hard", topic: "Architecture", company: ["Netflix", "Amazon"] },
    { id: 15, question: "What is a race condition and how do you prevent it in concurrent systems?", difficulty: "Hard", topic: "Concurrency", company: ["Google"] },
    { id: 16, question: "Explain the concept of database transactions and ACID properties.", difficulty: "Medium", topic: "Database", company: ["Microsoft", "Amazon"] },
  ],
  ai: [
    { id: 17, question: "What is the difference between supervised, unsupervised, and reinforcement learning?", difficulty: "Medium", topic: "ML Fundamentals", company: ["Google", "OpenAI"] },
    { id: 18, question: "Explain what a transformer model is and why attention mechanisms matter.", difficulty: "Hard", topic: "Deep Learning", company: ["Google", "Meta"] },
    { id: 19, question: "What is overfitting and how do you prevent it in machine learning models?", difficulty: "Medium", topic: "ML Fundamentals", company: ["Amazon"] },
    { id: 20, question: "What are embeddings and how are they used in NLP tasks?", difficulty: "Medium", topic: "NLP", company: ["Google", "OpenAI"] },
    { id: 21, question: "Explain the concept of RAG (Retrieval-Augmented Generation) and its use cases.", difficulty: "Hard", topic: "LLMs", company: ["OpenAI", "Anthropic"] },
    { id: 22, question: "What is the difference between precision and recall? When does each matter more?", difficulty: "Easy", topic: "Evaluation", company: ["Google"] },
    { id: 23, question: "Explain the bias-variance tradeoff in machine learning.", difficulty: "Medium", topic: "ML Fundamentals", company: ["Meta", "Amazon"] },
    { id: 24, question: "What is gradient descent and how does backpropagation work?", difficulty: "Hard", topic: "Deep Learning", company: ["Google", "DeepMind"] },
  ],
  hr: [
    { id: 25, question: "Tell me about yourself and walk me through your professional journey.", difficulty: "Easy", topic: "Introduction", company: ["All"] },
    { id: 26, question: "Describe a challenging project you worked on and how you overcame the obstacles.", difficulty: "Medium", topic: "Behavioral", company: ["Amazon", "Google"] },
    { id: 27, question: "Where do you see yourself in 5 years? How does this role fit your career plan?", difficulty: "Easy", topic: "Career Goals", company: ["All"] },
    { id: 28, question: "Tell me about a time you had a conflict with a colleague and how you resolved it.", difficulty: "Medium", topic: "Teamwork", company: ["Amazon", "Microsoft"] },
    { id: 29, question: "Why do you want to leave your current job? What motivates this change?", difficulty: "Easy", topic: "Motivation", company: ["All"] },
    { id: 30, question: "Describe a time you had to learn a new technology quickly under pressure.", difficulty: "Medium", topic: "Adaptability", company: ["Google", "Meta"] },
    { id: 31, question: "Tell me about a time you disagreed with your manager. What did you do?", difficulty: "Hard", topic: "Leadership", company: ["Amazon"] },
    { id: 32, question: "How do you handle working with tight deadlines and multiple priorities?", difficulty: "Medium", topic: "Time Management", company: ["All"] },
  ],
};

const DOMAIN_META = {
  frontend: { label: "Frontend Dev", icon: "⬡", color: "#38bdf8", bg: "#0ea5e910" },
  backend: { label: "Backend Dev", icon: "◈", color: "#a78bfa", bg: "#8b5cf610" },
  ai: { label: "AI / ML", icon: "◎", color: "#34d399", bg: "#10b98110" },
  hr: { label: "HR & Soft Skills", icon: "◇", color: "#fb923c", bg: "#f9731610" },
};

const COMPANIES = ["All Companies", "Google", "Amazon", "Meta", "Microsoft", "Netflix", "OpenAI", "Airbnb"];
const DIFFICULTY_COLOR = { Easy: "#34d399", Medium: "#fbbf24", Hard: "#f87171" };

/* ═══════════════════════════════════════════════════════════════
   API LAYER  (GET /questions, POST /submit, GET /progress)
══════════════════════════════════════════════════════════════════ */
const API = {
  getQuestions(domain, company = "All Companies") {
    let qs = [...(QUESTION_BANK[domain] || [])];
    if (company !== "All Companies") qs = qs.filter(q => q.company.includes(company) || q.company.includes("All"));
    return { questions: qs.sort(() => Math.random() - 0.5) };
  },

  getProgress(userId = 1) {
    const subs = DB.submissions.filter(s => s.userId === userId);
    const total = subs.length;
    const avgScore = total ? Math.round(subs.reduce((a, b) => a + b.score, 0) / total) : 0;
    const byDomain = {};
    subs.forEach(s => {
      if (!byDomain[s.domain]) byDomain[s.domain] = { count: 0, total: 0 };
      byDomain[s.domain].count++;
      byDomain[s.domain].total += s.score;
    });
    const streak = DB.users[0]?.streak || 0;
    return { total, avgScore, byDomain, streak, submissions: [...subs].reverse().slice(0, 15) };
  },

  async submitAnswer({ questionId, answer, question, domain, timeTaken, userId = 1 }) {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        messages: [{
          role: "user",
          content: `You are a senior technical interviewer at a top tech company. Evaluate this interview answer strictly and return ONLY valid JSON.

Question: "${question}"
Domain: ${domain}
Time taken: ${timeTaken}s
Candidate's Answer: "${answer}"

Return ONLY this JSON (no markdown, no backticks, no extra text):
{
  "score": <0-100>,
  "verdict": "<Excellent|Good|Needs Improvement|Incomplete>",
  "summary": "<2-3 sentence assessment>",
  "strengths": ["<point 1>", "<point 2>"],
  "improvements": ["<point 1>", "<point 2>"],
  "idealAnswer": "<2-3 sentence ideal answer outline>",
  "tip": "<one specific actionable tip>",
  "followUp": "<a follow-up interview question based on their answer>"
}`
        }]
      })
    });
    const data = await response.json();
    const text = data.content.map(i => i.text || "").join("");
    let feedback;
    try {
      feedback = JSON.parse(text.replace(/```json|```/g, "").trim());
    } catch {
      feedback = { score: 50, verdict: "Good", summary: text.slice(0, 300), strengths: [], improvements: [], idealAnswer: "", tip: "", followUp: "" };
    }
    const sub = { id: DB._nextId.sub++, userId, questionId, question, answer, domain, score: feedback.score, feedback, timeTaken, timestamp: new Date().toISOString() };
    DB.submissions.push(sub);
    // Update streak
    const today = new Date().toDateString();
    if (!DB.users[0]) DB.users.push({ id: 1, name: "You", streak: 0, lastActive: null });
    const u = DB.users[0];
    if (u.lastActive !== today) { u.streak = (u.lastActive === new Date(Date.now() - 86400000).toDateString()) ? u.streak + 1 : 1; u.lastActive = today; }
    return sub;
  },

  async getHint(question, domain) {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 200,
        messages: [{ role: "user", content: `Give a short, helpful hint (2-3 sentences, no full answer) for this interview question in ${domain}: "${question}"` }]
      })
    });
    const data = await response.json();
    return data.content[0]?.text || "Think about the core concepts related to this topic.";
  },

  async getFollowUp(question, answer, domain) {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 400,
        messages: [{ role: "user", content: `As an interviewer, I asked: "${question}". The candidate answered: "${answer}". Ask ONE sharp follow-up question to dig deeper. Return only the question, no preamble.` }]
      })
    });
    const data = await response.json();
    return data.content[0]?.text || "";
  },

  async analyzeResume(resumeText) {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 800,
        messages: [{ role: "user", content: `Analyze this resume/profile and generate 4 targeted interview questions based on the person's experience. Return ONLY JSON: {"name":"<name or 'Candidate'>","role":"<likely role>","questions":[{"question":"...","difficulty":"Easy|Medium|Hard","topic":"..."}]}. Resume: ${resumeText.slice(0, 2000)}` }]
      })
    });
    const data = await response.json();
    try {
      return JSON.parse(data.content[0].text.replace(/```json|```/g, "").trim());
    } catch { return { name: "Candidate", role: "Software Engineer", questions: [] }; }
  }
};

/* ═══════════════════════════════════════════════════════════════
   UTILITY COMPONENTS
══════════════════════════════════════════════════════════════════ */
const fmt = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

const ScoreRing = ({ score, size = 72 }) => {
  const r = size / 2 - 6, c = 2 * Math.PI * r, pct = (score / 100) * c;
  const col = score >= 75 ? "#34d399" : score >= 50 ? "#fbbf24" : "#f87171";
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="5" />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={col} strokeWidth="5"
        strokeDasharray={`${pct} ${c}`} strokeLinecap="round" transform={`rotate(-90 ${size/2} ${size/2})`}
        style={{ transition: "stroke-dasharray 0.9s ease" }} />
      <text x={size/2} y={size/2 + 5} textAnchor="middle" fill={col}
        fontSize={size > 60 ? "14" : "11"} fontWeight="700" fontFamily="monospace">{score}</text>
    </svg>
  );
};

const Badge = ({ label, color }) => (
  <span style={{ padding: "2px 9px", borderRadius: 20, fontSize: 11, fontWeight: 700, letterSpacing: "0.05em", background: `${color}18`, color, border: `1px solid ${color}35` }}>{label}</span>
);

const Loader = ({ text = "Loading…" }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: "60px 0", color: "#475569" }}>
    <div style={{ width: 28, height: 28, border: "2.5px solid rgba(255,255,255,0.08)", borderTopColor: "#818cf8", borderRadius: "50%", animation: "spin 0.9s linear infinite" }} />
    <span style={{ fontSize: 13 }}>{text}</span>
  </div>
);

/* ═══════════════════════════════════════════════════════════════
   SCREENS
══════════════════════════════════════════════════════════════════ */

// ── AUTH SCREEN ──
function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const handleSubmit = () => {
    if (!email) return;
    const user = { id: 1, name: name || email.split("@")[0], email, streak: 0, lastActive: null, avatar: (name || email)[0].toUpperCase() };
    if (!DB.users[0]) DB.users.push(user); else { DB.users[0].name = user.name; DB.users[0].avatar = user.avatar; }
    onLogin(DB.users[0]);
  };
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ width: "100%", maxWidth: 420 }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>⬡</div>
          <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.03em", marginBottom: 6 }}>InterviewAI <span style={{ color: "#818cf8" }}>Pro</span></h1>
          <p style={{ color: "#475569", fontSize: 14 }}>Your AI-powered interview coach</p>
        </div>
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 18, padding: 32 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
            {["login", "register"].map(m => (
              <button key={m} onClick={() => setMode(m)} style={{ flex: 1, padding: "9px 0", borderRadius: 10, border: "1px solid", cursor: "pointer", fontSize: 13, fontWeight: 600, background: mode === m ? "rgba(129,140,248,0.15)" : "transparent", borderColor: mode === m ? "rgba(129,140,248,0.4)" : "rgba(255,255,255,0.08)", color: mode === m ? "#a5b4fc" : "#64748b", transition: "all 0.2s" }}>
                {m === "login" ? "Sign In" : "Register"}
              </button>
            ))}
          </div>
          {mode === "register" && (
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, color: "#64748b", fontWeight: 600, display: "block", marginBottom: 6 }}>Full Name</label>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="John Doe" style={inputStyle} />
            </div>
          )}
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, color: "#64748b", fontWeight: 600, display: "block", marginBottom: 6 }}>Email</label>
            <input value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" type="email" style={inputStyle} />
          </div>
          <div style={{ marginBottom: 24 }}>
            <label style={{ fontSize: 12, color: "#64748b", fontWeight: 600, display: "block", marginBottom: 6 }}>Password</label>
            <input value={pw} onChange={e => setPw(e.target.value)} placeholder="••••••••" type="password" style={inputStyle} />
          </div>
          <button onClick={handleSubmit} style={primaryBtn}>{mode === "login" ? "Sign In →" : "Create Account →"}</button>
          <p style={{ textAlign: "center", fontSize: 12, color: "#334155", marginTop: 16 }}>
            Demo: just type any email and click {mode === "login" ? "Sign In" : "Register"}
          </p>
        </div>
      </div>
    </div>
  );
}

// ── HOME SCREEN ──
function HomeScreen({ user, onStart, onProgress, onResume }) {
  const prog = API.getProgress(user.id);
  return (
    <div style={container}>
      {/* Hero */}
      <div style={{ marginBottom: 48 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 32, flexWrap: "wrap", gap: 16 }}>
          <div>
            <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6 }}>Welcome back</div>
            <h1 style={{ fontSize: "clamp(22px,4vw,34px)", fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1.2 }}>
              Hey, {user.name} 👋
            </h1>
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ background: "rgba(251,146,60,0.1)", border: "1px solid rgba(251,146,60,0.2)", borderRadius: 12, padding: "10px 16px", textAlign: "center" }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#fb923c" }}>{prog.streak || 0}</div>
              <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Day Streak 🔥</div>
            </div>
            <div style={{ background: "rgba(129,140,248,0.1)", border: "1px solid rgba(129,140,248,0.2)", borderRadius: 12, padding: "10px 16px", textAlign: "center" }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#818cf8" }}>{prog.total}</div>
              <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Attempts</div>
            </div>
            <div style={{ background: "rgba(52,211,153,0.1)", border: "1px solid rgba(52,211,153,0.2)", borderRadius: 12, padding: "10px 16px", textAlign: "center" }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#34d399" }}>{prog.avgScore}</div>
              <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Avg Score</div>
            </div>
          </div>
        </div>

        {/* Quick actions */}
        <div style={{ display: "flex", gap: 10, marginBottom: 32, flexWrap: "wrap" }}>
          <button onClick={onProgress} style={ghostBtn}>📊 View Progress</button>
          <button onClick={onResume} style={ghostBtn}>📄 Resume Mode</button>
        </div>
      </div>

      {/* Domain Grid */}
      <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 14 }}>Choose Domain</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14, marginBottom: 32 }}>
        {Object.entries(DOMAIN_META).map(([key, meta]) => {
          const domainSubs = DB.submissions.filter(s => s.domain === key);
          const domAvg = domainSubs.length ? Math.round(domainSubs.reduce((a, b) => a + b.score, 0) / domainSubs.length) : null;
          return (
            <div key={key} onClick={() => onStart(key)} className="card-hover" style={{ background: meta.bg, border: `1px solid ${meta.color}20`, borderRadius: 16, padding: "22px 20px", cursor: "pointer", transition: "all 0.25s" }}>
              <div style={{ fontSize: 24, marginBottom: 12 }}>{meta.icon}</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: "#f1f5f9", marginBottom: 4 }}>{meta.label}</div>
              <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>{QUESTION_BANK[key].length} questions · Company tagged</div>
              {domAvg !== null && (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ flex: 1, height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 2 }}>
                    <div style={{ height: "100%", borderRadius: 2, background: meta.color, width: `${domAvg}%`, transition: "width 0.6s" }} />
                  </div>
                  <span style={{ fontSize: 11, color: meta.color, fontWeight: 700 }}>{domAvg}</span>
                </div>
              )}
              {domAvg === null && <div style={{ fontSize: 12, color: meta.color, fontWeight: 600 }}>Start Practicing →</div>}
            </div>
          );
        })}
      </div>

      {/* Company Filter Info */}
      <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 14, padding: "18px 22px", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <div style={{ fontSize: 20 }}>🏢</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0", marginBottom: 2 }}>Company-Specific Questions</div>
          <div style={{ fontSize: 12, color: "#475569" }}>Filter by Google, Amazon, Meta, Microsoft and more inside practice mode</div>
        </div>
      </div>
    </div>
  );
}

// ── PRACTICE SCREEN ──
function PracticeScreen({ domain, user, onBack }) {
  const [company, setCompany] = useState("All Companies");
  const [questions, setQuestions] = useState([]);
  const [qIdx, setQIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [timer, setTimer] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [hint, setHint] = useState("");
  const [loadingHint, setLoadingHint] = useState(false);
  const [followUpMode, setFollowUpMode] = useState(false);
  const [followUpQ, setFollowUpQ] = useState("");
  const [followUpAns, setFollowUpAns] = useState("");
  const [followUpFb, setFollowUpFb] = useState(null);
  const [mode, setMode] = useState("select"); // select | practice
  const timerRef = useRef(null);
  const meta = DOMAIN_META[domain];

  const loadQuestions = useCallback((comp) => {
    const { questions: qs } = API.getQuestions(domain, comp);
    setQuestions(qs);
    setQIdx(0); setAnswer(""); setFeedback(null); setHint(""); setTimer(0);
    setFollowUpMode(false); setFollowUpQ(""); setFollowUpAns(""); setFollowUpFb(null);
    setMode("practice");
  }, [domain]);

  useEffect(() => {
    if (mode !== "practice" || feedback || submitting) return;
    timerRef.current = setInterval(() => setTimer(t => t + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, [mode, feedback, submitting, qIdx]);

  const currentQ = questions[qIdx];

  const handleSubmit = async () => {
    if (!answer.trim() || submitting) return;
    clearInterval(timerRef.current);
    setSubmitting(true);
    const sub = await API.submitAnswer({ questionId: currentQ.id, answer, question: currentQ.question, domain, timeTaken: timer, userId: user.id });
    setFeedback(sub.feedback);
    setSubmitting(false);
  };

  const handleGetHint = async () => {
    setLoadingHint(true);
    const h = await API.getHint(currentQ.question, domain);
    setHint(h);
    setLoadingHint(false);
  };

  const handleFollowUp = async () => {
    setFollowUpMode(true);
    setFollowUpQ(feedback.followUp || "Can you elaborate on your answer with a real-world example?");
  };

  const handleFollowUpSubmit = async () => {
    setSubmitting(true);
    const sub = await API.submitAnswer({ questionId: currentQ.id + 1000, answer: followUpAns, question: followUpQ, domain, timeTaken: 0, userId: user.id });
    setFollowUpFb(sub.feedback);
    setSubmitting(false);
  };

  const nextQ = () => {
    if (qIdx + 1 < questions.length) {
      setQIdx(i => i + 1); setAnswer(""); setFeedback(null); setHint(""); setTimer(0);
      setFollowUpMode(false); setFollowUpQ(""); setFollowUpAns(""); setFollowUpFb(null);
    } else { onBack(); }
  };

  if (mode === "select") return (
    <div style={container}>
      <button onClick={onBack} style={{ ...ghostBtn, marginBottom: 24, fontSize: 13 }}>← Back</button>
      <div style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em", marginBottom: 6 }}>
          <span style={{ color: meta.color }}>{meta.icon}</span> {meta.label} Practice
        </h2>
        <p style={{ color: "#64748b", fontSize: 14 }}>Filter by company or practice all questions</p>
      </div>
      <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 12 }}>Filter by Company</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 32 }}>
        {COMPANIES.map(c => (
          <button key={c} onClick={() => setCompany(c)} style={{ padding: "8px 16px", borderRadius: 20, border: "1px solid", cursor: "pointer", fontSize: 13, fontWeight: 600, transition: "all 0.2s", background: company === c ? `${meta.color}15` : "transparent", borderColor: company === c ? `${meta.color}50` : "rgba(255,255,255,0.1)", color: company === c ? meta.color : "#64748b" }}>{c}</button>
        ))}
      </div>
      <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, padding: "18px 20px", marginBottom: 24 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "#e2e8f0", marginBottom: 4 }}>
          {API.getQuestions(domain, company).questions.length} questions available
        </div>
        <div style={{ fontSize: 13, color: "#64748b" }}>Questions will be randomized each session</div>
      </div>
      <button onClick={() => loadQuestions(company)} style={primaryBtn}>Start Practice Session →</button>
    </div>
  );

  if (!currentQ) return <Loader />;

  return (
    <div style={container}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <button onClick={onBack} style={{ ...ghostBtn, padding: "6px 12px", fontSize: 12 }}>← Exit</button>
          <span style={{ fontSize: 13, color: meta.color, fontWeight: 700 }}>{meta.icon} {meta.label}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontFamily: "monospace", fontSize: 13, color: "#64748b", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "5px 12px" }}>⏱ {fmt(timer)}</span>
          <span style={{ fontSize: 13, color: "#64748b" }}>{qIdx + 1}/{questions.length}</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div style={{ height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 2, marginBottom: 28 }}>
        <div style={{ height: "100%", borderRadius: 2, background: meta.color, width: `${((qIdx + 1) / questions.length) * 100}%`, transition: "width 0.5s" }} />
      </div>

      {/* Question Card */}
      <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 24, marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
          <Badge label={currentQ.difficulty} color={DIFFICULTY_COLOR[currentQ.difficulty]} />
          <Badge label={currentQ.topic} color={meta.color} />
          {currentQ.company.slice(0, 2).map(c => c !== "All" && <Badge key={c} label={`🏢 ${c}`} color="#64748b" />)}
        </div>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: "#e2e8f0", fontWeight: 500 }}>{currentQ.question}</p>
      </div>

      {/* Hint */}
      {hint && (
        <div style={{ background: "rgba(251,191,36,0.07)", border: "1px solid rgba(251,191,36,0.2)", borderRadius: 12, padding: "14px 16px", marginBottom: 16, fontSize: 14, color: "#fde68a", lineHeight: 1.6 }}>
          💡 <strong>Hint:</strong> {hint}
        </div>
      )}

      {!feedback && (
        <>
          <textarea value={answer} onChange={e => setAnswer(e.target.value)} disabled={submitting}
            placeholder="Type your answer here… Be thorough, use examples, structure your thoughts clearly."
            style={{ ...textareaStyle, marginBottom: 12 }} />
          <div style={{ display: "flex", gap: 10 }}>
            {!hint && (
              <button onClick={handleGetHint} disabled={loadingHint} style={{ ...ghostBtn, flex: "none" }}>
                {loadingHint ? "Getting hint…" : "💡 Get Hint"}
              </button>
            )}
            <button onClick={handleSubmit} disabled={!answer.trim() || submitting} style={{ ...primaryBtn, flex: 1, opacity: (!answer.trim() || submitting) ? 0.5 : 1, cursor: (!answer.trim() || submitting) ? "not-allowed" : "pointer" }}>
              {submitting ? "🤖 AI Evaluating…" : "Submit Answer →"}
            </button>
          </div>
        </>
      )}

      {/* Feedback */}
      {feedback && !followUpMode && (
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 24, marginTop: 20, animation: "fadeIn 0.4s ease" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 24 }}>
            <ScoreRing score={feedback.score} size={76} />
            <div>
              <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>AI Feedback</div>
              <div style={{ fontSize: 21, fontWeight: 800, color: "#f1f5f9", letterSpacing: "-0.02em" }}>{feedback.verdict}</div>
              <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>Answered in {fmt(timer)}</div>
            </div>
          </div>
          <Section title="Assessment"><p style={{ color: "#cbd5e1", lineHeight: 1.7, fontSize: 14 }}>{feedback.summary}</p></Section>
          {feedback.strengths?.length > 0 && <Section title="✓ Strengths">{feedback.strengths.map((s, i) => <Bullet key={i} color="#34d399">{s}</Bullet>)}</Section>}
          {feedback.improvements?.length > 0 && <Section title="△ Improve">{feedback.improvements.map((s, i) => <Bullet key={i} color="#fbbf24">{s}</Bullet>)}</Section>}
          {feedback.idealAnswer && <Section title="📌 Ideal Answer Outline"><p style={{ color: "#94a3b8", lineHeight: 1.7, fontSize: 14, background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "12px 14px", borderLeft: "3px solid #818cf8" }}>{feedback.idealAnswer}</p></Section>}
          {feedback.tip && <Section title="💡 Pro Tip"><div style={{ background: "rgba(129,140,248,0.08)", border: "1px solid rgba(129,140,248,0.2)", borderRadius: 10, padding: "12px 14px", color: "#a5b4fc", fontSize: 14, lineHeight: 1.6 }}>{feedback.tip}</div></Section>}
          <div style={{ display: "flex", gap: 10, marginTop: 20, flexWrap: "wrap" }}>
            {feedback.followUp && <button onClick={handleFollowUp} style={{ ...ghostBtn, flex: 1, minWidth: 140 }}>🎤 Mock Follow-Up</button>}
            <button onClick={nextQ} style={{ ...primaryBtn, flex: 1, minWidth: 140 }}>
              {qIdx + 1 < questions.length ? `Next Question →` : "Finish Session ✓"}
            </button>
          </div>
        </div>
      )}

      {/* Follow-Up Mock Interview */}
      {followUpMode && (
        <div style={{ background: "rgba(56,189,248,0.05)", border: "1px solid rgba(56,189,248,0.15)", borderRadius: 16, padding: 24, marginTop: 20, animation: "fadeIn 0.4s ease" }}>
          <div style={{ fontSize: 12, color: "#38bdf8", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 14 }}>🎤 Mock Interview Follow-Up</div>
          <p style={{ fontSize: 16, lineHeight: 1.65, color: "#e2e8f0", fontWeight: 500, marginBottom: 18 }}>{followUpQ}</p>
          {!followUpFb ? (
            <>
              <textarea value={followUpAns} onChange={e => setFollowUpAns(e.target.value)} disabled={submitting}
                placeholder="Answer the follow-up question…" style={{ ...textareaStyle, minHeight: 120, marginBottom: 12 }} />
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setFollowUpMode(false)} style={ghostBtn}>Skip</button>
                <button onClick={handleFollowUpSubmit} disabled={!followUpAns.trim() || submitting} style={{ ...primaryBtn, flex: 1, opacity: !followUpAns.trim() ? 0.5 : 1 }}>
                  {submitting ? "Evaluating…" : "Submit Follow-Up →"}
                </button>
              </div>
            </>
          ) : (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
                <ScoreRing score={followUpFb.score} size={60} />
                <div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#f1f5f9" }}>{followUpFb.verdict}</div>
                  <div style={{ fontSize: 13, color: "#64748b" }}>{followUpFb.summary}</div>
                </div>
              </div>
              <button onClick={nextQ} style={primaryBtn}>{qIdx + 1 < questions.length ? "Next Question →" : "Finish Session ✓"}</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ── PROGRESS SCREEN ──
function ProgressScreen({ user, onBack }) {
  const prog = API.getProgress(user.id);
  const { total, avgScore, byDomain, submissions } = prog;
  const best = submissions.reduce((a, b) => b.score > (a?.score || 0) ? b : a, null);
  return (
    <div style={container}>
      <button onClick={onBack} style={{ ...ghostBtn, marginBottom: 24, fontSize: 13 }}>← Back</button>
      <h2 style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em", marginBottom: 6 }}>Your Progress</h2>
      <p style={{ color: "#64748b", fontSize: 14, marginBottom: 32 }}>Track your performance across all domains</p>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 12, marginBottom: 32 }}>
        {[["Total Attempts", total, "#818cf8"], ["Avg Score", avgScore, avgScore >= 75 ? "#34d399" : avgScore >= 50 ? "#fbbf24" : "#f87171"], ["Best Score", best?.score || 0, "#34d399"], ["Day Streak 🔥", prog.streak || 0, "#fb923c"]].map(([l, v, c]) => (
          <div key={l} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "18px 14px", textAlign: "center" }}>
            <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.03em", color: c, marginBottom: 4 }}>{v}</div>
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>{l}</div>
          </div>
        ))}
      </div>

      {/* Domain Breakdown */}
      {Object.keys(byDomain).length > 0 && (
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 12 }}>By Domain</div>
          {Object.entries(byDomain).map(([d, v]) => {
            const avg = Math.round(v.total / v.count);
            const m = DOMAIN_META[d];
            return (
              <div key={d} style={{ display: "flex", alignItems: "center", gap: 14, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: "14px 18px", marginBottom: 10 }}>
                <span style={{ fontSize: 18, minWidth: 24 }}>{m?.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0", marginBottom: 6 }}>{m?.label || d}</div>
                  <div style={{ height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 2 }}>
                    <div style={{ height: "100%", borderRadius: 2, background: m?.color || "#818cf8", width: `${avg}%`, transition: "width 0.8s" }} />
                  </div>
                </div>
                <div style={{ textAlign: "right", minWidth: 56 }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: m?.color || "#818cf8" }}>{avg}</div>
                  <div style={{ fontSize: 11, color: "#475569" }}>{v.count} done</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* History */}
      <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 12 }}>Recent Submissions</div>
      {submissions.length === 0
        ? <div style={{ textAlign: "center", padding: 48, color: "#334155", background: "rgba(255,255,255,0.02)", borderRadius: 14, border: "1px solid rgba(255,255,255,0.06)" }}>No submissions yet. Start practicing!</div>
        : submissions.map(s => (
          <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 14, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 12, padding: "14px 18px", marginBottom: 8 }}>
            <ScoreRing score={s.score} size={44} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, color: "#cbd5e1", marginBottom: 4, lineHeight: 1.4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.question}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Badge label={DOMAIN_META[s.domain]?.label || s.domain} color={DOMAIN_META[s.domain]?.color || "#818cf8"} />
                <span style={{ fontSize: 11, color: "#334155" }}>{new Date(s.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                <span style={{ fontSize: 11, color: "#334155" }}>⏱ {fmt(s.timeTaken)}</span>
              </div>
            </div>
          </div>
        ))}
    </div>
  );
}

// ── RESUME SCREEN ──
function ResumeScreen({ user, onBack, onStartCustom }) {
  const [resume, setResume] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const handleAnalyze = async () => {
    if (!resume.trim()) return;
    setAnalyzing(true);
    const r = await API.analyzeResume(resume);
    setResult(r);
    setAnalyzing(false);
  };
  return (
    <div style={container}>
      <button onClick={onBack} style={{ ...ghostBtn, marginBottom: 24, fontSize: 13 }}>← Back</button>
      <h2 style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em", marginBottom: 6 }}>📄 Resume Mode</h2>
      <p style={{ color: "#64748b", fontSize: 14, marginBottom: 28 }}>Paste your resume or LinkedIn summary. AI will generate personalized interview questions for you.</p>
      {!result ? (
        <>
          <textarea value={resume} onChange={e => setResume(e.target.value)} placeholder="Paste your resume text or LinkedIn profile summary here…" style={{ ...textareaStyle, minHeight: 200, marginBottom: 14 }} />
          <button onClick={handleAnalyze} disabled={!resume.trim() || analyzing} style={{ ...primaryBtn, opacity: !resume.trim() ? 0.5 : 1 }}>
            {analyzing ? "🤖 Analyzing Resume…" : "Generate My Questions →"}
          </button>
        </>
      ) : (
        <div style={{ animation: "fadeIn 0.4s ease" }}>
          <div style={{ background: "rgba(129,140,248,0.08)", border: "1px solid rgba(129,140,248,0.2)", borderRadius: 14, padding: "18px 20px", marginBottom: 24 }}>
            <div style={{ fontSize: 13, color: "#a5b4fc", fontWeight: 700, marginBottom: 4 }}>Profile Detected</div>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#f1f5f9" }}>{result.name}</div>
            <div style={{ fontSize: 13, color: "#64748b" }}>{result.role}</div>
          </div>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 12 }}>Personalized Questions ({result.questions?.length})</div>
          {result.questions?.map((q, i) => (
            <div key={i} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "16px 18px", marginBottom: 10 }}>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                <Badge label={q.difficulty} color={DIFFICULTY_COLOR[q.difficulty]} />
                <Badge label={q.topic} color="#818cf8" />
              </div>
              <p style={{ fontSize: 14, color: "#e2e8f0", lineHeight: 1.6 }}>{q.question}</p>
            </div>
          ))}
          <button onClick={() => onStartCustom(result.questions)} style={{ ...primaryBtn, marginTop: 10 }}>Practice These Questions →</button>
          <button onClick={() => setResult(null)} style={{ ...ghostBtn, width: "100%", marginTop: 10 }}>Analyze Different Resume</button>
        </div>
      )}
    </div>
  );
}

// ── CUSTOM PRACTICE ──
function CustomPracticeScreen({ questions, user, onBack }) {
  const [qIdx, setQIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [timer, setTimer] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const timerRef = useRef(null);
  const currentQ = questions[qIdx];

  useEffect(() => {
    if (!feedback && !submitting && currentQ) {
      timerRef.current = setInterval(() => setTimer(t => t + 1), 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [feedback, submitting, qIdx]);

  const handleSubmit = async () => {
    if (!answer.trim() || submitting) return;
    clearInterval(timerRef.current);
    setSubmitting(true);
    const sub = await API.submitAnswer({ questionId: qIdx + 9000, answer, question: currentQ.question, domain: "frontend", timeTaken: timer, userId: user.id });
    setFeedback(sub.feedback);
    setSubmitting(false);
  };

  const nextQ = () => { if (qIdx + 1 < questions.length) { setQIdx(i => i + 1); setAnswer(""); setFeedback(null); setTimer(0); } else onBack(); };

  if (!currentQ) return <div style={container}><button onClick={onBack} style={ghostBtn}>← Back</button></div>;

  return (
    <div style={container}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <button onClick={onBack} style={{ ...ghostBtn, fontSize: 13 }}>← Exit</button>
        <span style={{ fontFamily: "monospace", fontSize: 13, color: "#64748b" }}>⏱ {fmt(timer)} · {qIdx + 1}/{questions.length}</span>
      </div>
      <div style={{ height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 2, marginBottom: 28 }}>
        <div style={{ height: "100%", borderRadius: 2, background: "#818cf8", width: `${((qIdx + 1) / questions.length) * 100}%` }} />
      </div>
      <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 24, marginBottom: 18 }}>
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          <Badge label={currentQ.difficulty} color={DIFFICULTY_COLOR[currentQ.difficulty]} />
          <Badge label={currentQ.topic} color="#818cf8" />
        </div>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: "#e2e8f0", fontWeight: 500 }}>{currentQ.question}</p>
      </div>
      {!feedback && (
        <>
          <textarea value={answer} onChange={e => setAnswer(e.target.value)} disabled={submitting} placeholder="Your answer…" style={{ ...textareaStyle, marginBottom: 12 }} />
          <button onClick={handleSubmit} disabled={!answer.trim() || submitting} style={{ ...primaryBtn, opacity: !answer.trim() ? 0.5 : 1 }}>
            {submitting ? "Evaluating…" : "Submit →"}
          </button>
        </>
      )}
      {feedback && (
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 24, marginTop: 20 }}>
          <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 20 }}>
            <ScoreRing score={feedback.score} />
            <div><div style={{ fontSize: 20, fontWeight: 800, color: "#f1f5f9" }}>{feedback.verdict}</div><div style={{ fontSize: 13, color: "#64748b" }}>{feedback.summary}</div></div>
          </div>
          <button onClick={nextQ} style={primaryBtn}>{qIdx + 1 < questions.length ? "Next →" : "Finish ✓"}</button>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SMALL HELPERS
══════════════════════════════════════════════════════════════════ */
const Section = ({ title, children }) => (
  <div style={{ marginBottom: 18 }}>
    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#475569", marginBottom: 8 }}>{title}</div>
    {children}
  </div>
);
const Bullet = ({ color, children }) => (
  <div style={{ display: "flex", gap: 10, alignItems: "flex-start", color: "#94a3b8", fontSize: 14, lineHeight: 1.6, marginBottom: 6 }}>
    <div style={{ minWidth: 6, height: 6, borderRadius: "50%", background: color, marginTop: 7, flexShrink: 0 }} />
    <span>{children}</span>
  </div>
);

/* ═══════════════════════════════════════════════════════════════
   SHARED STYLES
══════════════════════════════════════════════════════════════════ */
const container = { maxWidth: 760, margin: "0 auto", padding: "40px 20px" };
const inputStyle = { width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, color: "#e2e8f0", fontSize: 14, padding: "11px 14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" };
const textareaStyle = { width: "100%", minHeight: 160, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, color: "#e2e8f0", fontSize: 15, lineHeight: 1.6, padding: 16, resize: "vertical", fontFamily: "inherit", outline: "none", boxSizing: "border-box" };
const primaryBtn = { width: "100%", padding: "13px 20px", borderRadius: 12, border: "none", fontSize: 15, fontWeight: 700, cursor: "pointer", background: "linear-gradient(135deg,#6366f1,#818cf8)", color: "#fff", transition: "all 0.2s", letterSpacing: "0.01em" };
const ghostBtn = { padding: "8px 16px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)", fontSize: 13, fontWeight: 600, cursor: "pointer", background: "transparent", color: "#94a3b8", transition: "all 0.2s" };

/* ═══════════════════════════════════════════════════════════════
   ROOT APP
══════════════════════════════════════════════════════════════════ */
export default function App() {
  const [user, setUser] = useState(null);
  const [screen, setScreen] = useState("home");
  const [activeDomain, setActiveDomain] = useState(null);
  const [customQuestions, setCustomQuestions] = useState([]);

  const handleLogin = (u) => { setUser(u); setScreen("home"); };
  const handleStart = (domain) => { setActiveDomain(domain); setScreen("practice"); };
  const handleCustomPractice = (qs) => { setCustomQuestions(qs); setScreen("custom"); };

  if (!user) return (
    <div style={{ minHeight: "100vh", background: "#060a12", color: "#e2e8f0", fontFamily: "'Sora', sans-serif", backgroundImage: "radial-gradient(ellipse 60% 50% at 50% -10%, rgba(99,102,241,0.18) 0%, transparent 70%)" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&display=swap');*{margin:0;padding:0;box-sizing:border-box;}input,textarea{color-scheme:dark;}`}</style>
      <AuthScreen onLogin={handleLogin} />
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#060a12", color: "#e2e8f0", fontFamily: "'Sora', sans-serif", backgroundImage: "radial-gradient(ellipse 60% 50% at 50% -10%, rgba(99,102,241,0.15) 0%, transparent 70%)" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&display=swap');
        *{margin:0;padding:0;box-sizing:border-box;}
        input,textarea{color-scheme:dark;}
        input:focus,textarea:focus{border-color:rgba(129,140,248,0.5)!important;}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
        .card-hover:hover{transform:translateY(-3px);box-shadow:0 14px 40px rgba(0,0,0,0.4);}
      `}</style>

      {/* NAV */}
      <nav style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 28px", borderBottom: "1px solid rgba(255,255,255,0.06)", backdropFilter: "blur(14px)", position: "sticky", top: 0, zIndex: 100, background: "rgba(6,10,18,0.85)" }}>
        <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: "-0.02em", cursor: "pointer" }} onClick={() => setScreen("home")}>
          ⬡ Interview<span style={{ color: "#818cf8" }}>AI</span> <span style={{ fontSize: 10, background: "rgba(129,140,248,0.15)", color: "#a5b4fc", padding: "2px 7px", borderRadius: 6, fontWeight: 700, verticalAlign: "middle", letterSpacing: "0.06em" }}>PRO</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {[["home", "Home"], ["progress", "Progress"], ["resume", "Resume"]].map(([s, l]) => (
            <button key={s} onClick={() => setScreen(s)} style={{ ...ghostBtn, background: screen === s ? "rgba(129,140,248,0.12)" : "transparent", borderColor: screen === s ? "rgba(129,140,248,0.35)" : "rgba(255,255,255,0.08)", color: screen === s ? "#a5b4fc" : "#64748b" }}>{l}</button>
          ))}
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: 8, padding: "6px 12px", background: "rgba(255,255,255,0.04)", borderRadius: 20, border: "1px solid rgba(255,255,255,0.08)" }}>
            <div style={{ width: 26, height: 26, borderRadius: "50%", background: "rgba(129,140,248,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#a5b4fc" }}>{user.avatar || "U"}</div>
            <span style={{ fontSize: 13, color: "#94a3b8", fontWeight: 600 }}>{user.name}</span>
          </div>
        </div>
      </nav>

      {/* SCREENS */}
      {screen === "home" && <HomeScreen user={user} onStart={handleStart} onProgress={() => setScreen("progress")} onResume={() => setScreen("resume")} />}
      {screen === "practice" && activeDomain && <PracticeScreen domain={activeDomain} user={user} onBack={() => setScreen("home")} />}
      {screen === "progress" && <ProgressScreen user={user} onBack={() => setScreen("home")} />}
      {screen === "resume" && <ResumeScreen user={user} onBack={() => setScreen("home")} onStartCustom={handleCustomPractice} />}
      {screen === "custom" && <CustomPracticeScreen questions={customQuestions} user={user} onBack={() => setScreen("home")} />}
    </div>
  );
}
