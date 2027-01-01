export const preparationTasks=[
  ['COMPANY','Şirketi araştır','Ürünlerini, ekibini ve çalışma alanını incele.'],
  ['ROLE','İlanı tekrar incele','Beklentileri kendi deneyimlerinle eşleştir.'],
  ['PORTFOLIO','Projeni ve özgeçmişini hazırla','Anlatacağın projeyi aç, kısa bir demo dene.'],
  ['INTRODUCTION','Kendini tanıtmayı prova et','Kısa, somut bir giriş ve proje örneği hazırla.'],
  ['QUESTIONS','Sorularını hazırla','Ekibe, role ve sonraki adımlara dair sorular yaz.']
];
export const questionPrompts=['Kendinden ve ilgilendiğin alanlardan bahseder misin?','Bir projende karşılaştığın sorunu nasıl çözdün?','Bu şirkette ve pozisyonda neden çalışmak istiyorsun?'];
export function preparationProgress(completedTasks=[]){
  const known=new Set(preparationTasks.map(([key])=>key));
  const done=new Set(completedTasks.filter(key=>known.has(key))).size;
  return {done,total:known.size,percent:Math.round(done/known.size*100)};
}
export function preparationSnapshot(form){
  return JSON.stringify({...form,completedTasks:[...form.completedTasks].sort()});
}
