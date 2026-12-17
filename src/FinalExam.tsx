import { useEffect, useState } from 'react'
import { BookOpen, Check, ChevronRight, GraduationCap, Lightbulb } from 'lucide-react'
import data from './data/finalExam.json'
import './finalExam.css'

type Mode = 'roadmap' | 'guide' | 'practice'
type Question = typeof data.questions[number]
type GuideItem = [string, string, (string | null)?, GuideItem[]?]
type Progress = Record<string, 'correct' | 'reviewed'>
const key = 'database-dojo-final-v1'
function load(): Progress {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}')
    return Object.fromEntries(data.questions.filter(q => value?.[q.id] === 'correct' || value?.[q.id] === 'reviewed').map(q => [q.id, value[q.id]]))
  } catch { return {} }
}

function GuideBullet({ item }: { item: GuideItem }) {
  return <li><span>{item[0]}</span><details><summary>Show answer</summary><p>{item[1]}</p>{item[2] && <pre>{item[2]}</pre>}</details>{item[3] && <ul>{item[3].map(child => <GuideBullet key={child[0]} item={child}/>)}</ul>}</li>
}

function PracticeCard({ q, status, onDone }: { q: Question; status?: string; onDone: (value: 'correct' | 'reviewed') => void }) {
  const [selected, setSelected] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const [hints, setHints] = useState(0)
  const [reveal, setReveal] = useState(false)
  const [draft, setDraft] = useState('')
  const right = checked && selected === q.correct
  return <article className="final-card" id={'final-question-'+q.id}>
    <div className="final-meta"><span>{q.options.length ? 'KNOWLEDGE CHECK' : 'WRITTEN RESPONSE · SELF-GRADED'}</span>{status && <span className="final-done"><Check size={14}/> {status === 'correct' ? 'Solved' : 'Reviewed'}</span>}</div>
    <h3>{q.title}</h3><p>{q.prompt}</p>
    {q.options.length ? <fieldset className="final-options"><legend className="final-sr">Choose one answer</legend>{q.options.map((option,i) => <label key={i} className={checked && selected === i ? right ? 'final-right' : 'final-wrong' : ''}><input type="radio" name={q.id} checked={selected === i} onChange={() => {setSelected(i);setChecked(false)}}/><span>{option}</span></label>)}</fieldset> : <textarea className="final-draft" aria-label={'Your answer to '+q.title} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Write your reasoning or JSON / pipeline here, as you would on paper." rows={5}/>}
    <div className="final-actions">{q.options.length > 0 && <button className="final-primary" disabled={selected===null} onClick={()=>{setChecked(true);if(selected===q.correct)onDone('correct');else setHints(n=>Math.max(n,1))}}>Check answer</button>}<button disabled={hints>=q.hints.length} onClick={()=>setHints(n=>Math.min(n+1,q.hints.length))}><Lightbulb size={15}/> {hints>=q.hints.length?'All hints shown':'Next hint'}</button><button onClick={()=>setReveal(v=>!v)}>{reveal?'Hide answer':'Show answer'}</button></div>
    {checked && <div role="status" className={right?'final-feedback final-right':'final-feedback final-wrong'}>{right?'Correct! Read the reasoning below.':'Not quite. Use the hints, try another answer, or reveal the worked solution.'}</div>}
    {hints>0 && <ol className="final-hints">{q.hints.slice(0,hints).map(h=><li key={h}>{h}</li>)}</ol>}
    {(reveal||right) && <div className="final-solution"><strong>{q.correct!==null ? 'Correct answer: '+q.options[q.correct] : 'Model answer and reasoning'}</strong><p>{q.why}</p>{q.code && <pre>{q.code}</pre>}{!right && <button onClick={()=>onDone('reviewed')}>Mark as reviewed</button>}</div>}
  </article>
}

export default function FinalExam({ mode, navigate }: { mode: Mode; navigate: (mode: Mode)=>void }) {
  const [progress,setProgress] = useState<Progress>(load)
  const [topic,setTopic] = useState('all')
  const [active,setActive] = useState(data.lessons[0].id)
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(progress))}catch{/* storage unavailable */}},[progress])
  const lesson = data.lessons.find(l=>l.id===active) || data.lessons[0]
  const solved = data.questions.filter(q=>progress[q.id]==='correct').length
  const reviewed = data.questions.filter(q=>progress[q.id]==='reviewed').length
  const count = (id:string)=>data.questions.filter(q=>q.topic===id)
  const done = (id:string)=>count(id).filter(q=>progress[q.id]).length
  const update = (id:string,value:'correct'|'reviewed')=>setProgress(p=>({...p,[id]:p[id]==='correct'?'correct':value}))
  const goPractice=(id:string)=>{setTopic(id);navigate('practice')}
  return <div className="final-exam">
    <div className="view-heading"><div className="eyebrow"><span className="eyebrow-dot"/> CECS 323 · MODULE 4</div><h1>{mode==='guide'?'Final Exam Study Guide':mode==='practice'?'NoSQL Exam Practice':'Final Exam Review'}<span className="h1-dot">.</span></h1><p>{mode==='guide'?'Every study-guide bullet, with an answer you can reveal.':mode==='practice'?'Think on paper first, then check your reasoning with progressive hints.':'Master MongoDB document design and aggregation, from fundamentals to complete exam pipelines.'}</p></div>
    <nav className="final-tabs" aria-label="Final exam navigation">{([['roadmap','Learning roadmap'],['guide','Study guide'],['practice','Practice problems']] as const).map(([id,label])=><button key={id} aria-current={mode===id?'page':undefined} className={mode===id?'final-primary':''} onClick={()=>{if(id==='practice')setTopic('all');navigate(id)}}>{label}</button>)}</nav>
    {mode!=='guide' && <section className="final-progress"><div><GraduationCap size={22}/><strong>{solved} solved · {reviewed} reviewed · {data.questions.length-solved-reviewed} remaining</strong></div><div className="progress-bar"><div style={{width:100*(solved+reviewed)/data.questions.length+'%'}}/></div><small>Progress is stored on this browser. Written responses are self-graded; revealing an answer does not automatically count as solved.</small></section>}
    {mode==='guide' && <section className="final-card final-guide"><h2>Module 4: NoSQL Databases</h2><ul>{(data.guide as GuideItem[]).map(item=><GuideBullet key={item[0]} item={item}/>)}</ul></section>}
    {mode==='roadmap' && <div className="final-roadmap"><aside className="final-card final-roadmap-nav"><h2>Learning roadmap</h2>{data.lessons.map((l,i)=><button key={l.id} className={active===l.id?'final-active':''} onClick={()=>setActive(l.id)}><span className="final-index">{i+1}</span><span>{l.title}<small>{done(l.id)}/{count(l.id).length} completed</small></span>{done(l.id)===count(l.id).length?<Check size={17} className="done-icon"/>:<ChevronRight size={16}/>}</button>)}</aside><section className="final-card final-lesson"><div className="final-meta"><span><BookOpen size={15}/> LECTURE SLIDES {lesson.pages}</span></div><h2>{lesson.title}</h2><p>{lesson.concept}</p><h3>Worked example</h3><pre>{lesson.example}</pre><h3>Reason through it</h3><ol>{lesson.steps.map(s=><li key={s}>{s}</li>)}</ol><div className="final-hints"><strong>Common exam trap</strong><p>{lesson.trap}</p></div><div className="final-actions"><button className="final-primary" onClick={()=>goPractice(lesson.id)}>Practice this topic <ChevronRight size={16}/></button><button onClick={()=>setActive(data.lessons[(data.lessons.findIndex(l=>l.id===active)+1)%data.lessons.length].id)}>Next lesson</button></div></section></div>}
    {mode==='practice' && <><div className="final-filter"><label>Topic <select value={topic} onChange={e=>setTopic(e.target.value)}><option value="all">All topics</option>{data.lessons.map(l=><option key={l.id} value={l.id}>{l.title}</option>)}</select></label><span>{data.questions.filter(q=>topic==='all'||q.topic===topic).length} problems</span></div><div className="final-questions">{data.questions.filter(q=>topic==='all'||q.topic===topic).map(q=><PracticeCard key={q.id} q={q} status={progress[q.id]} onDone={value=>update(q.id,value)}/>)}</div></>}
    <p className="final-source">Based on the supplied CECS 323 final review guide and NoSQL lecture slides (95 pages). Practice data and problems are original; Homework 9 and Project 3 Canvas justifications were not supplied. This section uses immediate knowledge checks and model answers, not a live MongoDB server.</p>
  </div>
}
