import React,{useEffect,useState} from 'react';
import Dialog from './Dialog';
import InterviewPreparation from './InterviewPreparation';
import Icon from '../Icon';
import {request} from '../api';
import {statuses,jobTypes,modes,formatDate,eventTitle} from '../domain';

const fullDate=value=>formatDate(value,{day:'numeric',month:'long',year:'numeric'});
export default function ApplicationDetail({id,onClose,onEdit,onChanged}){
  const [detail,setDetail]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [note,setNote]=useState(''),[filter,setFilter]=useState('all'),[deleting,setDeleting]=useState(null),[revision,setRevision]=useState(0);
  const [notice,setNotice]=useState('');
  const [pane,setPane]=useState('overview'),[prepVisited,setPrepVisited]=useState(false);
  const [prepBusy,setPrepBusy]=useState(false),[prepDirty,setPrepDirty]=useState(false),[pendingExit,setPendingExit]=useState(null);
  function performExit(action){
    setPendingExit(null);setPrepDirty(false);
    if(action==='close')onClose();
    else if(action==='edit')onEdit(detail.application);
    else {setDeleting(null);setRevision(r=>r+1);}
  }
  function requestExit(action){if(prepDirty)setPendingExit(action);else performExit(action);}
  function preparationSaved(application){setDetail(previous=>({...previous,application}));onChanged(application);}

  useEffect(()=>{
    let active=true;setError('');setDetail(null);
    request(`/applications/${id}`).then(data=>{if(active)setDetail(data);}).catch(e=>{if(active)setError(e.message);});
    return()=>{active=false;};
  },[id,revision]);
  async function write(path,options,message){
    setBusy(true);setError('');setNotice('');
    try{const data=await request(path,options);setDetail(data);onChanged(data.application);setNotice(message);return true;}
    catch(e){setError(e.message);return false;}
    finally{setBusy(false);}
  }
  async function addNote(e){
    e.preventDefault();
    if(!note.trim()||busy)return;
    if(await write(`/applications/${id}/notes`,{method:'POST',body:JSON.stringify({body:note.trim(),version:detail.application.version})},'Notun süreç geçmişine eklendi.'))setNote('');
  }
  async function removeNote(eventId){
    if(await write(`/applications/${id}/notes/${eventId}?version=${detail.application.version}`,{method:'DELETE'},'Not silindi.'))setDeleting(null);
  }
  const app=detail?.application;
  const visible=detail?.events.filter(event=>filter==='all'||(filter==='notes'?event.kind==='NOTE':event.kind!=='NOTE'))||[];
  return <Dialog wide title={app?.company||'Başvuru detayları'} subtitle={app?.position} busy={busy||prepBusy} onClose={()=>requestExit('close')} className="application-detail">
    {pendingExit&&<div className="prep-warning detail-exit-warning" role="alert"><p>Hazırlık alanında kaydedilmemiş değişikliklerin var. Kaydetmeden devam edersen bu değişiklikler kaybolacak.</p><button type="button" className="text-btn" onClick={()=>setPendingExit(null)}>Düzenlemeye dön</button><button type="button" className="text-btn" onClick={()=>performExit(pendingExit)}>Kaydetmeden devam et</button></div>}
    <div className="detail-body">
      {error&&<div className="error" role="alert">{error}<button className="text-btn" disabled={busy} onClick={()=>requestExit('reload')}>Yeniden yükle</button></div>}
      {!app&&!error&&<p role="status" className="detail-loading">Başvurunun hikâyesi yükleniyor…</p>}
      {app&&<>
        <div className="detail-section-switch" role="group" aria-label="Başvuru detay bölümü"><button disabled={busy||prepBusy} aria-pressed={pane==='overview'} onClick={()=>setPane('overview')}><Icon name="briefcase" size={17}/> Özet ve geçmiş</button><button disabled={busy||prepBusy} aria-pressed={pane==='preparation'} onClick={()=>{setPrepVisited(true);setPane('preparation');}}><Icon name="book" size={17}/> Mülakat hazırlığı{prepDirty?' •':''}</button></div>
        <div hidden={pane!=='overview'}>
        <section className="detail-summary" aria-label="Başvuru özeti">
          <div className="detail-summary-top"><span className={`status-badge ${statuses[app.status].color}`}>{statuses[app.status].label}</span><span>{jobTypes[app.jobType]} · {modes[app.workMode]}</span>{app.demo&&<span className="detail-demo">Kurgusal örnek</span>}</div>
          <div className="detail-facts"><div><small>KONUM</small><strong>{app.location||'Belirtilmedi'}</strong></div><div><small>KAYIT / BAŞVURU</small><strong>{fullDate(app.appliedOn)}</strong></div><div><small>GÖRÜŞME</small><strong>{app.interviewAt?`${fullDate(app.interviewAt)} · ${formatDate(app.interviewAt,{hour:'2-digit',minute:'2-digit'})}`:'Henüz planlanmadı'}</strong></div></div>
          <div className="detail-actions"><button className="btn primary" disabled={busy} onClick={()=>requestExit('edit')}><Icon name="edit" size={17}/> Başvuruyu düzenle</button>{app.link&&<a className="btn secondary" href={app.link} target="_blank" rel="noopener noreferrer"><Icon name="external" size={17}/> İlanı aç</a>}</div>
        </section>
        <section className={'detail-next '+(app.followUpDone?'is-done':'')} aria-label="Sonraki adım"><Icon name={app.followUpDone?'check':'clock'} size={23}/><div><span>{app.followUpDone?'TAMAMLANAN TAKİP':'SONRAKİ ADIMIN'}</span><h3>{app.followUpOn?(app.followUpNote||'Başvurunun durumunu kontrol et'):'Sonraki adımını planla'}</h3><p>{app.followUpOn?fullDate(app.followUpOn):'Düzenle düğmesinden takip tarihi ve yapılacak adım ekleyebilirsin.'}</p></div></section>
        {app.notes&&<section className="detail-general"><h3>Genel notların</h3><p>{app.notes}</p></section>}
        <section className="detail-history" aria-label="Süreç geçmişi">
          <div className="detail-history-heading"><div><p className="eyebrow">HER ADIMIN BİR HİKÂYESİ VAR</p><h3>Süreç geçmişi</h3></div><span>{detail.events.length} kayıt</span></div>
          <form className="detail-note-form" onSubmit={addNote}><label htmlFor="timeline-note">Yeni bir gelişme ekle</label><textarea id="timeline-note" rows={3} maxLength={2000} required disabled={busy} placeholder="İK ile görüştüm. Teknik görüşmede React ve API tasarımını konuştuk…" value={note} onChange={e=>setNote(e.target.value)}/><div><small>{note.length} / 2000 · Kaydettiğin tarih ve saat eklenir.</small><button className="btn primary" disabled={busy||!note.trim()}><Icon name="plus" size={17}/>{busy?'İşleniyor…':'Not ekle'}</button></div></form>
          <p className="detail-notice" role="status">{notice}</p>
          <div className="detail-filters" role="group" aria-label="Geçmiş filtresi">{[['all','Tümü'],['stages','Aşamalar'],['notes','Notlar']].map(([key,label])=><button key={key} disabled={busy} aria-pressed={filter===key} onClick={()=>setFilter(key)}>{label}</button>)}</div>
          <p className="detail-order">En yeni gelişme üstte · Saatler bilgisayarının yerel saatidir.</p>
          {!visible.length&&<p className="detail-empty">{filter==='notes'?'Henüz tarihli not yok. İlk gelişmeyi yukarıdan ekleyebilirsin.':'Bu görünümde henüz kayıt yok.'}</p>}
          <ol className="detail-timeline">{visible.map(event=><li key={event.id} className={'timeline-event '+(event.kind==='NOTE'?'note-event':'stage-event')}><span className="event-marker"><Icon name={event.kind==='NOTE'?'book':event.kind==='STATUS_CHANGED'?'chevron':'briefcase'} size={16}/></span><article><div className="event-heading"><h4>{eventTitle(event)}</h4><time dateTime={event.createdAt}>{fullDate(event.createdAt)} · {formatDate(event.createdAt,{hour:'2-digit',minute:'2-digit'})}</time></div>{event.kind==='SNAPSHOT'&&<p className="event-hint">Geçmiş takibi bu durumdan başladı. Önceki aşamaların tarihleri bilinmiyor.</p>}{event.kind==='NOTE'&&<><p className="event-note">{event.body}</p>{deleting===event.id?<div className="note-delete-confirm"><span>Bu not kalıcı olarak silinsin mi?</span><button className="text-btn" disabled={busy} onClick={()=>setDeleting(null)}>Vazgeç</button><button className="danger-link" disabled={busy} onClick={()=>removeNote(event.id)}>Evet, sil</button></div>:<button className="text-btn note-delete" disabled={busy} onClick={()=>setDeleting(event.id)} aria-label="Bu notu sil">Notu sil</button>}</>}</article></li>)}</ol>
        </section>
        </div>
        {prepVisited&&<div hidden={pane!=='preparation'}><InterviewPreparation application={app} active={pane==='preparation'} onSaved={preparationSaved} onBusyChange={setPrepBusy} onDirtyChange={setPrepDirty}/></div>}
      </>}
    </div>
  </Dialog>;
}
