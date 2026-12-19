import {publicSelection} from '@/lib/public-selection';
import {stages} from '@/lib/study-progress';
export default function StudyProgress({days}:{days:Record<string,number>[]}){
  // Complete UTC days. Compare returns only where the full 7 days have elapsed.
  const totals = new Map<string, { open: number; save: number; forward: number }>();
  for (const row of days.slice(1,8)) {
    for (const [key, count] of Object.entries(row)) {
      if (!key.startsWith('quote:')) continue;
      const [, action, path] = key.split(':');
      if (action !== 'open' && action !== 'save' && action !== 'forward') continue;
      const entry = totals.get(path) ?? { open: 0, save: 0, forward: 0 };
      entry[action] += count;
      totals.set(path, entry);
    }
  }
  const popular = [...totals].sort((a,b)=>b[1].open-a[1].open).slice(0,5);
  const actions=[
    ['quote-copy','Quotes copied'],['quote-link','Links copied'],['quote-image','Image actions'],
    ['quote-native','Device shares'],['quote-open','Shared pages with input'],['quote-save','Recipient saves'],['quote-forward','Reshares'],
  ];
  return <section className="mx-auto max-w-6xl py-8 border-y border-[var(--hairline)]">
    <h2 className="font-serif text-2xl">From question to original text</h2>
    <p className="edition-muted my-2">Last seven complete days · visits with input. Each question counts once per stage. Reading requires 90 active seconds and 50% depth on a cited essay. Saves can happen directly in the preview.</p>
    {(['ask','prepared'] as const).map(kind=>{
      const sum=(k:string,from=1)=>days.slice(from,from+7).reduce((n,row)=>n+(row['study:'+kind+':'+k]||0),0);
      const mature=sum('read',8);
      return <div key={kind} className="py-4">
        <h3 className="font-medium">{kind==='ask'?'New questions':'Prepared answers'}</h3>
        {sum('start')?<dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-5">{['Started','Answered','Source opened','Essay read','Passage saved'].map((label,i)=>
          <div key={label}><dt className="text-sm">{label}</dt><dd className="text-2xl tabular-nums">{sum(stages[i])}</dd></div>)}</dl>:<p className="edition-muted">No measured starts yet.</p>}
        <p className="edition-muted mt-3">{mature?sum('again',8)+' of '+mature+' sustained reads were followed by a return in the next seven days.':'No completed return window with sustained reads yet.'}</p>
      </div>;
    })}
    <h3 className="mt-4 font-medium">Passage sharing</h3>
    <dl className="grid gap-3 my-3 grid-cols-2 sm:grid-cols-4">{actions.map(([k,label])=>
      <div key={k}><dt className="text-sm">{label}</dt><dd className="text-2xl">{days.slice(1,8).reduce((n,r)=>n+(r['ev:ux:'+k]||0),0)}</dd></div>)}</dl>
    <p className="edition-muted mb-3">Actions can overlap. Copies and downloads don’t confirm delivery. Opens require input. Preview links are excluded. Someone reopening a copied link can count again.</p>
    {popular.length>0 && <div className="mb-6">
      <h4 className="font-medium">Most opened passages</h4>
      {popular.map(([path, counts])=>{
        const [,kind,slug,id] = path.split('/');
        const quote = kind==='passage' && slug && id && publicSelection(slug,id);
        if (!quote) return null;
        return <div className="py-3 border-b border-[var(--hairline)]" key={path}>
          <a href={path+'#preview'} className="edition-link font-serif line-clamp-2">{quote.text}</a>
          <p className="text-sm">{quote.title} · {counts.open} opens · {counts.save} saves · {counts.forward} reshares</p>
        </div>;
      })}
    </div>}
    <p className="text-sm">Returns use the same browser, for questions started 8–14 days ago. Counts exclude marked owner traffic and recognized automation.</p>
  </section>
}
