import {useEffect,useRef,useState} from 'react'
import {post} from './post'
import {testName,attemptDate} from './attempts'
function History({student,account,weeks,filter,id}){
 const [rows,set]=useState(null)
 const [open,setOpen]=useState(false)
 const [retry,setRetry]=useState(0)
 useEffect(()=>{
  if(!open)return
  const request=new AbortController()
  const timer=setTimeout(()=>request.abort(),15000)
  let active=true
  set(null)
  post('history',{student,account,id},request.signal)
   .then(data=>{if(active)set(data)})
   .catch(()=>{if(active)set(false)})
   .finally(()=>clearTimeout(timer))
  return ()=>{
   active=false
   clearTimeout(timer)
   request.abort()
  }
 },[open,retry,student,account,id])
 const matches=rows&&rows.filter(a=>!filter||filter===String(a.week)||filter===a.mode)
 return <details onToggle={e=>{
  if(e.target===e.currentTarget)setOpen(e.currentTarget.open)
 }}>
 <summary>Detay</summary>
 {open&&(rows===null?<p role="status">Yükleniyor…</p>:rows===false?
  <div role="alert">Cevaplar yüklenemedi. <button onClick={()=>setRetry(n=>n+1)}>Tekrar yükle</button></div>:
  !matches.length?<p>Deneme bulunamadı.</p>:matches.map((a,i,group)=>id?
   <Answers key={a.id} answers={a.answers} weeks={weeks}/>:
   <details key={a.id}><summary>{testName(a)} · {group.length-i}. deneme · {attemptDate(a.started_at)} · {a.finished_at?'Tamamlandı':'Yarım'} · {a.score} doğru · {a.answers.length-a.score} yanlış · {a.total-a.answers.length} boş</summary>
    <Answers answers={a.answers} weeks={weeks}/>
   </details>))}
 </details>
}
function Answers({answers,weeks}){
 return answers.map(r=>{
 const [n,i]=r.key.split('-').map(Number),q=weeks.find(w=>w.n===n).qs[i-1]
 return <article key={r.key}><b>{n}. hafta · Soru {i}</b> {q.s}
 <div style={{color:r.correct?'var(--ok)':'var(--no)'}}>{r.correct?'✓ Doğru':'✗ Yanlış'} · {q.o[r.picked]}</div>
 {!r.correct&&<div>Doğru cevap · {q.o[q.a]}</div>}</article>
 })
}
function ReportDialog({dept,test,filter,data,search,attempts=false}){
 const dialog=useRef(null)
 const [only,setOnly]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false)
 const rows=only&&!attempts?data.filter(s=>Number(s.tries)>0):data
 async function download(){
  setBusy(true)
  setError(false)
  try{
   const {downloadReport}=await import('./reportPdf')
   await downloadReport({dept,test,filter,rows,search,only:only&&!attempts,attempts})
   dialog.current.close()
  }catch{
   setError(true)
  }finally{setBusy(false)}
 }
 return <>
  <button className="go reportButton" disabled={!data.length} onClick={()=>{setOnly(false);setError(false);dialog.current.showModal()}}>
   <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>
   PDF raporu al
  </button>
  <dialog className="reportDialog" ref={dialog} aria-labelledby="reportTitle" onCancel={e=>{if(busy)e.preventDefault()}}>
   <h2 id="reportTitle">{attempts?'Deneme raporu':'Öğrenci sonuç raporu'}</h2>
   <p className="soft">Raporda ekrandaki filtreler kullanılır.</p>
   <dl>
    <dt>Bölüm</dt><dd>{dept}</dd>
    <dt>Test</dt><dd>{test}</dd>
    {search&&<><dt>Arama</dt><dd>{search}</dd></>}
    <dt>Öğrenci</dt><dd>{new Set(rows.map(s=>s.login)).size}</dd>
    {attempts&&<><dt>Deneme</dt><dd>{rows.length}</dd></>}
   </dl>
   {!attempts&&<label><input type="checkbox" checked={only} disabled={busy} onChange={e=>setOnly(e.target.checked)}/> Yalnızca teste katılanları dahil et</label>}
   {!rows.length&&<p role="status">Bu testte henüz katılımcı yok.</p>}
   {error&&<p role="alert">PDF oluşturulamadı. Lütfen tekrar deneyin.</p>}
   <div className="row">
    <button disabled={busy} onClick={()=>dialog.current.close()}>Vazgeç</button>
    <button className="go" disabled={busy||!rows.length} onClick={download}>{busy?'Hazırlanıyor…':'PDF indir'}</button>
   </div>
  </dialog>
 </>
}
export default function Reports({students,stats,weeks,user}){
 const departments=[...new Set(students.map(s=>s.department))].sort((a,b)=>a.localeCompare(b,'tr'))
 const [dept,D]=useState(departments[0]??''),[filter,F]=useState('1'),[term,T]=useState('')
 const [attempts,showAttempts]=useState(false)
 const [results,setResults]=useState(null)
 const [refresh,reload]=useState(0)
 useEffect(()=>{
  if(!attempts||!dept)return
  let active=true
  setResults(null)
  post('attempts',{account:user.login,department:dept}).then(
   rows=>{if(active)setResults({dept,rows})},
   ()=>{if(active)setResults({dept,error:true})}
  )
  return ()=>{active=false}
 },[attempts,dept,user.login,refresh])
 const list=students.filter(s=>s.department===dept&&(s.login+' '+s.full_name).toLocaleLowerCase('tr').includes(term.trim().toLocaleLowerCase('tr')))
 const data=list.map(s=>{
 const a=stats.find(a=>a.student===s.login&&(String(a.week)===filter||a.mode===filter))
 return {...s,...a}
 }).sort((a,b)=>Number(b.tries??0)-Number(a.tries??0))
 const byLogin=new Map(list.map(s=>[s.login,s]))
 const current=results?.dept===dept?results:null
 const entries=(current?.rows??[]).filter(a=>byLogin.has(a.student)&&
  (filter==='all'||String(a.week)===filter||a.mode===filter)).map(a=>({...byLogin.get(a.student),...a}))
 const test=filter==='all'?'Tüm testler':testName({mode:filter,week:filter})
 return <>
 <div className="reportHeading">
 <h1>Test sonuçları</h1>
 <ReportDialog dept={dept} test={test} filter={filter} data={attempts?entries:data} search={term.trim()} attempts={attempts}/>
 </div>
 <div className="tabs reportTabs">
  <button aria-pressed={!attempts} onClick={()=>{showAttempts(false);if(filter==='all')F('1')}}>Öğrenci özeti</button>
  <button aria-pressed={attempts} onClick={()=>{if(!attempts){setResults(null);showAttempts(true);F('all')}}}>Denemeler</button>
 </div>
 <div className="filters">
 <label>Bölüm<select value={dept} onChange={e=>D(e.target.value)}>{departments.map(d=><option key={d}>{d}</option>)}</select></label>
 <label>Test<select value={filter} onChange={e=>F(e.target.value)}>{attempts&&<option value="all">Tüm testler</option>}{weeks.map(w=><option key={w.n} value={w.n}>{w.n}. hafta</option>)}<option value="mixed">Karışık</option><option value="review">Yanlış tekrarı</option></select></label>
 <label>Öğrenci ara<input placeholder="Ad veya numara" value={term} onChange={e=>T(e.target.value)}/></label></div>
 <p className="soft">{weeks.find(w=>String(w.n)===filter)?.title}</p>
 {attempts?<section>
 <div className="reportHeading">
 <p role="status">{!current?'Denemeler yükleniyor…':current.error?'Denemeler yüklenemedi.':entries.length?
  new Set(entries.map(a=>a.student)).size+' öğrenci · '+entries.length+' deneme · '+entries.filter(a=>a.finished_at).length+' tamamlandı':'Bu filtrelere uygun deneme yok.'}</p>
 <button disabled={!current} onClick={()=>reload(n=>n+1)}>Yenile</button>
 </div>
 {!!entries.length&&<div className="tbl"><table className="attemptTable"><thead><tr>
 {['Öğrenci','Test','Deneme','Başlangıç','Doğru','Yanlış','Boş','Durum','Cevaplar'].map(t=><th key={t}>{t}</th>)}
 </tr></thead><tbody>
 {entries.map(a=><tr key={a.id}>
 <td>{a.full_name}<small>{a.login} · {a.grade}. sınıf</small></td>
 <td>{a.test}</td><td>{a.number}</td><td>{attemptDate(a.started_at)}</td>
 <td style={{color:'var(--ok)'}}>{a.correct}</td><td style={{color:'var(--no)'}}>{a.wrong}</td><td>{a.blank}</td>
 <td>{a.finished_at?'Tamamlandı':'Yarım'}</td>
 <td><History id={a.id} student={a.student} account={user.login} weeks={weeks}/></td>
 </tr>)}
 </tbody></table></div>}
 </section>:<>
 <p>{data.length} öğrenci · {data.filter(s=>s.tries).length} katılımcı · {data.reduce((v,s)=>v+Number(s.completed||0),0)} tamamlanan test</p>
 <div className="tbl"><table><thead><tr>{['Öğrenci','Bölüm / Sınıf','Deneme','Tamamlanan','Yanıt','En iyi','Cevaplar'].map(t=><th key={t}>{t}</th>)}</tr></thead>
 <tbody>{data.map(s=><tr key={s.login}><td>{s.full_name}<small>{s.login}</small></td><td>{s.department} · {s.grade}</td><td>{s.tries||0}</td><td>{s.completed||0}</td><td>{s.answered||0}</td><td>{s.best==null||filter==='review'?'—':s.best+'/20'}</td>
 <td>{s.tries?<History key={filter} student={s.login} account={user.login} weeks={weeks} filter={filter}/>:'—'}</td></tr>)}</tbody></table></div>
 {!data.length&&<p>Öğrenci bulunamadı.</p>}
 </>}
 </>
}
