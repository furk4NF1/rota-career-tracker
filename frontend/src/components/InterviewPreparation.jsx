import React,{useEffect,useState} from 'react';
import Icon from '../Icon';
import {request} from '../api';
import {preparationTasks,questionPrompts,preparationProgress,preparationSnapshot} from '../preparation';
import '../preparation.css';

export default function InterviewPreparation({application,active,onSaved,onBusyChange,onDirtyChange}){
  const [form,setForm]=useState(null),[baseline,setBaseline]=useState(''),[busy,setBusy]=useState(false);
  const [error,setError]=useState(''),[notice,setNotice]=useState(''),[reloadKey,setReloadKey]=useState(0);
  const [confirmReload,setConfirmReload]=useState(false),[removeIndex,setRemoveIndex]=useState(null);
  const dirty=Boolean(form&&preparationSnapshot(form)!==baseline);
  useEffect(()=>{onDirtyChange(dirty);},[dirty,onDirtyChange]);
  useEffect(()=>{
    if(!dirty)return;
    const warn=e=>{e.preventDefault();e.returnValue='';};
    window.addEventListener('beforeunload',warn);
    return()=>window.removeEventListener('beforeunload',warn);
  },[dirty]);
  useEffect(()=>{
    if(!active||dirty||(form&&form.version===application.version))return;
    let cancelled=false;
    setBusy(true);onBusyChange(true);setError('');
    request(`/applications/${application.id}/preparation`).then(data=>{
      if(cancelled)return;
      setForm(data.preparation);setBaseline(preparationSnapshot(data.preparation));
    }).catch(e=>{if(!cancelled)setError(e.message);}).finally(()=>{if(!cancelled){setBusy(false);onBusyChange(false);}});
    return()=>{cancelled=true;};
  },[active,application.id,application.version,reloadKey]);
  function change(update){setForm(previous=>({...previous,...update}));setNotice('');}
  function reload(){setForm(null);setBaseline('');setConfirmReload(false);setRemoveIndex(null);setNotice('');setReloadKey(key=>key+1);}
  function toggle(key){change({completedTasks:form.completedTasks.includes(key)?form.completedTasks.filter(task=>task!==key):[...form.completedTasks,key]});}
  function addQuestion(question=''){
    if(form.questions.length>=12)return;
    change({questions:[...form.questions,{question,answer:''}]});
  }
  function editQuestion(index,key,value){change({questions:form.questions.map((q,i)=>i===index?{...q,[key]:value}:q)});}
  async function save(e){
    e.preventDefault();if(busy||!dirty)return;
    setBusy(true);onBusyChange(true);setError('');setNotice('');
    try{
      const data=await request(`/applications/${application.id}/preparation`,{method:'PUT',body:JSON.stringify(form)});
      setForm(data.preparation);setBaseline(preparationSnapshot(data.preparation));onSaved(data.application);
      setNotice('Hazırlığın kaydedildi. Kaldığın yerden devam edebilirsin.');
    }catch(e){setError(e.message);}
    finally{setBusy(false);onBusyChange(false);}
  }
  const progress=preparationProgress(form?.completedTasks);
  return <section className="interview-preparation" aria-label="Mülakat hazırlık alanı">
    <div className="prep-intro"><span className="prep-icon"><Icon name="spark" size={28}/></span><div><p className="eyebrow">HAZIRLIK, FARK YARATIR</p><h3>Bir sonraki görüşmene hazırlan.</h3><p>Bu başvuruya özel çalışma alanın. Küçük adımları tamamla, kendi cevaplarını oluştur.</p></div></div>
    {error&&<div className="error" role="alert">{error}</div>}
    {busy&&!form&&<p role="status">Hazırlık alanı yükleniyor…</p>}
    {(!form||error)&&<button type="button" className="btn secondary" disabled={busy} onClick={()=>dirty?setConfirmReload(true):reload()}>Güncel kaydı yükle</button>}
    {confirmReload&&<div className="prep-warning"><p>Kaydedilmemiş değişiklikler yerine sunucudaki kayıt yüklenecek. Gerekli notlarını önce kopyalayabilirsin.</p><button type="button" className="text-btn" onClick={()=>setConfirmReload(false)}>Vazgeç</button><button type="button" className="text-btn" onClick={reload}>Değişiklikleri bırak ve yükle</button></div>}
    {form&&<form onSubmit={save}>
      <fieldset disabled={busy} className="prep-fields">
        <section className="prep-card"><header className="prep-section-heading"><span>01</span><div><h4>Hazırlık listesi</h4><p>İlerleme yalnızca bu beş hazırlık maddesini gösterir.</p></div><strong>{progress.percent}%</strong></header>
          <progress max={progress.total} value={progress.done} aria-label="Hazırlık ilerlemesi"/>
          <p className="prep-progress-caption">{progress.done} / {progress.total} madde tamamlandı{dirty?' · Henüz kaydedilmedi':''}</p>
          <div className="prep-checklist">{preparationTasks.map(([key,title,hint])=><label key={key} className={form.completedTasks.includes(key)?'checked':''}><input type="checkbox" checked={form.completedTasks.includes(key)} onChange={()=>toggle(key)}/><span><strong>{title}</strong><small>{hint}</small></span><Icon name="check" size={18}/></label>)}</div>
        </section>
        <section className="prep-card"><header className="prep-section-heading"><span>02</span><div><h4>Soru ve cevapların</h4><p>Kendi deneyimlerinden örnekler yaz. En fazla 12 soru ekleyebilirsin.</p></div><strong>{form.questions.length}/12</strong></header>
          <div className="prep-prompts"><p>Başlamak için bir soru seç:</p>{questionPrompts.map(prompt=><button key={prompt} type="button" disabled={form.questions.length>=12} onClick={()=>addQuestion(prompt)}><Icon name="plus" size={14}/>{prompt}</button>)}</div>
          {!form.questions.length&&<p className="prep-empty">Henüz soru eklemedin. Önerilerden birini seç veya kendi sorunu yaz.</p>}
          <div className="prep-questions">{form.questions.map((q,index)=><article key={index} className="prep-question"><div className="prep-question-heading"><span>SORU {String(index+1).padStart(2,'0')}</span><button type="button" className="text-btn" aria-label={`${index+1}. soruyu kaldır`} onClick={()=>setRemoveIndex(index)}>Kaldır</button></div>
            <label>Soru {index+1}<input required maxLength={300} value={q.question} onChange={e=>editQuestion(index,'question',e.target.value)} placeholder="Örn. Bu projede senin katkın neydi?"/></label>
            <label>Cevabın {index+1}<textarea rows={3} maxLength={2000} value={q.answer} onChange={e=>editQuestion(index,'answer',e.target.value)} placeholder="Durum, yaptığın çalışma ve sonucu kendi cümlelerinle anlat…"/></label>
            {removeIndex===index&&<div className="prep-warning"><p>Bu soru ve cevabı listeden çıkarılsın mı? Kaydettiğinde kaldırılır.</p><button type="button" className="text-btn" onClick={()=>setRemoveIndex(null)}>Vazgeç</button><button type="button" className="text-btn" onClick={()=>{change({questions:form.questions.filter((_,i)=>i!==index)});setRemoveIndex(null);}}>Soruyu kaldır</button></div>}
          </article>)}</div>
          <button type="button" className="btn secondary prep-add-question" disabled={form.questions.length>=12} onClick={()=>addQuestion()}><Icon name="plus" size={18}/> Kendi sorunu ekle</button>
        </section>
        <section className="prep-card"><header className="prep-section-heading"><span>03</span><div><h4>Görüşmeden sonra</h4><p>Görüşme bitince doldur; sonraki fırsata öğrendiklerinle hazırlan.</p></div></header>
          {[['askedQuestions','Neler soruldu?','Hatırladığın soruları ve konuşulan konuları yaz.'],['wentWell','Neler iyi geçti?','İyi anlattığın örnekler, güçlü bulduğun cevaplar…'],['toImprove','Neyi geliştireceksin?','Zorlandığın noktalar ve çalışacağın konular…']].map(([key,label,placeholder])=><label className="prep-reflection" key={key}>{label}<textarea rows={3} maxLength={3000} value={form[key]} placeholder={placeholder} onChange={e=>change({[key]:e.target.value})}/><small>{form[key].length} / 3000</small></label>)}
        </section>
      </fieldset>
      <footer className="prep-save"><div><strong>{dirty?'Kaydedilmemiş değişikliklerin var':'Hazırlığın güncel'}</strong><small>Bu başvurunun hazırlık alanı · Değişiklikler kaydedince saklanır.</small></div><button className="btn primary" disabled={busy||!dirty}><Icon name="check" size={18}/>{busy?'Kaydediliyor…':'Hazırlığı kaydet'}</button></footer>
      <p className="prep-notice" role="status">{notice}</p>
    </form>}
  </section>;
}
