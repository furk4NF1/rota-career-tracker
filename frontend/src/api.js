export async function request(path,options={}){
  const response=await fetch('/api'+path,{...options,headers:{'Content-Type':'application/json','X-Rota-Client':'web',...options.headers},cache:'no-store'});
  if(!response.ok){
    const body=await response.json().catch(()=>({}));
    throw new Error(body.message||`İşlem tamamlanamadı (${response.status}). Tekrar dene.`);
  }
  return response.status===204?null:response.json();
}
