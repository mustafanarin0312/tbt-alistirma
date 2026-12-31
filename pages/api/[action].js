import {current,digest,query,random,verify} from '../../lib/db'
import weeks from '../../lib/weeks.json'
import {summarize} from '../../lib/attempts'


const questions=new Map(weeks.flatMap(w=>w.qs.map((q,i)=>[w.n+'-'+(i+1),q])))
const fail=(res,status)=>res.status(status).json({error:true})
function cookie(res,token) {
 res.setHeader('Set-Cookie','tbt='+token+'; HttpOnly; SameSite=Lax; Path=/; Max-Age='+(token?28800:0)+(process.env.NODE_ENV==='production'?'; Secure':''))
}
async function login(res,{login,password,role}) {
 if(typeof login!=='string'||typeof password!=='string'||password.length>256||login.length>128)return fail(res,400)
 login=login.trim().toLowerCase()
 const [u]=await query(`SELECT password_hash,role,(failures>=6 AND last_failure>now()-interval '10 minutes') AS locked FROM tbt_users WHERE login=$1`,[login])
 if(u?.locked)return fail(res,429)
 if(!await verify(password,u?.password_hash)||u?.role!==role){
   if(u)await query(`UPDATE tbt_users SET failures=CASE WHEN last_failure>now()-interval '10 minutes' THEN failures+1 ELSE 1 END,last_failure=now() WHERE login=$1`,[login])
   return fail(res,401)
 }
 const token=random()
 await query('UPDATE tbt_users SET failures=0 WHERE login=$1',[login])
 await query("DELETE FROM tbt_sessions WHERE expires_at<=now()")
 await query("INSERT INTO tbt_sessions VALUES($1,$2,now()+interval '8 hours')",[digest(token),login])
 cookie(res,token)
 res.json({})
}
async function answer(res,student,{id,week,mode,plan,index,picked}){
 if(!Number.isInteger(index)||index<0||!Number.isInteger(picked)||picked<0||picked>4||
    !Array.isArray(plan)||plan.length>20||index>=plan.length||new Set(plan).size!==plan.length||
    !plan.every(k=>questions.has(k))||!['weekly','mixed','review'].includes(mode)||
    (mode!=='review'&&plan.length!==20)||
    (mode==='weekly'? !Number.isInteger(week)||!plan.every(k=>k.startsWith(week+'-')) : week!==0))
    return fail(res,400)
 if(typeof id!=='string'||!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id))return fail(res,400)
 const key=plan[index], correct=questions.get(key).a===picked
 const item={key,picked,correct,at:new Date().toISOString()}
 const args=[id,student,week,mode,JSON.stringify(plan),JSON.stringify([item]),Number(correct),index+1===plan.length]
 const result=index===0?
 await query(`INSERT INTO tbt_attempts(id,student,week,mode,plan,answers,score,finished_at)
 VALUES($1,$2,$3,$4,$5,$6,$7,CASE WHEN $8 THEN now() ELSE NULL END)
 ON CONFLICT(id) DO NOTHING RETURNING id`,args):
 await query(`UPDATE tbt_attempts SET answers=answers || $6::jsonb, score=score+$7,
 finished_at=CASE WHEN $8 THEN now() ELSE NULL END WHERE id=$1 AND student=$2 AND week=$3 AND mode=$4 AND plan=$5::jsonb
 AND jsonb_array_length(answers)=$9 AND finished_at IS NULL RETURNING id`,[...args,index])
 if(!result.length){
   const [existing]=await query('SELECT answers FROM tbt_attempts WHERE id=$1 AND student=$2 AND week=$3 AND mode=$4 AND plan=$5::jsonb',args.slice(0,5))
   if(existing?.answers[index]?.picked!==picked)return fail(res,409)
 }
 res.json({correct})
}
export default async function handler(req,res) {
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='POST'||req.headers['x-tbt']!=='1'||!req.body)return fail(res,400)
 const {action}=req.query
 try {
  if(action==='login')return await login(res,req.body)
  if(action==='logout'){
   await query('DELETE FROM tbt_sessions WHERE token=$1',[digest(req.cookies.tbt||'')])
   cookie(res,'')
   return res.json({})
  }
  const u=await current(req)
  if(!u||req.body.account!==u.login)return fail(res,401)
  if(action==='answer'&&u.role==='student')return await answer(res,u.login,req.body)
  if(action==='attempts'&&u.role==='faculty'){
   if(typeof req.body.department!=='string')return fail(res,400)
   const rows=await query(`SELECT a.id,a.student,a.week,a.mode,a.plan,a.score,a.started_at,a.finished_at,
    jsonb_array_length(a.answers) AS answered,
    row_number() OVER (PARTITION BY a.student,a.mode,a.week ORDER BY a.started_at,a.id) AS attempt_no
    FROM tbt_attempts a JOIN tbt_users u ON a.student=u.login
    WHERE u.role='student' AND u.department=$1 ORDER BY a.started_at DESC,a.id DESC`,[req.body.department])
   return res.json(rows.map(summarize))
  }
  if(action==='history'&&u.role==='faculty'){
   const rows=await query(`SELECT id,mode,week,answers,score,finished_at,started_at,jsonb_array_length(plan) AS total
    FROM tbt_attempts WHERE student=$1 AND ($2::uuid IS NULL OR id=$2) ORDER BY started_at DESC,id DESC`,[req.body.student,req.body.id??null])
   return res.json(rows)
  }
  return fail(res,403)
 } catch(e){console.error(action,e.code);return fail(res,500)}
}
