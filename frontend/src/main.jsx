import React,{useEffect,useState,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import Icon from './Icon';
import Dialog from './components/Dialog';
import ApplicationForm from './components/ApplicationForm';
import FollowUpPlan from './components/FollowUpPlan';
import ApplicationDetail from './components/ApplicationDetail';
import {request} from './api';
import {statuses,jobTypes,modes,formatDate,filterApplications,upcomingInterviews,toCsv,localDate,followUps,followUpBucket} from './domain';
import './styles.css';
import './redesign.css';
import './followups.css';
import './details.css';

const navigation=[['overview','grid','Genel bakış'],['applications','briefcase','Başvurularım'],['interviews','calendar','Görüşmeler'],['followups','clock','Takip planı'],['guide','book','Hazırlık rehberi']];
function currentView(){const hash=location.hash.slice(1);return navigation.some(n=>n[0]===hash)?hash:'overview';}
function Avatar({company,index=0}){return <div className={'company-avatar tone-'+index%5}>{company.split(/\s+/).filter(Boolean).slice(0,2).map(s=>s[0]).join('').toLocaleUpperCase('tr-TR')}</div>;}
function StatusBadge({status}){return <span className={'status-badge '+statuses[status].color}>{statuses[status].label}</span>;}

function App(){
  const dragItem=useRef(null);
  const [detailId,setDetailId]=useState(null);
  const openDetail=app=>setDetailId(app.id);
  const updateItem=app=>setItems(previous=>previous.map(item=>item.id===app.id?app:item));
  const [today,setToday]=useState(localDate);
  useEffect(()=>{const update=()=>setToday(localDate());const timer=setInterval(update,60000);window.addEventListener('focus',update);return()=>{clearInterval(timer);window.removeEventListener('focus',update);};},[]);
  const [dragId,setDragId]=useState(null),[dropLane,setDropLane]=useState(null);
  const [items,setItems]=useState([]),[loading,setLoading]=useState(true),[loadError,setLoadError]=useState('');
  const [view,setView]=useState(currentView),[layout,setLayout]=useState('board');
  const [search,setSearch]=useState(''),[status,setStatus]=useState(''),[type,setType]=useState('');
  const [editor,setEditor]=useState(null),[confirmation,setConfirmation]=useState(null),[busy,setBusy]=useState(false),[toast,setToast]=useState(''),[actionError,setActionError]=useState('');
  useEffect(()=>{load();const hash=()=>setView(currentView());window.addEventListener('hashchange',hash);return()=>window.removeEventListener('hashchange',hash);},[]);
  useEffect(()=>{if(!toast)return;const id=setTimeout(()=>setToast(''),4500);return()=>clearTimeout(id);},[toast]);
  async function load(){setLoadError('');setLoading(true);try{setItems(await request('/applications'));}catch(e){setLoadError('Sunucuya bağlanılamadı. Başlatma penceresinin açık olduğunu kontrol edip tekrar dene.');}finally{setLoading(false);}}
  async function mutate(action,message){setBusy(true);setActionError('');try{await action();setItems(await request('/applications'));setToast(message);}catch(e){setActionError(e.message);throw e;}finally{setBusy(false);}}
  async function save(form){await mutate(()=>request(editor.id?`/applications/${editor.id}`:'/applications',{method:editor.id?'PUT':'POST',body:JSON.stringify(form)}),'Başvurun kaydedildi.');setEditor(null);}
  function move(app,value){if(busy||value===app.status)return;mutate(()=>request(`/applications/${app.id}/status`,{method:'PATCH',body:JSON.stringify({status:value,version:app.version})}),'Başvuru durumu güncellendi.').catch(()=>{});}
  function toggleFollowUp(app){
    if(busy)return;
    mutate(()=>request(`/applications/${app.id}/follow-up`,{method:'PATCH',body:JSON.stringify({completed:!app.followUpDone,version:app.version})}),app.followUpDone?'Takip adımı yeniden açıldı.':'Takip adımı tamamlandı.').catch(()=>{});
  }
  function finishDrag(){dragItem.current=null;setDragId(null);setDropLane(null);}
  function startDrag(e,app){
    if(busy||e.target.closest('select')){e.preventDefault();return;}
    dragItem.current=app.id;setDragId(app.id);
    e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(app.id));
  }
  function drop(e,target){
    e.preventDefault();const app=items.find(a=>a.id===dragItem.current);
    finishDrag();if(app)move(app,target);
  }
  function showStage(key){setStatus(key);setSearch('');setType('');location.hash='applications';}
  async function confirm(){try{await mutate(()=>confirmation.kind==='delete'?request(`/applications/${confirmation.app.id}?version=${confirmation.app.version}`,{method:'DELETE'}):request('/examples',{method:confirmation.kind==='examples'?'POST':'DELETE'}),confirmation.kind==='delete'?'Başvuru silindi.':confirmation.kind==='examples'?'Örnek başvurular eklendi.':'Örnek başvurular temizlendi.');setConfirmation(null);if(confirmation.kind==='delete'){setEditor(null);setDetailId(null);}}catch{}}
  function exportCsv(){const blob=new Blob([toCsv(filtered)],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`rota-basvurular-${localDate()}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setToast('Görünen başvurular CSV olarak indirildi.');}
  function resetFilters(){setSearch('');setStatus('');setType('');}
  const filtered=filterApplications(items,search,status,type);
  const interviews=upcomingInterviews(items),active=items.filter(a=>['APPLIED','INTERVIEW'].includes(a.status)).length,offers=items.filter(a=>a.status==='OFFER').length;
  const plannedFollowUps=followUps(items,today);
  const attentionCount=plannedFollowUps.overdue.length+plannedFollowUps.today.length;
  const demoCount=items.filter(a=>a.demo).length;
  const filtering=Boolean(search||status||type);
  const title=navigation.find(n=>n[0]===view)[2];

  return <div className="app-shell"><a className="skip-link" href="#main-content">İçeriğe geç</a>
    <header className="masthead"><a className="brand" href="#overview" aria-label="Rota ana sayfa"><span className="brand-icon"><Icon name="spark" size={23}/></span>rota<span className="brand-period">.</span></a>
      <nav aria-label="Ana menü">{navigation.map(([key,icon,label])=><a key={key} href={'#'+key} aria-current={view===key?'page':undefined} className={view===key?'active':''}><Icon name={icon} size={18}/><span>{label}</span></a>)}</nav>
      <div className="workspace-label"><Icon name="shield" size={16}/><span>Kişisel çalışma alanın</span></div>
    </header>
    <div className="workspace">
      <main id="main-content" tabIndex={-1}>
        <section key={view} className={'page-heading '+(view==='overview'?'hero':'compact-heading')}>
          <div className="heading-copy"><p className="eyebrow">{view==='overview'?'BİR SONRAKİ ADIM, SENİN.':title.toLocaleUpperCase('tr-TR')}</p><h1>{view==='overview'?<>Fırsatları keşfet.<br/><em>Rotanı kendin çiz.</em></>:view==='applications'?'Yeni başlangıçlar panosu.':view==='interviews'?'Sıradaki buluşman.':view==='followups'?'Fırsatları takipsiz bırakma.':'Hazırlık, fark yaratır.'}</h1>
          <p className="heading-description">{view==='overview'?'Bir ilanla başlar, yeni bir hikâyeye dönüşür. Başvuruların, görüşmelerin ve hedeflerin aynı yerde.':view==='applications'?'Kartını yeni aşamaya taşı. Kariyer yolculuğunu adım adım takip et.':view==='interviews'?'Görüşmelerine zaman ayır, hazırlığını bir adım öne taşı.':view==='followups'?'Yanıt beklemekle kalma. Sonraki adımını planla, günü geldiğinde harekete geç.':'Kendini anlatırken yanında olsun: küçük, uygulanabilir adımlar.'}</p>
          <div className="hero-actions">{view!=='guide'&&<button className="btn primary" onClick={()=>setEditor({})} disabled={loading||!!loadError||busy}><Icon name="plus" size={19}/> Yeni başvuru</button>}{view==='overview'&&<a className="hero-link" href="#interviews"><Icon name="calendar" size={18}/> Görüşmelerime bak</a>}</div>
          {view==='overview'&&<span className="hero-date">{formatDate(localDate(),{day:'numeric',month:'long',year:'numeric'})} · Her gün yeni bir ihtimal.</span>}</div>
          {view==='overview'&&<div className="orbit-scene"><div className="orbit-grid" aria-hidden="true"/><div className="orbit-ring ring-one" aria-hidden="true"/><div className="orbit-ring ring-two" aria-hidden="true"/><div className="orbit-core" aria-hidden="true"><Icon name="spark" size={68}/><span>SENİN ROTAN</span></div>
            <button className="orbit-card orbit-saved" onClick={()=>showStage('SAVED')}><span className="orbit-icon"><Icon name="briefcase"/></span><span>İlk adım<strong>Kaydet, keşfet.</strong></span><Icon name="check" size={17}/></button>
            <button className="orbit-card orbit-interview" onClick={()=>showStage('INTERVIEW')}><span className="orbit-icon"><Icon name="calendar"/></span><span>Bir adım daha<strong>Tanışma zamanı.</strong></span><span className="live-dot" aria-hidden="true"/></button>
            <button className="orbit-card orbit-offer" onClick={()=>showStage('OFFER')}><span className="orbit-icon"><Icon name="trophy"/></span><span>Yeni bir başlangıç<strong>Güzel haberler.</strong></span><Icon name="spark" size={17}/></button>
            <span className="scene-caption">Her fırsatın kendine ait bir yolu var.</span></div>}
        </section>
        {loadError?<section className="state-card"><Icon name="refresh" size={32}/><h2>Bağlantıyı yeniden kuralım</h2><p role="alert">{loadError}</p><button className="btn primary" onClick={load}>Tekrar dene</button></section>:loading?<section className="state-card" aria-live="polite"><div className="spinner"/><p>Çalışma alanın hazırlanıyor…</p></section>:<>
          {demoCount>0&&<div className="demo-banner"><span><Icon name="spark" size={18}/><strong>Örnek çalışma alanı</strong> <span>Şirketler ve başvurular kurgusaldır.</span></span><button disabled={busy} onClick={()=>setConfirmation({kind:'clear'})}>Örnekleri temizle</button></div>}
          {actionError&&!editor&&!confirmation&&<div className="error" role="alert">{actionError}<button className="text-btn" onClick={load}>Listeyi yenile</button></div>}
          {view==='overview'&&<><section className="stats-grid" aria-label="Başvuru özeti">{[
            ['Tüm başvurular',items.length,'briefcase','slate','Kariyer yolculuğundaki fırsatlar'],
            ['Devam eden',active,'clock','blue','Başvuru ve görüşme aşamasında'],
            ['Görüşme aşamasında',items.filter(a=>a.status==='INTERVIEW').length,'calendar','purple',`${interviews.length} planlanmış, yaklaşan görüşme`],
            ['Alınan teklifler',offers,'trophy','green',offers?'Emeklerinin karşılığı burada':'Güzel haberler için yer aç']
          ].map(([label,value,icon,color,hint])=><article className="stat-card" key={label}><div><span>{label}</span><i className={'stat-icon '+color}><Icon name={icon}/></i></div><strong>{value.toString().padStart(2,'0')}</strong><p>{hint}</p></article>)}</section>
          <a className="follow-up-nudge" href="#followups"><span className="follow-up-nudge-icon"><Icon name="clock" size={24}/></span><span><strong>{attentionCount?`${attentionCount} takip adımı ilgini bekliyor`:'Sonraki adımına yer aç'}</strong><small>{attentionCount?`${plannedFollowUps.overdue.length} geciken · ${plannedFollowUps.today.length} bugün`:'Başvurularına takip tarihi ekle, fırsatlarını düzenli takip et.'}</small></span><span className="follow-up-nudge-link">Takip planını aç <Icon name="chevron" size={17}/></span></a>
          <section className="next-up" aria-label="Yaklaşan görüşmeler"><div className="next-up-title"><Icon name="calendar" size={22}/><div><span className="section-kicker">TAKVİMİNDE SIRADAKİ</span><h2>Tanışma zamanı</h2></div></div><div className="upcoming-track">{interviews.length?interviews.slice(0,3).map(app=><button className="upcoming-stop" key={app.id} onClick={()=>openDetail(app)}><span className="timeline-dot"/><span className="stop-date">{formatDate(app.interviewAt)} · {formatDate(app.interviewAt,{hour:'2-digit',minute:'2-digit'})}</span><strong>{app.company}</strong><span>{app.position}</span></button>):<p className="no-upcoming">Yeni görüşmene yer açtık. Bir başvuruya görüşme tarihi eklediğinde burada göreceksin.</p>}</div><a href="#interviews" className="text-btn">Tüm görüşmeler</a></section></>}
          {(view==='overview'||view==='applications')&&<section className="applications-section"><div className="section-title"><div><h2>Başvuru panon <span className="count-pill">{items.length}</span></h2><p id="board-help">Kartları sürükle veya kartın altındaki durum menüsünü kullan.</p></div><button className="btn secondary compact" disabled={!filtered.length} onClick={exportCsv}><Icon name="download" size={17}/> CSV indir</button></div>
            <div className="toolbar"><label className="search-field"><Icon name="search" size={18}/><input aria-label="Başvurularda ara" placeholder="Şirket, pozisyon veya not ara…" value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<button aria-label="Aramayı temizle" onClick={()=>setSearch('')}><Icon name="close" size={16}/></button>}</label><select aria-label="Duruma göre filtrele" value={status} onChange={e=>setStatus(e.target.value)}><option value="">Tüm durumlar</option>{Object.entries(statuses).map(([k,s])=><option key={k} value={k}>{s.label}</option>)}</select><select aria-label="Türe göre filtrele" value={type} onChange={e=>setType(e.target.value)}><option value="">Tüm türler</option>{Object.entries(jobTypes).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select><div className="view-switch" aria-label="Görünüm"><button title="Pano görünümü" aria-label="Pano görünümü" aria-pressed={layout==='board'} onClick={()=>setLayout('board')}><Icon name="columns" size={18}/></button><button title="Liste görünümü" aria-label="Liste görünümü" aria-pressed={layout==='list'} onClick={()=>setLayout('list')}><Icon name="list" size={18}/></button></div></div>
            {filtering&&<div className="filter-summary"><span>{filtered.length} başvuru gösteriliyor</span><button className="text-btn" onClick={resetFilters}>Filtreleri temizle</button></div>}
            {!items.length?<div className="empty-start"><div className="empty-illustration"><div/><span><Icon name="briefcase" size={34}/></span><i><Icon name="plus" size={16}/></i></div><h2>Yeni başlangıçların için bir yer.</h2><p>İlgini çeken bir ilanı kaydet ya da ilk başvurunu ekle.<br/>Sonraki adımlarını birlikte görünür kılalım.</p><div><button className="btn primary" onClick={()=>setEditor({})}><Icon name="plus" size={18}/> İlk başvurunu ekle</button><button className="btn secondary" onClick={()=>setConfirmation({kind:'examples'})}><Icon name="spark" size={17}/> Örneklerle keşfet</button></div><small>Örnek veriler istediğin zaman temizlenebilir.</small></div>:!filtered.length?<div className="state-card small"><Icon name="search" size={30}/><h3>Eşleşen başvuru yok</h3><p>Başka bir kelime dene veya filtreleri temizle.</p><button className="btn secondary" onClick={resetFilters}>Filtreleri temizle</button></div>:layout==='board'?<div className={"board "+(dragId!==null?"is-dragging":"")} aria-describedby="board-help">{Object.entries(statuses).filter(([key])=>!status||status===key||dragId!==null).map(([key,s])=><section key={key} aria-label={s.label+' aşaması'} className={'lane '+s.color+(dropLane===key?' drop-target':'')} onDragOver={e=>{if(dragItem.current!==null&&!busy){e.preventDefault();e.dataTransfer.dropEffect='move';setDropLane(key);}}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget))setDropLane(null);}} onDrop={e=>drop(e,key)}><header><h3><span className="status-dot"/>{s.label}</h3><span>{filtered.filter(a=>a.status===key).length}</span></header><div className="lane-cards">{filtered.filter(a=>a.status===key).map((app,i)=><article className={"application-card "+(dragId===app.id?"dragging":"")} key={app.id} draggable={!busy} onDragStart={e=>startDrag(e,app)} onDragEnd={finishDrag}><span className="card-grip" aria-hidden="true">⠿</span><button className="card-main" onClick={()=>openDetail(app)} aria-label={`${app.company} başvuru detaylarını aç`}><div className="card-company"><Avatar company={app.company} index={Object.keys(statuses).indexOf(key)+i}/><span>{app.company}</span><Icon name="chevron" size={14}/></div><h4>{app.position}</h4><p className="location"><Icon name="pin" size={14}/>{app.location||'Konum belirtilmedi'}</p><div className="tags"><span>{jobTypes[app.jobType]}</span><span>{modes[app.workMode]}</span></div>{app.followUpOn&&<div className={'card-follow-up '+followUpBucket(app,today)}><Icon name={app.followUpDone?'check':'clock'} size={14}/>{app.followUpDone?'Takip tamamlandı':`${followUpBucket(app,today)==='overdue'?'Geciken takip':followUpBucket(app,today)==='today'?'Bugün takip':'Takip'} · ${formatDate(app.followUpOn)}`}</div>}{app.status==='INTERVIEW'&&app.interviewAt&&<div className="card-interview"><Icon name="calendar" size={14}/>{formatDate(app.interviewAt)} · {formatDate(app.interviewAt,{hour:'2-digit',minute:'2-digit'})}</div>}</button><footer><span>{formatDate(app.appliedOn)}</span><select aria-label={`${app.company} durumunu değiştir`} value={app.status} disabled={busy} onChange={e=>move(app,e.target.value)}>{Object.entries(statuses).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select></footer></article>)}{!filtered.some(a=>a.status===key)&&<p className="lane-empty">{s.hint}<br/><span>Henüz başvuru yok</span></p>}</div></section>)}</div>:<div className="table-wrap"><table><thead><tr><th>Şirket / pozisyon</th><th>Tür</th><th>Durum</th><th>Tarih</th><th>İşlem</th></tr></thead><tbody>{filtered.map((app,i)=><tr key={app.id}><td><div className="table-company"><Avatar company={app.company} index={i}/><div><strong>{app.company}</strong><span>{app.position}</span></div></div></td><td>{jobTypes[app.jobType]}<small>{modes[app.workMode]}</small></td><td><StatusBadge status={app.status}/></td><td>{formatDate(app.appliedOn)}</td><td><button className="text-btn" onClick={()=>openDetail(app)}>Detaylar</button>{app.link&&<a className="icon-btn" aria-label={`${app.company} ilanını aç`} href={app.link} target="_blank" rel="noopener noreferrer"><Icon name="external" size={16}/></a>}</td></tr>)}</tbody></table></div>}
          </section>}
          {view==='interviews'&&<InterviewView items={items} onEdit={openDetail}/>}
          {view==='followups'&&<FollowUpPlan items={items} today={today} onEdit={setEditor} onToggle={toggleFollowUp} busy={busy} onCreate={()=>setEditor({})}/>}
          {view==='guide'&&<Guide/>}
          <footer className="page-footer"><span><Icon name="shield" size={14}/> Verilerin bu bilgisayarda saklanır.</span><span>rota. <span className="footer-motto">Kendi yolunu çiz.</span></span></footer>
        </>}
      </main>
    </div>
    {detailId!==null&&!editor&&!confirmation&&<ApplicationDetail key={detailId} id={detailId} onClose={()=>setDetailId(null)} onEdit={setEditor} onChanged={updateItem}/>}
    {editor&&!confirmation&&<ApplicationForm application={editor.id?editor:null} onClose={()=>{setEditor(null);setActionError('');}} onSave={save} onDelete={app=>setConfirmation({kind:'delete',app})} busy={busy}/>}
    {confirmation&&<Dialog busy={busy} onClose={()=>{setConfirmation(null);setActionError('');}} title={confirmation.kind==='delete'?'Başvuruyu sil?':confirmation.kind==='examples'?'Örneklerle keşfet':'Örnek verileri temizle?'}><div className="confirm-body"><p>{confirmation.kind==='delete'?`${confirmation.app.company} başvurusu ve notları kalıcı olarak silinecek.`:confirmation.kind==='examples'?'6 kurgusal başvuru ekleyeceğiz. Panoyu, görüşmeleri ve farklı durumları deneyebilir, sonra örneklerin tamamını temizleyebilirsin.':'Yalnızca örnek olarak eklenen başvurular silinecek. Kendin eklediğin başvurular korunacak.'}</p>{actionError&&<p className="error" role="alert">{actionError}</p>}</div><footer className="dialog-footer"><div className="footer-actions"><button className="btn secondary" disabled={busy} onClick={()=>{setConfirmation(null);setActionError('');}}>Vazgeç</button><button className={'btn '+(confirmation.kind==='examples'?'primary':'danger')} disabled={busy} onClick={confirm}>{busy?'İşleniyor…':confirmation.kind==='examples'?'Örnekleri ekle':'Evet, sil'}</button></div></footer></Dialog>}
    <div className={'toast '+(toast?'visible':'')} role="status" aria-live="polite">{toast&&<><Icon name="check" size={18}/>{toast}</>}</div>
  </div>;
}

function InterviewView({items,onEdit}){
  const planned=items.filter(a=>a.status==='INTERVIEW'&&a.interviewAt).sort((a,b)=>a.interviewAt.localeCompare(b.interviewAt));
  const unscheduled=items.filter(a=>a.status==='INTERVIEW'&&!a.interviewAt);
  return <section className="interview-section"><div className="section-title"><div><h2>Görüşme ajandan</h2><p>Saatler bu bilgisayarın yerel saatine göre gösterilir. Otomatik bildirim gönderilmez.</p></div><span className="count-pill">{planned.length} planlandı</span></div>{!planned.length&&<div className="state-card small"><Icon name="calendar" size={32}/><h3>Takviminde henüz görüşme yok</h3><p>Bir başvuruya tarih ekle ve durumunu “Görüşme” olarak değiştir.</p></div>}<div className="interview-list">{planned.map(app=><article key={app.id} className="interview-row"><div className="date-tile"><strong>{formatDate(app.interviewAt,{day:'numeric'})}</strong><span>{formatDate(app.interviewAt,{month:'short'})}</span></div><div className="interview-info"><h3>{app.company}</h3><p>{app.position}</p><span><Icon name="clock" size={15}/>{formatDate(app.interviewAt,{hour:'2-digit',minute:'2-digit'})} · {modes[app.workMode]}{new Date(app.interviewAt)<new Date()?' · Geçmiş görüşme':''}</span></div><button className="btn secondary" onClick={()=>onEdit(app)}>Detaylar</button></article>)}</div>{unscheduled.length>0&&<div className="unscheduled"><h3>Tarih bekleyen görüşmeler</h3>{unscheduled.map(app=><button key={app.id} onClick={()=>onEdit(app)}>{app.company} · {app.position}<span>Tarih ekle</span></button>)}</div>}</section>;
}
function Guide(){const sections=[['briefcase','Başvurmadan önce',['Özgeçmişini pozisyondaki beklentilere göre düzenle.','İlgili GitHub projeni ve kısa açıklamasını hazırla.','İlan bağlantısını ve önemli koşulları başvuruna ekle.']],['calendar','Görüşmeden önce',['Şirketin ürününü ve ekibini araştır.','Bir projenin problemini, çözümünü ve kendi katkını anlat.','Java, React ve SQL temellerini örneklerle tekrar et.']],['book','Görüşmeden sonra',['Sorulan soruları ve geliştirebileceğin konuları not al.','Konuşulan sonraki adımı ve tarihi kaydet.','Sonucu güncelle; öğrendiklerini yeni başvurularına taşı.']]];return <div className="guide-grid">{sections.map(([icon,title,lines])=><article className="guide-card" key={title}><div className="guide-icon"><Icon name={icon} size={26}/></div><h2>{title}</h2><ul>{lines.map(line=><li key={line}><Icon name="check" size={17}/><span>{line}</span></li>)}</ul></article>)}<div className="guide-bottom"><Icon name="spark" size={28}/><div><h3>Kusursuz olmak zorunda değilsin.</h3><p>Ne bildiğini, nasıl öğrendiğini ve bir sorunu nasıl çözdüğünü açıkça anlatman iyi bir başlangıç.</p></div></div></div>;}

createRoot(document.getElementById('root')).render(<App/>);
