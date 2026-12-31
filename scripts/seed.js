import fs from 'node:fs'
import {query,close,hash,verify} from '../lib/db.js'
import {departments} from '../lib/departments.js'

try {
 const rows=JSON.parse(fs.readFileSync('.private/students.json','utf8'))
 if(!process.env.FACULTY_PASSWORD || !rows.length || new Set(rows.map(r=>r[0])).size!==rows.length) throw Error('Eksik veya yinelenen veri')
 for(const sql of fs.readFileSync('schema.sql','utf8').split(';').filter(x=>x.trim())) await query(sql)
 const users=[]
 for(const [no,name,grade,code] of rows){
   if(!departments[code]||!name||!grade||!/^\d{9}$/.test(no)) throw Error('Kayıt hatası')
   const password=name[0].toLocaleUpperCase('tr')+no.slice(-4)+'!'+code
   users.push([no,'student',await hash(password),name,grade,departments[code]])
 }
 users.push(['mnarin@bingol.edu.tr','faculty',await hash(process.env.FACULTY_PASSWORD),null,null,null])
 const values=users.map((row,i)=>'('+row.map((_,j)=>'$'+(6*i+j+1)).join(',')+')')
 await query('INSERT INTO tbt_users(login,role,password_hash,full_name,grade,department) VALUES '+values.join(',')+' ON CONFLICT(login) DO NOTHING',users.flat())
 const saved=await query('SELECT * FROM tbt_users')
 for(const [login,role,,full_name,grade,department] of users){
   const u=saved.find(r=>r.login===login)
   if(!u||u.role!==role||u.full_name!==full_name||u.grade!==grade||u.department!==department) throw Error('Kayıt uyuşmazlığı')
 }
 console.log('Doğrulanan hesap sayısı',users.length)
} finally {await close()}
