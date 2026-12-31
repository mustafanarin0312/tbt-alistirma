export async function post(action,body={},signal) {
 const res=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-TBT':'1'},body:JSON.stringify(body),signal})
 if(res.status===401&&action!=='login')location.reload()
 if(!res.ok)throw new Error(String(res.status))
 return res.json()
}
