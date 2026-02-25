import { useEffect, useMemo, useRef, useState } from "react";
import "./styles.css";

function pad2(n) {
  return String(n).padStart(2, "0");
}
function formatDate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}
function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const onChange = () => setReduced(!!mq.matches);
    onChange();
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);
  return reduced;
}

function Typewriter({ text, start, speed = 16 }) {
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = useState("");

  useEffect(() => {
    if (!start) {
      setShown("");
      return;
    }
    if (reduced) {
      setShown(text);
      return;
    }
    let i = 0;
    setShown("");
    const t = setInterval(() => {
      i++;
      setShown(text.slice(0, i));
      if (i >= text.length) clearInterval(t);
    }, speed);
    return () => clearInterval(t);
  }, [text, start, speed, reduced]);

  return <span>{shown}</span>;
}

function Particles() {
  const reduced = usePrefersReducedMotion();
  const items = useMemo(() => {
    return Array.from({ length: 14 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      top: Math.random() * 100,
      size: 6 + Math.random() * 12,
      delay: Math.random() * 3.5,
      dur: 5.5 + Math.random() * 6,
      opacity: 0.25 + Math.random() * 0.25,
    }));
  }, []);
  if (reduced) return null;

  return (
    <div className="particles" aria-hidden="true">
      {items.map((p) => (
        <span
          key={p.id}
          className="particle"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
            opacity: p.opacity,
          }}
        />
      ))}
    </div>
  );
}

