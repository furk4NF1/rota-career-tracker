export const statuses = {
  SAVED: {label:'Kaydedildi', color:'slate', hint:'İlk adımı planla'},
  APPLIED: {label:'Başvuruldu', color:'blue', hint:'Yanıt bekleniyor'},
  INTERVIEW: {label:'Görüşme', color:'purple', hint:'Kendini göster'},
  OFFER: {label:'Teklif', color:'green', hint:'Yeni bir başlangıç'},
  REJECTED: {label:'Olumsuz', color:'rose', hint:'Yolculuk devam ediyor'}
};
export const jobTypes={INTERNSHIP:'Staj', FULL_TIME:'Tam zamanlı', PART_TIME:'Yarı zamanlı'};
export const modes={REMOTE:'Uzaktan', HYBRID:'Hibrit', OFFICE:'Ofiste'};
export function eventTitle(event){
  const label=value=>statuses[value]?.label||'Bilinmeyen durum';
  if(event.kind==='NOTE')return 'Gelişme notu';
  if(event.kind==='STATUS_CHANGED')return `${label(event.fromStatus)} → ${label(event.toStatus)}`;
  if(event.kind==='SNAPSHOT')return `Geçmiş takibi başladı · ${label(event.toStatus)}`;
  return `Rota’ya eklendi · ${label(event.toStatus)}`;
}
export const localDate=(date=new Date())=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
export const formatDate=(value,options={day:'numeric',month:'short'})=>value?new Intl.DateTimeFormat('tr-TR',options).format(new Date(value.length===10?value+'T12:00:00':value)):'Tarih yok';
export const blankApplication=()=>({company:'',position:'',jobType:'INTERNSHIP',workMode:'HYBRID',location:'',status:'SAVED',appliedOn:localDate(),interviewAt:'',link:'',notes:'',followUpOn:'',followUpNote:'',followUpDone:false});
export function followUpBucket(app,today=localDate()){
  if(!app.followUpOn)return null;
  if(app.followUpDone)return 'done';
  return app.followUpOn<today?'overdue':app.followUpOn===today?'today':'upcoming';
}
export function followUps(items,today=localDate()){
  const groups={overdue:[],today:[],upcoming:[],done:[]};
  for(const app of items){const bucket=followUpBucket(app,today);if(bucket)groups[bucket].push(app);}
  for(const rows of Object.values(groups)) rows.sort((a,b)=>a.followUpOn.localeCompare(b.followUpOn)||a.company.localeCompare(b.company,'tr-TR')||a.id-b.id);
  return groups;
}
export function filterApplications(items,search,status,type){
  const needle=search.trim().toLocaleLowerCase('tr-TR');
  return items.filter(a=>(!status||a.status===status)&&(!type||a.jobType===type)&&(!needle||`${a.company} ${a.position} ${a.location} ${a.notes}`.toLocaleLowerCase('tr-TR').includes(needle)));
}
export function upcomingInterviews(items,now=new Date()){
  return items.filter(a=>a.status==='INTERVIEW'&&a.interviewAt&&new Date(a.interviewAt)>=now).sort((a,b)=>a.interviewAt.localeCompare(b.interviewAt));
}
export function csvCell(value){
  let text=String(value??'');
  // Keep spreadsheet applications from interpreting user input as a formula.
  if (/^[\s]*[=+@\-\t\r]/.test(text)) text="'"+text;
  return '"'+text.replaceAll('"','""')+'"';
}
export function toCsv(items){
  const rows=[['Şirket','Pozisyon','Tür','Çalışma şekli','Konum','Durum','Kayıt tarihi','Görüşme','İlan','Notlar','Takip tarihi','Sonraki adım','Takip durumu'],...items.map(a=>[a.company,a.position,jobTypes[a.jobType],modes[a.workMode],a.location,statuses[a.status].label,a.appliedOn,a.interviewAt||'',a.link,a.notes,a.followUpOn||'',a.followUpNote||'',a.followUpOn?(a.followUpDone?'Tamamlandı':'Bekliyor'):''])];
  return '\uFEFF'+rows.map(row=>row.map(csvCell).join(';')).join('\r\n');
}
