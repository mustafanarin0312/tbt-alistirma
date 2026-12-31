import pg from 'pg'
import {randomBytes, scrypt, timingSafeEqual, createHash} from 'node:crypto'
import {promisify} from 'node:util'

const derive = promisify(scrypt)
const pool = globalThis.tbtPool ??= new pg.Pool({
  connectionString:process.env.DATABASE_URL, max:8, connectionTimeoutMillis:10000
})
pool.on('error', e => console.error('DB', e.code))
export const query = async (sql, args) => (await pool.query(sql,args)).rows
export const close = () => pool.end()
export const random = () => randomBytes(32).toString('hex')
export const digest = token => createHash('sha256').update(token).digest('hex')
export async function hash(password, salt=random()) {
  const key = await derive(password,salt,64,{N:32768,r:8,p:3,maxmem:67108864})
  return salt+':'+key.toString('hex')
}
export async function verify(password, saved) {
  const actual=await hash(password,saved?.split(':')[0])
  return !!saved && timingSafeEqual(Buffer.from(actual),Buffer.from(saved))
}
export async function current(req) {
  if(!req.cookies.tbt) return null
  const [user]=await query(`SELECT u.login,u.role,u.full_name,u.grade,u.department
    FROM tbt_sessions s JOIN tbt_users u ON u.login=s.account
    WHERE s.token=$1 AND s.expires_at>now()`,[digest(req.cookies.tbt)])
  return user??null
}