export default function App() {
  const today = useMemo(() => new Date(), []);
  const reduced = usePrefersReducedMotion();

  const [opened, setOpened] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [secretUnlocked, setSecretUnlocked] = useState(false);
  const [holding, setHolding] = useState(false);

  const audioRef = useRef(null);

  // stage tilt
  const stageRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    if (reduced) return;
    const el = stageRef.current;
    if (!el) return;

    function onMove(e) {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const ry = clamp((px - 0.5) * 12, -9, 9);
      const rx = clamp((0.5 - py) * 12, -9, 9);
      setTilt({ rx, ry });
    }
    function onLeave() {
      setTilt({ rx: 0, ry: 0 });
    }
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
    };
  }, [reduced]);

  // reveal content shortly after open
  useEffect(() => {
    if (!opened) {
      setReveal(false);
      return;
    }
    const t = setTimeout(() => setReveal(true), 520);
    return () => clearTimeout(t);
  }, [opened]);

  // close on Escape
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape" && opened) closeLetter();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [opened]);

  // prevent scroll behind overlay
  useEffect(() => {
    if (!opened) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [opened]);

  async function fadeTo(target = 1, ms = 700) {
    const a = audioRef.current;
    if (!a) return;
    const start = a.volume ?? 1;
    const diff = target - start;
    const t0 = performance.now();

    return new Promise((resolve) => {
      function tick(t) {
        const p = clamp((t - t0) / ms, 0, 1);
        a.volume = clamp(start + diff * p, 0, 1);
        if (p >= 1) resolve();
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  async function openEnvelope() {
    if (opened) return;
    setOpened(true);
    setSecretUnlocked(false);

    if (musicEnabled && audioRef.current) {
      try {
        audioRef.current.currentTime = 0;
        audioRef.current.volume = 0;
        await audioRef.current.play();
        await fadeTo(0.92, 900);
      } catch {
        // ignore
      }
    }
  }

  async function closeLetter() {
    setOpened(false);
    setReveal(false);
    setHolding(false);

    if (audioRef.current) {
      try {
        await fadeTo(0, 380);
      } catch {}
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.volume = 1;
    }
  }

  async function restartMoment() {
    await closeLetter();
    setTimeout(() => openEnvelope(), 520);
  }

  // Hold-to-reveal secret
  useEffect(() => {
    if (!holding) return;
    const t = setTimeout(() => {
      setSecretUnlocked(true);
      setHolding(false);
    }, 1200);
    return () => clearTimeout(t);
  }, [holding]);

  const letterLines = [
    "Happy monthsary 23rd, baby.",
    "Pangilan na natin to baby im sure di mo alam kung ilan na zzz. Im just really grateful for having you",
    "Unbelievably lucky to have found someone who knows me, loves me, and make me laugh even in the most stupid and embarssing situations",
    "Thank you for being my favorite place in the world. Sadly, i cabt give you no gifts and im so sorry for it. wala nanaman akong effort na nilaan ngayon.",
    "Anyways, bawi ako sayo malapit na malapit nalang! I hope you feel loved,",
    "appreciated everyday, i might be lacking but i hope you know im wgiving my best. dana ne miras yapa kaku.",
    "I remember tuloy nung first monthsary natin nahiya akong sobra wala akong nabigay kahit ano man sayo, and then di pa ako marunong mag plan non hehe.",
    "But now thanks to you im so much better as a person now, i know it takes a lot of you just for me to become like this but im not gonna let your sacrifices and hardships come to waste.",
    "I will forever be grateful for you and for us to. You make life so liveable. You make everything shine.",
    "I love you so much baby, and i hope this little effort makes you smile kahit konti lang. Forever choosing you no matter the cirmustances."
  ];

  const memories = [
    { title: "Your laugh", body: "yung tipo ng tawang nahahawa ako for the rest of my day. you make everything lively." },
    { title: "The way you care", body: "Its a kind of care that makes me feel safe and loved. You are my home" },
    { title: "Us", body: "hehe kahit lagi mo kong inaaway, still us, yesterday, now, and forever." },
  ];

  // Put images in: public/photos/1.jpg, 2.jpg, 3.jpg (or .png)
  const photos = ["/photos/1.jpg", "/photos/2.jpg", "/photos/3.jpg"];

  return (
    <div className="app">
      <audio ref={audioRef} src="/music.mp3" preload="auto" loop />

      <div className="bg" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
      <Particles />

      <header className="header">
        <div className="badge">
          <span className="dot" />
          <span className="badgeText">
            ano kaya meron <strong>{formatDate(today)}</strong>
          </span>
        </div>

        <div className="controls">
          <label className="toggle">
            <input
              type="checkbox"
              checked={musicEnabled}
              onChange={(e) => setMusicEnabled(e.target.checked)}
            />
            <span className="toggleUi" />
            <span className="toggleText">Music</span>
          </label>
        </div>
      </header>

      <main className="stage" ref={stageRef}>
        <div
          className={`envelopeWrap ${opened ? "opened" : ""}`}
          style={{
            transform: reduced
              ? undefined
              : `translateY(-6px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          }}
        >
          <button className="envelope" onClick={openEnvelope} aria-label="Open this shit">
            <div className="envBack" aria-hidden="true" />

            <div className="envFront" aria-hidden="true">
              <div className="frontShine" />
              <div className="seal">
                <span className="sealHeart">❤</span>
              </div>

              <div className="frontText">
                <div className="toLine">for my baby</div>
                <div className="fromLine"></div>
                <div className="tapHint">click this shit</div>
              </div>
            </div>

            <div className="flap" aria-hidden="true" />
          </button>

          <div className="floor" aria-hidden="true" />
        </div>
      </main>

      {/* Fullscreen folding letter */}
      <div className={`letterOverlay ${opened ? "show" : ""}`} role="dialog" aria-modal="true">
        <button className="overlayBackdrop" aria-label="Close letter" onClick={closeLetter} />

        <div className={`foldWrap ${opened ? "open" : ""} ${reveal ? "reveal" : ""}`}>
          {/* Tri-fold panels for "paper unfolding" vibe */}
          <div className="foldPanel left" aria-hidden="true" />
          <div className="foldPanel right" aria-hidden="true" />

          <div className="letterSheet">
            <div className="letterHeader">
              <div className="letterHeaderTitle">
                <Typewriter text={letterLines[0]} start={reveal} speed={22} />
              </div>
              <div className="letterHeaderActions">
                <button className="ghost" onClick={restartMoment}>
                  Restart
                </button>
                <button className="ghost" onClick={closeLetter}>
                  Close
                </button>
              </div>
            </div>

            <div className="letterContent">
              <div className="letterSubtitle">
                <Typewriter
                  text=""
                  start={reveal}
                  speed={14}
                />
              </div>

              <div className="lines">
                {letterLines.slice(1).map((t, idx) => (
                  <p key={idx} className="line">
                    <Typewriter text={t} start={reveal} speed={10} />
                  </p>
                ))}
              </div>

              <div className="divider" />

              <div className="sectionTitle">Little things I love</div>
              <div className="cards">
                {memories.map((m) => (
                  <div className="card" key={m.title}>
                    <div className="cardTitle">{m.title}</div>
                    <div className="cardBody">{m.body}</div>
                  </div>
                ))}
              </div>

              <div className="divider" />

              <div className="sectionTitle">Random shit (photos)</div>
              <div className="gallery">
                {photos.map((src) => (
                  <a key={src} href={src} target="_blank" rel="noreferrer" className="shot">
                    <img src={src} alt="memory" loading="lazy" />
                    <span className="shotGlow" aria-hidden="true" />
                  </a>
                ))}
              </div>
              <div className="galleryHint">
               
              </div>

              <div className="divider" />

              <div className="sectionTitle">Lastly</div>
              <div className="holdBox">
                <button
                  className={`holdHeart ${holding ? "holding" : ""} ${
                    secretUnlocked ? "done" : ""
                  }`}
                  onMouseDown={() => setHolding(true)}
                  onMouseUp={() => setHolding(false)}
                  onMouseLeave={() => setHolding(false)}
                  onTouchStart={() => setHolding(true)}
                  onTouchEnd={() => setHolding(false)}
                  aria-label="Malwat a pindut"
                >
                  ❤
                  <span className="holdRing" aria-hidden="true" />
                </button>
                <div className="holdText">
                  <div className="holdTitle">Pindutan me tang pusu</div>
                  <div className="holdSub">
                    {secretUnlocked ? (
                      <span className="secretLine">
                        Love is real, and you prove that to me. It all heals when you are around me, you are the most precious person and god knows how much i love you.
                      </span>
                    ) : (
                      "Pindutan meng malwat abe ko."
                    )}
                  </div>
                </div>
              </div>

              <div className="divider" />

              <div className="closing">
                <div className="closingLine">
                  <span className="sig">— baby love mo foreber</span>
                  <span className="heartPulse" aria-hidden="true">
                    ❤
                  </span>
                </div>

                <div className="audioHint">
                  
                </div>

                <div className="audioControls">
                  <button
                    className="ghost"
                    onClick={async () => {
                      if (!audioRef.current) return;
                      try {
                        await audioRef.current.play();
                        await fadeTo(0.92, 500);
                      } catch {}
                    }}
                  >
                    Play
                  </button>
                  <button
                    className="ghost"
                    onClick={async () => {
                      if (!audioRef.current) return;
                      try {
                        await fadeTo(0, 350);
                      } catch {}
                      audioRef.current.pause();
                    }}
                  >
                    Pause
                  </button>
                </div>
              </div>
            </div>

            <div className="letterBottom" aria-hidden="true">
              <div className="sparkleLine" />
            </div>
          </div>
        </div>
      </div>

      <footer className="footer">
        <div className="footerNote">
          
        </div>
      </footer>
    </div>
  );
}