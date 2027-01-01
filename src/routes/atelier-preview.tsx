import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { ArrowRight, Ruler, Scissors, Sparkles } from 'lucide-react'

export const Route = createFileRoute('/atelier-preview')({
  head: () => ({
    meta: [
      { title: "The Making of AYO'S WEARS — Atelier Preview" },
      { name: 'description', content: "An immersive atelier experience by AYO'S WEARS." },
    ],
  }),
  component: AtelierPreview,
})

const chapters = [
  { number: '01', title: 'The measure of you.', copy: 'Every great piece begins with understanding the person who will wear it.', tag: 'THE CONSULTATION' },
  { number: '02', title: 'A pattern, made personal.', copy: 'Precision becomes form. Your measurements become the blueprint.', tag: 'THE BLUEPRINT' },
  { number: '03', title: 'Cut with intention.', copy: 'The finest cloth is handled with patience, purpose and a steady hand.', tag: 'THE CUT' },
  { number: '04', title: 'Every stitch matters.', copy: 'Craftsmanship lives in the details you may never see — and always feel.', tag: 'THE CRAFT' },
  { number: '05', title: 'Made to become yours.', copy: 'A considered fit. A confident presence. A piece that feels like you.', tag: 'THE REVEAL' },
]

function AtelierPreview() {
  const [progress, setProgress] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const update = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      setProgress(Math.min(1, Math.max(0, window.scrollY / max)))
    }
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(media.matches)
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const chapterIndex = Math.min(4, Math.floor(progress * 5))
  const chapter = chapters[chapterIndex]
  const reveal = progress > 0.88

  return (
    <main className="atelier-page">
      <div className="atelier-progress"><span style={{ transform: `scaleX(${progress})` }} /></div>
      <section className="atelier-stage" aria-label="The AYO'S WEARS atelier story">
        <div className="atelier-grain" />
        <div className="atelier-top">
          <Link to="/" className="atelier-brand">AYO’S WEARS</Link>
          <span>THE ART OF BESPOKE</span>
        </div>

        <div className="atelier-scene">
          <div className={`atelier-visual scene-${chapterIndex}`} aria-hidden="true">
            <div className="atelier-halo" />
            <div className="atelier-orbit orbit-one" />
            <div className="atelier-orbit orbit-two" />
            {chapterIndex === 0 && <div className="measure-visual"><Ruler /><div className="measure-line" /><span>CHEST · WAIST · LENGTH</span></div>}
            {chapterIndex === 1 && <div className="pattern-visual"><div className="pattern-paper"><span>AYO / CUSTOM BLOCK</span><i /><b /><em /></div><div className="pattern-dimensions">PRECISION · PROPORTION · FORM</div></div>}
            {chapterIndex === 2 && <div className="cut-visual"><Scissors /><div className="fabric-sheet" /><div className="cut-line" /></div>}
            {chapterIndex === 3 && <div className="stitch-visual"><div className="stitch-cloth" /><div className="stitch-track" /><Sparkles /></div>}
            {chapterIndex === 4 && <div className="reveal-visual"><img src="/img/traditional-men.png" alt="" /><div className="reveal-shade" /></div>}
            <div className="visual-caption">CRAFTED WITH PURPOSE <span>·</span> LAGOS, NIGERIA</div>
          </div>

          <div className="atelier-copy" key={chapterIndex}>
            <p className="atelier-eyebrow">{chapter.tag} <span>— {chapter.number}</span></p>
            <h1>{chapter.title}</h1>
            <p className="atelier-description">{chapter.copy}</p>
            <div className="atelier-rule"><span style={{ width: `${((chapterIndex + 1) / 5) * 100}%` }} /></div>
            <p className="atelier-counter">CHAPTER 0{chapterIndex + 1} <span>/ 05</span></p>
          </div>
        </div>

        <div className="atelier-bottom">
          <span>AN EXPERIENCE IN CRAFT</span>
          <span className="atelier-scroll-mark"><i /></span>
          <span>AYO’S WEARS © 2027</span>
        </div>
      </section>

      <section className={`atelier-finale ${reveal ? 'is-visible' : ''}`}>
        <div className="finale-image"><img src="/img/hero.png" alt="AYO'S WEARS luxury fashion" /></div>
        <div className="finale-content">
          <p className="atelier-eyebrow">THE FINISHED FORM</p>
          <h2>Wear the<br /><i>work of art.</i></h2>
          <p>Personal expression, shaped by exceptional craft.</p>
          <Link to="/login" className="atelier-enter">ENTER THE HOUSE <ArrowRight size={17} /></Link>
          <Link to="/" className="atelier-home">RETURN TO AYO’S WEARS</Link>
        </div>
      </section>
      <style>{`
        .atelier-page{background:#080d12;color:#f4f0e8;min-height:100vh;font-family:Manrope,system-ui,sans-serif}
        .atelier-progress{position:fixed;z-index:30;top:0;left:0;width:100%;height:2px;background:#ffffff12}.atelier-progress span{display:block;height:100%;background:#c5a46b;transform-origin:left}
        .atelier-stage{height:500vh;position:relative;background:radial-gradient(ellipse at 72% 45%,#1d2830 0%,#0b1117 43%,#070a0e 100%)}
        .atelier-stage:before{content:"";position:sticky;top:0;display:block;height:100vh;pointer-events:none;background:linear-gradient(90deg,#070a0e 0%,#070a0eaa 42%,transparent 100%);z-index:1}
        .atelier-grain{position:fixed;inset:0;z-index:2;pointer-events:none;opacity:.07;background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.55'/%3E%3C/svg%3E")}
        .atelier-top,.atelier-bottom{position:fixed;z-index:5;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:26px clamp(20px,5vw,76px);font-size:9px;letter-spacing:.24em;color:#c5bda9aa}
        .atelier-top{top:0}.atelier-bottom{bottom:0}.atelier-brand{font-family:Georgia,serif;font-size:17px;letter-spacing:.22em;color:#d7bd8d;text-decoration:none}
        .atelier-scene{position:sticky;top:0;height:100vh;margin-top:-100vh;z-index:3;display:grid;grid-template-columns:1fr 1fr;align-items:center;padding:90px clamp(22px,8vw,130px) 80px;overflow:hidden}
        .atelier-visual{height:min(68vh,650px);position:relative;display:grid;place-items:center;perspective:1000px}
        .atelier-halo{position:absolute;width:min(38vw,520px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#b89b6a22,transparent 68%);filter:blur(8px)}
        .atelier-orbit{position:absolute;border:1px solid #c5a46b30;border-radius:50%;transform:rotateX(68deg) rotateZ(-22deg)}
        .orbit-one{width:70%;height:48%;animation:orbit 22s linear infinite}.orbit-two{width:55%;height:75%;transform:rotateY(68deg) rotateZ(24deg);animation:orbit 28s linear infinite reverse}
        .visual-caption{position:absolute;bottom:2%;font-size:8px;letter-spacing:.28em;color:#b9aa8a}
        .atelier-copy{max-width:540px;position:relative;z-index:2;animation:copyIn .8s ease both}
        .atelier-eyebrow{font-size:9px;letter-spacing:.3em;color:#c5a46b;font-weight:700}.atelier-eyebrow span{color:#766c5c}
        .atelier-copy h1,.finale-content h2{font-family:Georgia,'Times New Roman',serif;font-size:clamp(46px,6.3vw,92px);font-weight:400;line-height:.96;letter-spacing:-.045em;margin:24px 0}
        .atelier-description{max-width:360px;color:#b9b9b5;font-size:14px;line-height:1.9}
        .atelier-rule{height:1px;background:#ffffff20;width:180px;margin-top:42px}.atelier-rule span{display:block;height:1px;background:#c5a46b;transition:width .5s}
        .atelier-counter{font-size:8px;letter-spacing:.22em;color:#c5a46b;margin-top:14px}.atelier-counter span{color:#777}
        .measure-visual{position:relative;width:52%;height:64%;border:1px solid #c5a46b65;border-radius:48% 48% 12% 12%;display:grid;place-items:center;color:#d4b77f;transform:rotateY(-13deg);box-shadow:25px 25px 80px #0008,inset 0 0 50px #c5a46b0b}
        .measure-visual svg{width:70px;height:70px;stroke-width:.7}.measure-line{position:absolute;left:-16%;right:-16%;top:45%;height:1px;background:#c5a46b;box-shadow:0 0 12px #c5a46b}.measure-visual span{position:absolute;bottom:13%;font-size:7px;letter-spacing:.2em}
        .pattern-visual{width:64%;height:76%;display:grid;place-items:center;transform:rotateY(-15deg) rotateZ(-4deg)}.pattern-paper{position:relative;width:76%;height:90%;background:linear-gradient(135deg,#d8c8a5,#a99775);color:#4a4030;padding:20px;box-shadow:25px 30px 60px #0009;clip-path:polygon(8% 0,100% 5%,93% 100%,0 94%)}
        .pattern-paper span{font:8px Georgia;letter-spacing:.18em}.pattern-paper i,.pattern-paper b,.pattern-paper em{position:absolute;display:block;border:1px dashed #665a43}.pattern-paper i{inset:17% 20% 8% 25%;border-radius:45% 45% 5% 5%}.pattern-paper b{width:55%;height:20%;left:22%;top:36%;border-radius:50%}.pattern-paper em{height:1px;left:8%;right:8%;top:58%;border-width:1px 0 0}
        .pattern-dimensions{position:absolute;bottom:-3%;font-size:7px;letter-spacing:.2em;color:#c5a46b}
        .cut-visual{position:relative;width:72%;height:62%;display:grid;place-items:center;transform:rotateY(-18deg)}.fabric-sheet{position:absolute;width:85%;height:80%;background:linear-gradient(135deg,#1b3850,#0b1a2a 55%,#38536a);clip-path:polygon(8% 0,100% 9%,88% 100%,0 84%);box-shadow:25px 30px 60px #000a}.fabric-sheet:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,#ffffff08 0 1px,transparent 1px 5px),repeating-linear-gradient(90deg,#ffffff08 0 1px,transparent 1px 5px)}.cut-visual svg{position:relative;z-index:2;width:76px;height:76px;color:#d4b77f;stroke-width:.8;transform:rotate(-25deg)}.cut-line{position:absolute;width:110%;height:1px;background:#d4b77f;transform:rotate(-32deg);box-shadow:0 0 14px #d4b77f}
        .stitch-visual{position:relative;width:76%;height:54%;display:grid;place-items:center;transform:rotateY(-20deg)}.stitch-cloth{width:100%;height:100%;background:linear-gradient(145deg,#263b4b,#0b1723);border:1px solid #b9a07855;box-shadow:20px 30px 60px #000a;position:relative}.stitch-cloth:before{content:"";position:absolute;inset:12%;border:1px dashed #c5a46b;clip-path:polygon(10% 0,90% 0,100% 100%,0 100%)}.stitch-track{position:absolute;left:12%;right:12%;top:50%;border-top:1px dashed #e0c18b;filter:drop-shadow(0 0 4px #c5a46b)}.stitch-visual svg{position:absolute;right:-10%;top:15%;color:#d4b77f;filter:drop-shadow(0 0 12px #c5a46b)}
        .reveal-visual{width:72%;height:82%;position:relative;transform:rotateY(-10deg);box-shadow:30px 35px 80px #000b;overflow:hidden}.reveal-visual img{width:100%;height:100%;object-fit:cover;filter:saturate(.75) contrast(1.08)}.reveal-shade{position:absolute;inset:0;background:linear-gradient(90deg,#080d12aa,transparent 65%),linear-gradient(0deg,#080d12aa,transparent 50%)}
        .atelier-finale{height:100vh;min-height:680px;position:relative;display:grid;place-items:center;overflow:hidden;background:#0b1016}.finale-image{position:absolute;inset:0}.finale-image img{width:100%;height:100%;object-fit:cover;object-position:center 30%;opacity:.46;filter:brightness(.65) saturate(.65)}.finale-image:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#080d12 0%,#080d12bb 45%,#080d1266 100%)}.finale-content{position:relative;z-index:2;width:min(1100px,86vw);padding:50px 0}.finale-content h2{font-size:clamp(64px,9vw,132px);margin:28px 0}.finale-content h2 i{color:#c5a46b;font-weight:400}.finale-content>p:not(.atelier-eyebrow){color:#c5c0b7;font-size:14px}.atelier-enter{display:inline-flex;align-items:center;gap:16px;margin-top:35px;padding:16px 23px;border:1px solid #c5a46b;color:#e2c48e;text-decoration:none;font-size:9px;letter-spacing:.22em;transition:.3s}.atelier-enter:hover{background:#c5a46b;color:#10151a}.atelier-home{display:block;margin-top:24px;color:#aaa;text-decoration:none;font-size:8px;letter-spacing:.2em}.atelier-scroll-mark{width:1px;height:30px;background:#ffffff30;position:relative}.atelier-scroll-mark i{position:absolute;top:0;left:0;width:1px;height:12px;background:#c5a46b;animation:scrollPulse 1.5s ease-in-out infinite}
        @keyframes orbit{to{transform:rotateX(68deg) rotateZ(338deg)}}@keyframes copyIn{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}@keyframes scrollPulse{to{transform:translateY(18px);opacity:0}}
        @media(max-width:700px){.atelier-scene{grid-template-columns:1fr;grid-template-rows:1fr auto;padding:85px 24px 100px;align-content:center}.atelier-visual{height:43vh;min-height:250px;order:0}.atelier-copy{order:1;margin-top:4px}.atelier-copy h1{font-size:clamp(45px,13vw,70px);margin:15px 0}.atelier-description{font-size:12px;max-width:310px}.atelier-rule{margin-top:22px}.atelier-top,.atelier-bottom{padding:20px}.atelier-top>span,.atelier-bottom>span{font-size:7px}.atelier-brand{font-size:14px}.visual-caption{font-size:6px}.measure-visual{width:43%;height:72%}.pattern-visual{width:58%;height:80%}.cut-visual{width:65%;height:65%}.stitch-visual{width:65%;height:55%}.reveal-visual{width:66%;height:80%}.atelier-finale{min-height:620px}.finale-content{width:86vw}.finale-content h2{font-size:clamp(62px,16vw,100px)}}
        @media(prefers-reduced-motion:reduce){.atelier-orbit,.atelier-scroll-mark i{animation:none}.atelier-copy{animation:none}}
      `}</style>
    </main>
  )
}
