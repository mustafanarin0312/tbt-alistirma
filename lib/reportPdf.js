import pdfMake from 'pdfmake/build/pdfmake.js'
import fonts from 'pdfmake/build/vfs_fonts.js'
import {departments} from './departments.js'
import {attemptDate} from './attempts.js'

pdfMake.addVirtualFileSystem(fonts)
const teal='#086863'
const muted='#536978'

export function createReport({dept,test,filter,rows,search,only,attempts=false}){
 const title=attempts?'Deneme raporu':'Öğrenci sonuç raporu'
 const review=filter==='review'
 const headers=['Öğrenci no','Ad soyad','Sınıf','Deneme','Tamamlanan','Yanıt']
 const widths=[62,'*',25,42,62,33]
 if(!review){
  headers.push('En iyi')
  widths.push(35)
 }
 if(attempts){
  headers.splice(0,headers.length,'Öğrenci no','Ad soyad','Sınıf','Test','Deneme','Başlangıç','Doğru','Yanlış','Boş','Durum')
  widths.splice(0,widths.length,58,'*',24,100,40,97,34,34,24,63)
 }
 const participants=attempts?new Set(rows.map(s=>s.login)).size:rows.filter(s=>Number(s.tries)>0).length
 const completed=attempts?rows.filter(s=>s.finished_at).length:rows.reduce((n,s)=>n+Number(s.completed||0),0)
 const date=new Date().toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'})
 const body=rows.map(s=>{
  const cells=attempts?[s.login,s.full_name,s.grade,s.test,s.number,attemptDate(s.started_at),s.correct,s.wrong,s.blank,s.finished_at?'Tamamlandı':'Yarım']:
   [s.login,s.full_name,s.grade,s.tries||0,s.completed||0,s.answered||0]
  if(!review&&!attempts)cells.push(s.best==null?'—':s.best+'/20')
  return cells.map((value,i)=>({text:String(value),alignment:i<2?'left':'center'}))
 })
 return pdfMake.createPdf({
  info:{title:dept+' · '+test+' · '+title},
  pageOrientation:attempts?'landscape':'portrait',
  pageSize:'A4',pageMargins:[34,54,34,52],
  defaultStyle:{fontSize:9,color:'#192c3a'},
  header:{columns:[{text:'BİNGÖL ÜNİVERSİTESİ',bold:true,color:teal},{text:'Temel Bilgi Teknolojileri   /   '+test,alignment:'right'}],margin:[34,23,34,0],color:muted},
  footer:(page,total)=>({columns:[{text:dept,width:'*'},{text:date+'   ·   '+page+' / '+total,alignment:'right',width:150}],margin:[34,14,34,0],color:muted,fontSize:8}),
  content:[
   {text:title,fontSize:20,bold:true},
   {text:dept+'   /   '+test,color:teal,fontSize:12,bold:true,margin:[0,5,0,10]},
   {text:[search&&'Arama: '+search,only&&'Yalnızca teste katılanlar'].filter(Boolean).join('   ·   '),color:muted},
   {text:rows.length+(attempts?' deneme':' öğrenci')+'     ·     '+participants+' katılımcı     ·     '+completed+' tamamlanan test',margin:[0,5,0,14],fontSize:11},
   {table:{headerRows:1,dontBreakRows:true,widths,body:[
     headers.map((text,i)=>({text,bold:true,color:'white',alignment:i<2?'left':'center'})),...body
    ]},
    layout:{hLineWidth:()=>0,vLineWidth:()=>0,paddingTop:()=>6,paddingBottom:()=>6,
      fillColor:i=>i===0?teal:i%2?'#edf5f5':'white'}},
   {text:attempts?'Boş sorular yanlış sayılmaz. Başlangıç zamanı ilk yanıtın kaydedildiği Türkiye saatidir.':'Deneme sayısına yarım kalan testler de dahildir. Yanıt sütunu tüm denemelerdeki cevap sayısını gösterir.'+
    (review?'':' En iyi puan yalnızca tamamlanan testlerden hesaplanır.'),color:muted,margin:[0,12,0,0]}
  ]
 })
}

export async function downloadReport(options){
 const code=Object.keys(departments).find(k=>departments[k]===options.dept)||'bolum'
 const test={all:'tum-testler',review:'yanlis-tekrari',mixed:'karisik'}[options.filter]||'hafta-'+options.filter
 const blob=await new Promise(resolve=>createReport(options).getBlob(resolve))
 const url=URL.createObjectURL(blob)
 const link=document.createElement('a')
 link.href=url
 link.download='TBT-'+code+'-'+test+(options.attempts?'-denemeler':'')+'.pdf'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
