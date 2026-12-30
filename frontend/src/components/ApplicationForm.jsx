import React,{useState} from 'react';
import Dialog from './Dialog';
import {blankApplication,jobTypes,modes,statuses,localDate} from '../domain';
import Icon from '../Icon';
export default function ApplicationForm({application,onSave,onClose,onDelete,busy}){
  const [form,setForm]=useState(()=>application?{...application,interviewAt:application.interviewAt?.slice(0,16)||'',followUpOn:application.followUpOn||'',followUpNote:application.followUpNote||'',followUpDone:application.followUpDone||false}:blankApplication());
  const [error,setError]=useState('');
  const field=name=>{
    const update=e=>{const value=e.target.value;setForm(previous=>({...previous,[name]:value,...(['followUpOn','followUpNote'].includes(name)?{followUpDone:false}:{})}));};
    return {name,value:form[name],onChange:update,onInput:update};
  };
  async function submit(e){
    e.preventDefault();setError('');
    // Read the native controls at submit time, including partially committed date pickers.
    const values=Object.fromEntries(new FormData(e.currentTarget));
    try{await onSave({...values,interviewAt:values.interviewAt||null,followUpOn:values.followUpOn||null,followUpDone:form.followUpDone,version:application?.version??null});}catch(err){setError(err.message);}
  }
  return <Dialog wide title={application?'Başvuruyu düzenle':'Yeni bir fırsat ekle'} subtitle="Küçük bir adım, yeni bir başlangıç." onClose={onClose} busy={busy}><form onSubmit={submit}>
    <div className="form-body"><div className="form-grid">
      <label>Şirket <span>*</span><input autoFocus required maxLength={100} placeholder="Örn. Atlas Teknoloji" {...field('company')}/></label>
      <label>Pozisyon <span>*</span><input required maxLength={120} placeholder="Örn. Java Geliştirici Stajyeri" {...field('position')}/></label>
      <label>Başvuru türü<select {...field('jobType')}>{Object.entries(jobTypes).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>Çalışma şekli<select {...field('workMode')}>{Object.entries(modes).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>Konum<input maxLength={100} placeholder="Şehir veya ülke" {...field('location')}/></label>
      <label>Durum<select {...field('status')}>{Object.entries(statuses).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select></label>
      <label>Kayıt / başvuru tarihi <span>*</span><input type="date" required max={localDate()} {...field('appliedOn')}/></label>
      <label>Görüşme tarihi ve saati<input type="datetime-local" {...field('interviewAt')}/></label>
      <label className="span-two">İlan bağlantısı<input type="url" maxLength={1000} placeholder="https://..." {...field('link')}/></label>
      <label className="span-two">Notların<textarea rows={3} maxLength={4000} placeholder="Görüşme detayları, hazırlanacak konular, aklındaki sorular…" {...field('notes')}/><small>{form.notes.length} / 4000</small></label>
      <fieldset className="follow-up-fields span-two"><legend><Icon name="clock" size={18}/> Sonraki adımın</legend><p>Bu başvuru için tek bir takip adımı planla. Tarih veya adım değişince yeniden bekleyen iş olur.</p><div className="form-grid">
        <label>Takip tarihi<input type="date" required={Boolean(form.followUpNote)} {...field('followUpOn')}/></label>
        <label>Yapılacak adım<input maxLength={240} placeholder="Örn. İnsan kaynaklarına geri dönüş sor" {...field('followUpNote')}/></label>
      </div>{form.followUpOn&&<div className="follow-up-form-actions"><label className="follow-up-checkbox"><input type="checkbox" checked={form.followUpDone} onChange={e=>setForm(previous=>({...previous,followUpDone:e.target.checked}))}/> Tamamlandı</label><button type="button" className="text-btn" onClick={()=>setForm(previous=>({...previous,followUpOn:'',followUpNote:'',followUpDone:false}))}>Takibi kaldır</button></div>}<small>Takip, uygulama içinde gösterilir. E-posta veya sistem bildirimi gönderilmez.</small></fieldset>
    </div><p className="form-hint">Tarih ve saatler bilgisayarının yerel saatine göredir. Görüşme listesinde görünmek için durumu “Görüşme” seç.</p>{error&&<p className="error" role="alert">{error}</p>}</div>
    <footer className="dialog-footer">{application&&<button type="button" className="danger-link" disabled={busy} onClick={()=>onDelete(application)}><Icon name="trash" size={17}/> Sil</button>}<div className="footer-actions"><button type="button" className="btn secondary" disabled={busy} onClick={onClose}>Vazgeç</button><button className="btn primary" disabled={busy}>{busy?'Kaydediliyor…':application?'Değişiklikleri kaydet':'Başvuruyu ekle'}</button></div></footer>
  </form></Dialog>;
}
