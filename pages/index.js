import {useState,useRef,useEffect} from 'react'
import {current,query} from '../lib/db'
import bank from '../lib/weeks.json'
import {mountQuiz} from '../lib/quiz'
import {post} from '../lib/post'
import Reports from '../lib/Reports'
import {departments} from '../lib/departments'

export async function getServerSideProps({req,res}){
 res.setHeader('Cache-Control','private, no-store')
 const user=await current(req)
 if(!user)return {props:{}}
 if(user.role==='student'){
   const scores=await query("SELECT week,max(score) AS best FROM tbt_attempts WHERE student=$1 AND mode='weekly' AND finished_at IS NOT NULL GROUP BY week",[user.login])
   return {props:{user,weeks:bank,scores:Object.fromEntries(scores.map(s=>[s.week,s.best]))}}
 }
 const students=await query("SELECT login,full_name,grade,department FROM tbt_users WHERE role='student' ORDER BY full_name")
 const stats=await query(`SELECT student,week,mode,count(*) AS tries,count(finished_at) AS completed,
 max(score) FILTER (WHERE finished_at IS NOT NULL) AS best,sum(jsonb_array_length(answers)) AS answered
 FROM tbt_attempts GROUP BY student,week,mode`)
 return {props:{user,weeks:bank,students,stats}}
}

function InfoIcon(){
 return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
  <circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.4"/>
 </svg>
}

function PasswordField({faculty}){
 const [visible,setVisible]=useState(false)
 const help=useRef(null),trigger=useRef(null)
 useEffect(()=>{
  const box=help.current
  if(!box)return
  function position(){
   const rect=trigger.current.getBoundingClientRect()
   const x=rect.left+rect.width/2
   const left=Math.max(12,x-375)
   const above=rect.top-10
   const below=rect.bottom+10
   const flip=above<260&&window.innerHeight-below>above
   box.style.left=left+'px'
   box.style.setProperty('--tip',x-left+'px')
   box.style.setProperty('--space',Math.max(100,(flip?window.innerHeight-below:above)-12)+'px')
   box.style.top=flip?below+'px':'auto'
   box.style.bottom=flip?'auto':window.innerHeight-above+'px'
   box.classList.toggle('below',flip)
  }
  box.addEventListener('beforetoggle',position)
  window.addEventListener('resize',position)
  window.addEventListener('scroll',position)
  return ()=>{
   box.removeEventListener('beforetoggle',position)
   window.removeEventListener('resize',position)
   window.removeEventListener('scroll',position)
  }
 },[])
 return <>
  <label htmlFor="password" className="passwordLabel">Şifre</label>
  <div className="passwordField">
   <input id="password" name="password" type={visible?'text':'password'} autoComplete="current-password" placeholder="Şifreniz" required maxLength={256}/>
   <div className="passwordTools">
    {!faculty&&<button ref={trigger} type="button" popoverTarget="passwordHelp" aria-label="Standart şifre formatı"><InfoIcon/></button>}
    <button type="button" aria-label={visible?'Şifreyi gizle':'Şifreyi göster'} onClick={()=>setVisible(v=>!v)}>
     <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
      {visible&&<path d="M3 3l18 18"/>}
     </svg>
    </button>
   </div>
   {!faculty&&<aside ref={help} id="passwordHelp" popover="auto" aria-labelledby="helpTitle">
    <div className="helpBody">
     <strong id="helpTitle"><InfoIcon/>Standart Şifre Formatı</strong>
     <p>Sistem şifreniz aşağıdaki şablona göre oluşturulmuştur:</p>
     <code>[İsim İlk Harf] + [Öğrenci No Son 4 Hane] + ! + <br/>[Bölüm Kodu]</code>
     <p className="example">📌 <b>Örnek:</b> Mustafa (No: ...1016, Matematik.)<br/>➔ Şifre: <b>M1016!mt</b></p>
     <b>BÖLÜM KODLARI (KÜÇÜK HARF):</b>
     <dl>{Object.entries(departments).map(([code,name])=><div key={code}><dt>• {name}: </dt><dd>{code}</dd></div>)}</dl>
    </div>
   </aside>}
  </div>
 </>
}

function Login(){
 const [faculty,set]=useState(false), [busy,wait]=useState(false),[error,warn]=useState('')
 async function submit(e){
   e.preventDefault()
   wait(true);warn('')
   try{
    await post('login',{...Object.fromEntries(new FormData(e.currentTarget)),role:faculty?'faculty':'student'})
    location.replace('/')
   }catch(err){
    warn(err.message==='401'?'Giriş bilgilerini kontrol edip tekrar dene.':err.message==='429'?'Çok fazla deneme yapıldı. 10 dakika sonra tekrar dene.':'Bağlantı kurulamadı. Lütfen tekrar dene.')
    wait(false)
   }
 }
 return <main className="gate"><section>
 <div className="seal"><svg width="34" height="34" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M2 12 16 5l14 7-14 7zM7 15v8q9 7 18 0v-8M29 13v10"/></svg></div>
 <div className="uni">BİNGÖL ÜNİVERSİTESİ</div>
 <h1>Temel Bilgi Teknolojileri</h1>
 <p className="soft">Haftalık alıştırmalara erişmek için giriş yapın.</p>
 <div className="tabs">{['Öğrenci','Akademisyen'].map((label,i)=><button key={i} aria-pressed={faculty===!!i} disabled={busy} onClick={()=>{set(!!i);warn('')}}>{label}</button>)}</div>
 <form key={String(faculty)} onSubmit={submit}>
 <label>{faculty?'E-posta adresi':'Öğrenci numarası'}<input name="login" type={faculty?'email':'text'} inputMode={faculty?'email':'numeric'} autoComplete="username" placeholder={faculty?'E-posta adresiniz':'Öğrenci numaranız'} required/></label>
 <PasswordField faculty={faculty}/>
 {error&&<p role="alert">{error}</p>}
 <button className="go" disabled={busy}>{busy?'Giriş yapılıyor…':'Giriş yap'} <span>→</span></button>
 </form>
 </section></main>
}

export default function Page(props){
 const {user,weeks,scores}=props,ref=useRef(null)
 useEffect(()=>{
   if(ref.current)mountQuiz(ref.current,weeks,scores,user.login)
   const restore=e=>{if(e.persisted)location.reload()}
   window.addEventListener('pageshow',restore)
   return ()=>window.removeEventListener('pageshow',restore)
 },[user,weeks,scores])
 if(!user)return <Login/>
 const faculty=user.role==='faculty'
 return <main className={faculty?'wide':''}>
 <header><div><strong>{faculty?'Akademisyen paneli':user.full_name}</strong><small>{user.login}{!faculty&&' · '+user.department+' · '+user.grade+'. sınıf'}</small></div>
 <button onClick={async()=>{try{await post('logout');location.replace('/')}catch{alert('Çıkış yapılamadı. Tekrar deneyin.')}}}>Çıkış yap</button></header>
 {faculty?<Reports {...props}/>:<div ref={ref} aria-live="polite"/>}
 </main>
}
