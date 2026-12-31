export function testName(a){
 if(a.mode==='mixed')return 'Karışık'
 if(a.mode==='review'){
  const weeks=[...new Set(a.plan?.map(k=>Number(k.split('-')[0])))]
  return weeks.length===1?weeks[0]+'. hafta · Yanlış tekrarı':'Yanlış tekrarı'
 }
 return a.week+'. hafta'
}

export function summarize(a){
 const {id,student,week,mode,score,started_at,finished_at}=a
 return {
  id,student,week,mode,started_at,finished_at,test:testName(a),
  correct:score,wrong:a.answered-score,blank:a.plan.length-a.answered,
  total:a.plan.length,number:Number(a.attempt_no)
 }
}

export function attemptDate(timestamp){
 return new Date(timestamp).toLocaleString('tr-TR',{
  timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'medium'
 })
}
