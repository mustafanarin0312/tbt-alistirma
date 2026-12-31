import {useRef,useState} from 'react'
import {post} from './post'
const title=a=>a.mode==='review'?'Yanlış tekrarı':a.mode==='mixed'?'Karışık':a.week+'. hafta'
function History({student,account,weeks,filter}){
 const [rows,set]=useState(null)
 async function load(){
   set(null)
   try{set(await post('history',{student,account}))}catch{set(false)}
 }
 return <details onToggle={e=>{if(e.currentTarget.open)load()}}>
 <summary>Detay</summary>
 {!rows?rows===false?<button onClick={load}>Tekrar yükle</button>:'Yükleniyor…':rows.filter(a=>!filter||filter===String(a.week)||filter===a.mode).map(a=>
 <details key={a.id}><summary>{title(a)} · {new Date(a.started_at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})} · {a.finished_at?'Tamamlandı':'Yarım'} · {a.score} doğru / {a.answers.length} yanıt</summary>
 {a.answers.map(r=>{
 const [n,i]=r.key.split('-').map(Number),q=weeks.find(w=>w.n===n).qs[i-1]
 return <article key={r.key}><b>{n}. hafta · Soru {i}</b> {q.s}
 <div style={{color:r.correct?'var(--ok)':'var(--no)'}}>{r.correct?'✓ Doğru':'✗ Yanlış'} · {q.o[r.picked]}</div>
 {!r.correct&&<div>Doğru cevap · {q.o[q.a]}</div>}</article>
 })}</details>)}
 </details>
}
function ReportDialog({dept,test,filter,data,search}){
 const dialog=useRef(null)
 const [only,setOnly]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false)
 const rows=only?data.filter(s=>Number(s.tries)>0):data
 async function download(){
  setBusy(true)
  setError(false)
  try{
   const {downloadReport}=await import('./reportPdf')
   await downloadReport({dept,test,filter,rows,search,only})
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
   <h2 id="reportTitle">Öğrenci sonuç raporu</h2>
   <p className="soft">Raporda ekrandaki filtreler kullanılır.</p>
   <dl>
    <dt>Bölüm</dt><dd>{dept}</dd>
    <dt>Test</dt><dd>{test}</dd>
    {search&&<><dt>Arama</dt><dd>{search}</dd></>}
    <dt>Öğrenci</dt><dd>{rows.length}</dd>
   </dl>
   <label><input type="checkbox" checked={only} disabled={busy} onChange={e=>setOnly(e.target.checked)}/> Yalnızca teste katılanları dahil et</label>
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
 const list=students.filter(s=>s.department===dept&&(s.login+' '+s.full_name).toLocaleLowerCase('tr').includes(term.trim().toLocaleLowerCase('tr')))
 const data=list.map(s=>{
 const a=stats.find(a=>a.student===s.login&&(String(a.week)===filter||a.mode===filter))
 return {...s,...a}
 })
 return <>
 <div className="reportHeading">
 <h1>Test sonuçları</h1>
 <ReportDialog dept={dept} test={title({mode:filter,week:filter})} filter={filter} data={data} search={term.trim()}/>
 </div>
 <div className="filters">
 <label>Bölüm<select value={dept} onChange={e=>D(e.target.value)}>{departments.map(d=><option key={d}>{d}</option>)}</select></label>
 <label>Test<select value={filter} onChange={e=>F(e.target.value)}>{weeks.map(w=><option key={w.n} value={w.n}>{w.n}. hafta</option>)}<option value="mixed">Karışık</option><option value="review">Yanlış tekrarı</option></select></label>
 <label>Öğrenci ara<input placeholder="Ad veya numara" value={term} onChange={e=>T(e.target.value)}/></label></div>
 <p className="soft">{weeks.find(w=>String(w.n)===filter)?.title}</p>
 <p>{data.length} öğrenci · {data.filter(s=>s.tries).length} katılımcı · {data.reduce((v,s)=>v+Number(s.completed||0),0)} tamamlanan test</p>
 <div className="tbl"><table><thead><tr>{['Öğrenci','Bölüm / Sınıf','Deneme','Tamamlanan','Yanıt','En iyi','Cevaplar'].map(t=><th key={t}>{t}</th>)}</tr></thead>
 <tbody>{data.map(s=><tr key={s.login}><td>{s.full_name}<small>{s.login}</small></td><td>{s.department} · {s.grade}</td><td>{s.tries||0}</td><td>{s.completed||0}</td><td>{s.answered||0}</td><td>{s.best==null||filter==='review'?'—':s.best+'/20'}</td>
 <td>{s.tries?<History key={filter} student={s.login} account={user.login} weeks={weeks} filter={filter}/>:'—'}</td></tr>)}</tbody></table></div>
 {!data.length&&<p>Öğrenci bulunamadı.</p>}
 </>
}
