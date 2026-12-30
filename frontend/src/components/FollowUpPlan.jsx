import React,{useState} from 'react';
import Icon from '../Icon';
import {followUps,formatDate,statuses} from '../domain';

const groups=[['overdue','Geciken','Öncelik verebileceğin adımlar'],['today','Bugün','Bugünkü küçük adımların'],['upcoming','Yaklaşan','Sıradaki günleri planla'],['done','Tamamlanan','Attığın adımları gör']];
export default function FollowUpPlan({items,today,onEdit,onToggle,busy,onCreate}){
  const [filter,setFilter]=useState('pending');
  const tasks=followUps(items,today);
  const pending=tasks.overdue.length+tasks.today.length+tasks.upcoming.length;
  const visible=filter==='pending'?groups.filter(([key])=>key!=='done'):groups.filter(([key])=>key===filter);
  const visibleCount=visible.reduce((sum,[key])=>sum+tasks[key].length,0);
  const unplanned=items.filter(a=>!a.followUpOn&&!['OFFER','REJECTED'].includes(a.status));
  return <section className="follow-up-plan" aria-label="Başvuru takip planı">
    <div className="follow-up-summary">{groups.map(([key,label,hint])=><button type="button" className={`follow-up-stat ${key}`} key={key} aria-pressed={filter===key} onClick={()=>setFilter(filter===key?'pending':key)}><span>{label}</span><strong>{tasks[key].length.toString().padStart(2,'0')}</strong><small>{hint}</small></button>)}</div>
    <div className="section-title follow-up-heading"><div><h2>Bir sonraki adımın</h2><p>Her başvuru için bir takip. Başvuru durumundan bağımsızdır; e-posta veya sistem bildirimi gönderilmez.</p></div><button type="button" className="btn secondary" aria-pressed={filter==='pending'} onClick={()=>setFilter('pending')}>Tüm bekleyenler <span className="count-pill">{pending}</span></button></div>
    {!visibleCount&&<div className="state-card small"><Icon name={filter==='done'?'check':'clock'} size={30}/><h3>{filter==='done'?'Henüz tamamlanan adım yok':'Bu görünümde bekleyen iş yok'}</h3><p>{filter==='done'?'Bir takip adımını tamamladığında burada görünür.':'Bir başvuruyu açıp takip tarihi ve sonraki adımını belirleyebilirsin.'}</p></div>}
    {visible.map(([key,label])=>tasks[key].length>0&&<section key={key} className={`follow-up-group ${key}`} aria-label={label}><h3>{label}<span>{tasks[key].length}</span></h3><div className="follow-up-list">{tasks[key].map(app=><article className="follow-up-row" key={app.id}>
      <div className="follow-up-date"><strong>{formatDate(app.followUpOn,{day:'numeric'})}</strong><span>{formatDate(app.followUpOn,{month:'short',year:'numeric'})}</span></div>
      <div className="follow-up-detail"><div className="follow-up-company"><span>{app.company}</span><span className={`status-badge ${statuses[app.status].color}`}>{statuses[app.status].label}</span></div><h4>{app.followUpNote||'Başvurunun durumunu kontrol et'}</h4><p>{app.position}</p></div>
      <div className="follow-up-actions"><button type="button" className="text-btn" onClick={()=>onEdit(app)} disabled={busy} aria-label={`${app.company} takip adımını düzenle`}>Düzenle</button><button type="button" className={'btn '+(app.followUpDone?'secondary':'primary')} disabled={busy} onClick={()=>onToggle(app)} aria-label={`${app.company} takip adımını ${app.followUpDone?'yeniden aç':'tamamla'}`}><Icon name={app.followUpDone?'refresh':'check'} size={17}/>{app.followUpDone?'Yeniden aç':'Tamamla'}</button></div>
    </article>)}</div></section>)}
    {unplanned.length>0&&<section className="follow-up-unplanned"><div><span className="section-kicker">SIRADAKİ ADIMI BELİRLE</span><h3>Takip tarihi olmayan başvurular</h3><p>Devam eden {unplanned.length} başvuru için henüz takip planlanmadı.</p></div><div>{unplanned.map(app=><button key={app.id} type="button" onClick={()=>onEdit(app)} disabled={busy}><span><strong>{app.company}</strong><small>{app.position}</small></span><span>Tarih ekle <Icon name="plus" size={16}/></span></button>)}</div></section>}
    {!items.length&&<button className="btn primary" type="button" onClick={onCreate}><Icon name="plus" size={18}/> İlk başvurunu ekle</button>}
  </section>;
}
