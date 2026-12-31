'use client'
import {useEffect,useId,useRef,useState} from 'react'
import type {FormEvent,ReactNode} from 'react'
import {Map as MapIcon,BookOpen,Share2,Power,Leaf,Zap,ArrowRight,Menu,MapPin,ChevronRight,ChevronDown,FileText,Landmark,Building2,ShieldCheck,Check,CheckCircle2,Mail,Copy,X,LoaderCircle,MessageSquareText,Construction,Phone,AlertCircle,Pencil,MailOpen,Scale,Search,CalendarDays,Archive,ContactRound,ListChecks} from 'lucide-react'
import type {Match} from '../lib/lookup'
import {addressReady,findOfficials,senderForDrafts} from '../lib/client-lookup'
import {serviceMap,serviceNote,serviceOptions,matchesServiceMap,region,energySources,hasName,publicSources,pbrURL,topics,councilURL,districtsURL,utcURL,emptyProfile,draft,contacts,includesOutageDetails,impactLabels,mailLink,toolShare,subjectLine,tones,locationLine} from '../lib/messages'
import {editOutageText,outageDetails,outageNote,outageText,personalTone,updateOutageChoices} from '../lib/messages'
import type {OutageDetails,Profile,Service} from '../lib/messages'
import {dayInWA,dockets,docketState,displayDay,urls,reviewDates,registerSources} from '../lib/records'
import Facts,{Resource} from './facts'

import StreetInput from './StreetInput'
import ReadingControls from './ReadingControls'
import UsageCounters from './UsageCounters'
const icons=[FileText,Scale,Landmark,Building2,Construction]
const key='wa-power-actions-v1'
const ac=new Set(topics.map((_,i)=>String(i)))
type Responses=Record<string,string>
function AddressFields({p,change,suggest}:{p:Profile,change:(value:Profile)=>void,suggest:boolean}){
  return <>
    <StreetInput p={p} change={change} enabled={suggest}/>
    <label>Mailing city<input autoComplete="address-level2" value={p.city} maxLength={60} required pattern=".*\S.*" onChange={e=>change({...p,city:e.target.value})} placeholder="City or town"/></label>
    <label>ZIP code<input autoComplete="postal-code" inputMode="numeric" value={p.zip} maxLength={10} required pattern="(98[0-9]{3}|99[0-4][0-9]{2})(-[0-9]{4})?" title="Enter a Washington ZIP code, such as 98052 or 98052-1234" onChange={e=>change({...p,zip:e.target.value})} placeholder="98052"/></label>
  </>
}

function SenderFields({p,set,offerAddress=false}:{p:Profile,set:(p:Profile)=>void,offerAddress?:boolean}){
  const [nameChecked,setNameChecked]=useState(false)
  const nameMissing=nameChecked&&!hasName(p.name)
  const nameHelp=useId()
  return <>
    <div className="sender-name"><label>Full name <span className="opt">(required)</span>
      <input type="text" autoComplete="name" required pattern=".*\p{L}.*" title="Enter your full name for the email signature" maxLength={100} value={p.name} onChange={e=>set({...p,name:e.target.value})} placeholder="First and last name"
        onInvalid={()=>setNameChecked(true)} aria-invalid={nameMissing||undefined} aria-describedby={nameMissing?nameHelp:undefined}/>
      </label>
      {nameMissing&&<span id={nameHelp} className="name-error" role="alert">Enter your full name for the email signature.</span>}
    </div>
    <details className="experience">
      <summary><ContactRound aria-hidden="true" size={18}/>UTC reply details <span className="opt">(optional)</span><ChevronDown className="chev" size={19}/></summary>
      <div className="experience-content">
        <div className="small">The UTC recommends a mailing address, phone and email for replies. These fields go only into your two UTC drafts. Public comments can be inspected by others. <Resource href={publicSources.utcRule}>WA contact guidance</Resource></div>
        <label>Mailing address<input autoComplete="off" value={p.mailing??''} maxLength={220} placeholder="Street or PO box, city, state and ZIP" onChange={e=>set({...p,mailing:e.target.value})}/></label>
        {offerAddress&&p.street.trim()&&p.city.trim()&&p.zip.trim()&&<button className="text-link" type="button" onClick={()=>set({...p,mailing:[p.street.trim(),p.city.trim(),'WA '+p.zip.trim()].join(', ')})}>Use lookup address for UTC replies</button>}
        <label>Phone number<input type="tel" autoComplete="off" maxLength={35} value={p.phone??''} onChange={e=>set({...p,phone:e.target.value})}/></label>
        <label>Reply email<input type="email" autoComplete="off" maxLength={254} value={p.replyEmail??''} onChange={e=>set({...p,replyEmail:e.target.value})}/></label>
      </div>
    </details>
  </>
}

function OutageFields({p,set}:{p:OutageDetails,set:(p:OutageDetails)=>void}){
  const helpId=useId()
  const text=outageText(p)
  function toggleImpact(index:number){
    const impacts=p.impacts.includes(index)?p.impacts.filter(k=>k!==index):[...p.impacts,index]
    set(updateOutageChoices(p,{impacts}))
  }
  return <div className="experience-content">
      <div className="fields"><label>Time without power<input type="number" min="0" max="100000" step="any" inputMode="decimal" value={p.hours} placeholder="Approximate" onChange={e=>set(updateOutageChoices(p,{hours:e.target.value}))}/></label>
      <label>Unit<select value={p.unit} onChange={e=>set(updateOutageChoices(p,{unit:e.target.value}))}><option value="hours">Hours</option><option value="days">Days</option></select></label></div>
      <span className="label">How were you affected?</span>
      <div className="impacts" role="group" aria-label="How were you affected?">{impactLabels.map((label,i)=><button type="button" key={i} aria-pressed={p.impacts.includes(i)} onClick={()=>toggleImpact(i)}>{p.impacts.includes(i)&&<Check size={16}/>}{label}</button>)}</div>
      <div>
        <label>In your own words <span className="opt">(optional)</span>
          <textarea maxLength={Math.max(400,text.length)} rows={3} value={text} aria-describedby={helpId} placeholder="What happened during the outage?" onChange={e=>set(editOutageText(p,e.target.value))}/>
        </label>
        <p className="small outage-help" id={helpId}>{p.reworded?'You’ve edited the wording. Check that it still matches your experience.':'Your choices fill in this paragraph. Edit it or add your own details.'}</p>
      </div>
    </div>
}

function OutagePrompt({initial,apply,close}:{initial:OutageDetails,apply:(details?:OutageDetails)=>void,close:()=>void}){
  const [details,setDetails]=useState(initial)
  const ready=!!outageNote(details)
  return <Sheet compact name="How did the outage affect you?" close={close}>
    <form className="outage-prompt" autoComplete="off" spellCheck={false} onSubmit={event=>{
      event.preventDefault()
      if(ready)apply(details)
    }}>
      <p>Enter how long you lost power, choose what happened, or write a few words. One detail is enough.</p>
      <OutageFields p={details} set={setDetails}/>
      <p className="small">These details can appear in all five drafts. We’ll keep your edits. Leave out anything you wouldn’t want in a public record.</p>
      <div className="prompt-actions">
        <button type="submit" className="primary" disabled={!ready}><Check size={18}/>Use these details</button>
        <button type="button" className="secondary" onClick={()=>apply()}>Skip for now</button>
      </div>
    </form>
  </Sheet>
}
async function copyText(value:string){
  try{await navigator.clipboard.writeText(value);return true}catch{
    const el=document.createElement('textarea')
    el.value=value
    el.style.cssText='position:fixed;left:-5000px;top:0'
    const prev=document.activeElement as HTMLElement|null
    ;(document.querySelector('dialog[open]')||document.body).appendChild(el)
    el.select()
    try{return document.execCommand('copy')}catch{return false}finally{el.remove();prev?.focus()}
  }
}
function CopyAction({label,value,detail}:{label:string,value:string,detail?:string}){
  const [status,change]=useState('')
  useEffect(()=>{if(!status)return;const t=setTimeout(()=>change(''),2400);return ()=>clearTimeout(t)},[status])
  return <button className="copy" type="button" disabled={!value} onClick={async()=>{
    if(!await copyText(value)){window.prompt('Copy this text',value);return}
    change('Copied!')
  }} aria-label={(status||label)+(detail?' · '+detail:'')} title={label}>{status?<Check size={18}/>:<Copy size={16}/>}<span aria-live="polite">{status||label}</span></button>
}

const offlineReview=false
function Instructions({matched,goTo}:{matched:boolean,goTo:(side:'form'|'plan')=>void}){
  return <div className="instructions" id="instructions">
    <p>Choose any of the five actions. The tool prepares your message. You decide whether to send it.</p>
    {!matched&&<p className="utc-shortcut"><strong>Only writing to the Washington Utilities and Transportation Commission (UTC)?</strong> Skip the address lookup. Select <strong>Review draft</strong> on action 1 or 2, add your name, then select <strong>Prepare UTC draft</strong>. Continue at step 5.</p>}
    <ol role="list">
      <li><h3>Enter your Washington address</h3>
        <p>{offlineReview?'Choose a public sample address for this offline review.':'Start typing your street address. Select a suggestion to fill in the city and ZIP, or enter all three fields yourself.'} Add your full name for the signature. Open Privacy to turn off suggestions before typing.</p>
      </li>
      <li><h3>Choose what to share</h3>
        <p>Your street is included by default for legislators, local officials and PSE. Uncheck the address box to omit it. The UTC receives a street address only if you add it in reply details. <strong>My outage experience</strong> and <strong>UTC reply details</strong> are optional. Your comments may become public.</p>
      </li>
      <li><h3>Find your officials</h3>
        <p>Select <strong>Find My Officials</strong>. Check your district and the serving officials. Choose the PSE services on your bill, or leave <strong>I’m unsure</strong> selected. You can write even if PSE isn’t your utility. If the address is wrong, select <strong>Edit details</strong>.</p>
      </li>
      <li><h3>Pick an action</h3>
        <p>Choose <strong>Review draft</strong> for UTC rates (1), UTC reliability standards (2), state legislation (3), local coordination (4) or PSE’s infrastructure plan (5). Check the UTC notice first. An inquiry does not file a comment.</p>
      </li>
      <li><h3>Make the message yours</h3>
        <p>Choose a tone. If you haven’t described an outage yet, <strong>Personal impact</strong> lets you add a detail or skip that step. Shareholder-funded outage credits are included by default. Uncheck the option to leave them out. To add figures and sources to this draft, check <strong>Include clean energy costs and refunds</strong>. Open <strong>Choose or edit subject</strong>, then edit the email body. Keep your full name on its own line in the signature.</p>
      </li>
      <li><h3>Review and send</h3>
        <p>Review your personal details and recipients first. Select <strong>Open in Email App</strong>. If the app fails to open or cuts off text, copy the address, subject and full body into a new message. Use the contact form for any office without email.</p>
        <p>Select <strong>Mark as done</strong> to track your own progress. Uncheck to undo. These checkmarks are saved in this browser. Draft viewed and Email app requested reflect what you did on this page. The site cannot detect delivery.</p>
      </li>
    </ol>
    <div className="guide-actions">
      {!matched&&<button className="primary" onClick={()=>goTo('form')}><MapPin size={18}/>Go to address form</button>}
      <button className={matched?'primary':'secondary'} onClick={()=>goTo('plan')}><ListChecks size={19}/>View actions</button>
    </div>
  </div>
}

function PrivacyDetails({suggest,setSuggest}:{suggest:boolean,setSuggest:(value:boolean)=>void}){
  return <div className="privacy-details" id="privacy">
    <p className="privacy-lead"><ShieldCheck size={21}/><span><strong>Your name and drafts stay in this browser.</strong> You can prepare a UTC comment without entering a street address.</span></p>
    <section><h3>What stays in your browser?</h3>
      <p>The app writes your drafts here. It never uploads your name, reply details, outage story or edits to look up officials. It saves the numbers of completed checklist items in this browser.</p>
    </section>
    {!offlineReview&&<section><h3>What does PSE Lines share?</h3>
      <p>PSE Lines opens in a separate tab. Its Find address form has its own suggestions switch and sends your submitted address to the U.S. Census Bureau through this site. Map searches stay separate from your drafts. After a successful lookup the linked map centers on your location. Only the coordinates, county and display settings pass between tabs in memory. The map URL contains no address or coordinates. Esri receives tile requests for the area you view. The optional live map also contacts ArcGIS and Overpass. Imported files stay in your browser.</p>
    </section>}
    {!offlineReview&&<section><h3>How do the footer counts work?</h3>
      <p>The site stores two totals. It counts first visits when a browser has no “counted” flag for this site. Every browser saves the same flag. Clearing site data, private browsing or switching devices can count you again. Shared browsers count once. Browsers that block storage may be missed.</p>
      <p>Each complete address submitted through Find My Officials or Find address on PSE Lines counts, even if you repeat a search or get no match. Typing and suggestions don’t count. The counters store no addresses, names, IP addresses or visitor IDs.</p>
    </section>}
    <section><h3>{offlineReview?'How does this offline review work?':'What if I look up my address?'}</h3>
      {offlineReview?<p>This standalone file matches only the built-in public examples. No address leaves your device for lookup.</p>:<>
        <p>When you pause while typing a street address, the site’s server sends the partial street to the Washington Department of Revenue’s address locator for suggestions. Choosing a match fills the city and ZIP. You can edit both fields or type them yourself.</p>
        <label className="check"><input type="checkbox" checked={suggest} onChange={e=>setSuggest(e.target.checked)}/>Show address suggestions as I type</label>
        <p>When you select Find My Officials, the site’s server sends your street, city and five-digit ZIP to the U.S. Census Bureau. For King County addresses, it sends the resulting coordinates to King County’s mapping service. It checks two public Legislature directories without your personal details.</p>
        <p>This app does not store addresses. The hosting and lookup providers may keep their own request logs. Their retention periods have not been verified. The app caches only public roster data for up to 15 minutes.</p>
      </>}
    </section>
    <section><h3>Who receives my draft?</h3>
      <p>Street address inclusion starts on for legislators, local officials and PSE. Uncheck it before lookup to omit your street. UTC drafts include a mailing address only when you add it separately. Your outage details can appear in all five drafts. Your service choice stays in this browser and affects the wording.</p>
      <p>The tool never sends email. Open in Email App passes the draft to your mail app. Copy puts the selected text on your clipboard. Either may sync across devices. Review your details before sending. <Resource href={utcURL}>UTC public comments</Resource> become part of the public record.</p>
    </section>
    <section><h3>Sharing and other websites</h3>
      <p>Share this tool includes only the invitation shown, without your details or drafts. External links open other sites. Visiting a site lets its host receive connection details such as your IP address.</p>
    </section>
  </div>
}

function ServiceChoice({match,service,change,day}:{match:Match,service:Service,change:(s:Service)=>void,day:string}){
  const inconsistent=!matchesServiceMap(match.county,service)
  return <fieldset className="provider">
    <legend>Which PSE services are on your bill?</legend>
    <p className="small">{day<reviewDates.coverage.review?serviceNote(match.county):'Check the current service map and your bill.'} <Resource href={serviceMap}>PSE map</Resource></p>
    <div className="services">{(Object.keys(serviceOptions) as Service[]).map(value=>
      <label key={value}><input type="radio" name="service" checked={value===service} onChange={()=>change(value)}/><span>{serviceOptions[value]}</span></label>)}</div>
    <div className="small" role="status">{inconsistent?'Your selection differs from the county map. Check your bill. The draft won’t assume PSE owns your local lines.':
      service==='unknown'?'Your address identifies officials. Until you confirm your service, drafts ask who supplies your power.':
      service==='neither'?'Your drafts focus on statewide policy and your local provider. You can ask PSE about its regional plans.':
      service==='gas'?'Gas costs and electric reliability are treated separately.':'Your drafts reflect the service you selected. The site does not check your account.'}</div>
  </fieldset>
}

function ReferenceList({day}:{day:string}){
  const sources=registerSources(publicSources,energySources.refund,serviceMap)
  return <div className="facts source-dates"><details className="energy-sources">
    <summary>Sources and review dates <ChevronDown size={18} className="chev"/></summary>
    <p>Review dates flag when to check again. The linked agency notices and orders determine what applies.</p>
    {sources.map(source=><div key={source.url}>
      <Resource href={source.url}>{source.label}</Resource>
      <div className="small">Checked {displayDay(source.checked)} · {day>=source.review?'Recheck due':'Review by '+displayDay(source.review)}</div>
    </div>)}
  </details></div>
}

function DraftDisclosure({profile,body,subject,edited,action,match}:{profile:Profile,body:string,subject:string,edited:boolean,action:number,match:Match|null}){
  const present=(x?:string)=>!!x?.trim()&&body.includes(x.trim())
  const details=[present(profile.name)&&'full name',present(profile.street)&&'street address',
    present(profile.city)||present(match?.city)?'city':'',present(profile.zip)&&'ZIP code',
    match&&present(match.county+' County')&&'county',
    present(profile.mailing)&&'mailing address',present(profile.phone)&&'phone',present(profile.replyEmail)&&'reply email',
    includesOutageDetails(profile,body,subject)&&'outage details'].filter(Boolean)
  return <div className="small draft-notice"><ShieldCheck size={17}/><div>
    <strong>Check before copying or opening</strong>
    <div>{details.length?'This message includes '+new Intl.ListFormat('en-US').format(details.filter((s):s is string=>!!s))+'. ':''}
      {edited?'Check your own edits for other personal information. ':''}
      {action===4?'PSE receives the details you choose to send.':'Messages to public agencies may become public records.'}</div>
  </div></div>
}

function ShareDialog({info,close}:{info:ReturnType<typeof toolShare>,close:()=>void}){
  const [failed,setFailed]=useState(false)
  // Apple platforms may ignore an SMS body. Prefer their share sheet when available.
  const nativeMessages=!failed&&/Macintosh|iPad|iPhone|iPod/.test(navigator.userAgent)&&typeof navigator.share==='function'
  return <Sheet name="Share this tool" close={close} compact>
    <div className="share-panel">
      <p className="share-preview">{info.text}</p>
      {!info.site&&<p className="small offline-note">Local review · The site link will appear here after publication.</p>}
      <div className="share-actions">
        <a href={info.sms} onClick={async event=>{
          if(!nativeMessages)return
          event.preventDefault()
          try{await navigator.share({text:info.text})}
          catch(error){if(!(error instanceof Error&&error.name==='AbortError'))setFailed(true)}
        }}><MessageSquareText size={20}/>Text message</a>
        <a href={info.email}><Mail size={20}/>Email</a>
        <CopyAction label="Copy" value={info.text}/>
      </div>
      <p className="small" role="status">{failed?'Sharing was unavailable. Try Text message again or copy the message and paste it into your app.':nativeMessages?'For text messages, choose Messages in the share sheet.':'If your app doesn’t open or leaves the message blank, use Copy and paste it into your app.'}</p>
      <p className="small disclosure"><ShieldCheck size={17}/>Only the message above is shared. You choose who receives it and when to send it.</p>
    </div>
  </Sheet>
}

function Sheet({name,close,children,compact=false,caption}:{name:string,close:()=>void,children:ReactNode,compact?:boolean,caption?:string}){
  const el=useRef<HTMLDialogElement>(null)
  const titleId=useId()
  useEffect(()=>{const d=el.current!;const prev=document.activeElement as HTMLElement;const overflow=document.body.style.overflow
    d.showModal();document.body.style.overflow='hidden'
    return ()=>{d.close();document.body.style.overflow=overflow;prev?.focus({preventScroll:true})}},[])
  return <dialog ref={el} className={compact?'share-dialog':undefined} aria-labelledby={titleId} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===el.current)close()}}>
    <div className="sheet-in">
      <div className="sheet-head">
        <div>{caption&&<span className="case-label amber">{caption}</span>}<h2 id={titleId}>{name}</h2></div>
        <button onClick={close} aria-label="Close" className="close"><X size={21}/></button>
      </div>
      {children}
    </div>
  </dialog>
}

export default function Home(){
  const [p,setP]=useState<Profile>(emptyProfile)
  const [suggest,setSuggest]=useState(!offlineReview)
  const [includeLookupStreet,setIncludeLookupStreet]=useState(true)
  function changeAddress(value:Profile){
    setError('')
    setP(value)
  }
  const [busy,setBusy]=useState(false)
  const [submissions,setSubmissions]=useState(0)
  const [error,setError]=useState('')
  const [previousMatch,setMatch]=useState<Match|null>(null)
  const [matchedProfile,setProfile]=useState<Profile>(emptyProfile)
  const [directProfile,setDirectProfile]=useState<Profile>(emptyProfile)
  const [editing,setEdit]=useState(true)
  const match=editing?null:previousMatch
  const profile=match?matchedProfile:directProfile
  const experience=outageNote(profile)
  const context=match?'matched':'direct'
  const [activity,setActivity]=useState<Responses>({})
  const [done,setDone]=useState<string[]>([])
  const [sheet,open]=useState<number|null>(null)
  const [share,setShare]=useState<ReturnType<typeof toolShare>|null>(null)
  const [tone,setTone]=useState(()=>topics.map(()=>0))
  const [promptForImpact,setPromptForImpact]=useState(false)
  const [includeCredits,setIncludeCredits]=useState(()=>topics.map(()=>true))
  const [comparisonFirst,setComparisonFirst]=useState(false)
  const [mailRequest,setMailRequest]=useState('')
  const [now,setNow]=useState(()=>new Date())
  useEffect(()=>{
    const refresh=()=>setNow(new Date())
    const timer=window.setInterval(refresh,60000)
    window.addEventListener('focus',refresh)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}
  },[])
  const day=dayInWA(now)
  const caseInfo=dockets.map(d=>docketState(d,now))
  const verified=match?.rosterStatus==='current'&&!!match.validUntil&&day<match.validUntil
  const service=profile.service??'unknown'
  const [includeEnergy,setIncludeEnergy]=useState(()=>topics.map(()=>false))
  const [edits,setEdits]=useState<Responses>({})
  const actions=useRef<HTMLElement>(null)
  const form=useRef<HTMLElement>(null)
  const lookupForm=useRef<HTMLFormElement>(null)
  const [lookupAfterClose,setLookupAfterClose]=useState(false)
  useEffect(()=>{
    // A modal makes the lookup fields inert. Let it close before native validation moves focus.
    if(lookupAfterClose&&sheet===null){
      setLookupAfterClose(false)
      lookupForm.current?.requestSubmit()
    }
  },[lookupAfterClose,sheet])
  const [instructions,setInstructions]=useState(false)
  useEffect(()=>{
    if(window.location.hash==='#privacy')open(-2)
    if(window.location.hash==='#instructions')setInstructions(true)
    try{
      const stored=JSON.parse(localStorage.getItem(key)||'[]')
      if(Array.isArray(stored))setDone(Array.from(new Set<string>(stored.filter(s=>ac.has(s)))))
    }catch{}
  },[])
  function mark(i:number){
    const id=String(i)
    const changed=done.includes(id)?done.filter(n=>n!==id):[...done,id]
    setDone(changed)
    try{localStorage.setItem(key,JSON.stringify(changed))}catch{}
  }
  function focusSection(side:'form'|'plan'){
    setTimeout(()=>{
      const target=side==='form'?form.current:actions.current
      target?.focus({preventScroll:true})
      target?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})
    },80)
  }
  function edit(){open(null);setEdit(true);setError('');focusSection('form')}
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(busy||!hasName(p.name))return
    const includeStreet=includeLookupStreet&&addressReady(p)
    if(!addressReady(p)){setError('Enter a street address, mailing city and Washington ZIP code.');return}
    if(Object.keys(edits).length&&!window.confirm('Regenerate emails and replace your custom edits?'))return
    e.currentTarget.scrollIntoView({block:'nearest'})
    setError('');setBusy(true)
    const controller=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),18000)
    try{
      // Only an explicit online address search can reach the lookup service.
      const data=await findOfficials(p,controller.signal,fetch)
      if('error' in data){setError(data.error);return}
      setMatch(data)
      setProfile({...senderForDrafts(p,includeStreet),service:'unknown'})
      if(!outageNote(p))setTone(prev=>prev.map(t=>t===personalTone?0:t))
      setNow(new Date());setActivity({});setDirectProfile(emptyProfile);setMailRequest('');setIncludeCredits(topics.map(()=>true))
      setEdit(false);setEdits({});setIncludeEnergy(topics.map(()=>false))
      focusSection('form')
    }catch{setError('We couldn’t connect. Check your internet connection and try again.')}
    finally{clearTimeout(timeout);setBusy(false);setSubmissions(n=>n+1)}
  }
  const i=sheet??-1
  const recipients=contacts(i<0?0:i,match,now)
  const separate=recipients.filter(c=>!c.email)
  const emails=recipients.flatMap(r=>r.email.split(',')).map(s=>s.trim()).filter(Boolean).join(', ')
  const progressKey=(j:number)=>[context,service,j].join('-')
  const activityKey=progressKey(i)
  const editingKey=[context,i,tone[i],service,includeEnergy[i]?'energy':'standard',includeCredits[i]?'credits':'plain',caseInfo[i]?.kind,i===2&&verified].join('-')
  const message=i>=0&&hasName(profile.name)?(edits[editingKey]??draft(i,tone[i],profile,match,includeEnergy[i],includeCredits[i],now)):''
  const signed=hasName(profile.name)&&message.split('\n').some(line=>line.trim()===profile.name.trim())
  useEffect(()=>{
    if(i<0||!signed||((i===2||i===3)&&!match))return
    setActivity(prev=>prev[activityKey]?prev:{...prev,[activityKey]:'Draft viewed'})
  },[i,signed,activityKey,match])
  const subjectKey='subject-'+editingKey
  const choice=edits[subjectKey]??''
  const subject=i<0?{full:'',options:[],suggestion:''}:subjectLine(i,tone[i],profile,match,includeEnergy[i],edits[subjectKey+'-'+choice],choice,includeCredits[i],now)
  const wordingKey=subjectKey+'-'+subject.suggestion
  const link=mailLink(emails,subject.full,signed?message:'')
  function resetEdit(key:string){
    const next={...edits}
    delete next[key]
    setEdits(next)
  }
  function changeOutage(details:OutageDetails,fromDraft=false){
    // Never copy address or reply fields from the lookup form into a redacted draft.
    const sameSender=hasName(profile.name)&&profile.name.trim()===p.name.trim()
    if(!fromDraft||sameSender)setP(prev=>({...prev,...details}))
    if(fromDraft||sameSender){
      const update=match?setProfile:setDirectProfile
      update(prev=>({...prev,...details}))
    }
  }
  function updateTone(j:number){
    if(j===personalTone&&!experience){
      setPromptForImpact(true)
      return
    }
    setTone(prev=>prev.map((t,k)=>k===i?j:t))
  }
  function applyImpact(details?:OutageDetails){
    if(details)changeOutage(details,true)
    setPromptForImpact(false)
    setMailRequest('')
    setTone(prev=>prev.map((t,k)=>k===i?personalTone:t))
  }
  const close=()=>{setPromptForImpact(false);setMailRequest('');open(null)}
  function startDirect(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(!hasName(p.name))return
    const retained=Object.entries(edits).filter(([key])=>!key.replace(/^subject-/,'').startsWith('direct-'))
    if(retained.length!==Object.keys(edits).length&&!window.confirm('Update sender details and replace your edits to drafts prepared without an address lookup?'))return
    setEdits(Object.fromEntries(retained))
    setActivity(prev=>Object.fromEntries(Object.entries(prev).filter(([key])=>!key.startsWith('direct-'))))
    setDirectProfile({...p,name:p.name.trim(),street:'',city:'',zip:''})
    if(!outageNote(p))setTone(prev=>prev.map(t=>t===personalTone?0:t))
  }
  function showFacts(compare=false){setComparisonFirst(compare);open(-1)}
  function privacyLink(label:string){
    return <a href="#privacy" className="privacy-link" aria-haspopup="dialog" onClick={event=>{event.preventDefault();open(-2)}}><ShieldCheck size={17}/>{label}</a>
  }
  const [fontSize,setFontSize]=useState(1)
  const [contrast,setContrast]=useState(false)
  // A random, per-page channel pairs only this hub and maps opened from it.
  // Never serialize the lookup point into a link, local storage or a draft.
  const [mapKey,setMapKey]=useState('')
  useEffect(()=>{
    if(!offlineReview && 'BroadcastChannel' in window && typeof window.crypto?.randomUUID==='function')setMapKey(crypto.randomUUID())
  },[])
  useEffect(()=>{
    if(!mapKey)return
    const channel=new BroadcastChannel('pse-lines-'+mapKey)
    const sync=()=>channel.postMessage({type:'lookup',size:fontSize,contrast,
      point:previousMatch?.point?{...previousMatch.point,county:previousMatch.county}:null})
    channel.onmessage=event=>{if(event.data==='ready')sync()}
    sync()
    return ()=>channel.close()
  },[mapKey,previousMatch,fontSize,contrast])
  const mapUrl=mapKey?'/pse-lines/#'+mapKey:'/pse-lines/'
  const [navigation,setNavigation]=useState(false)
  function closeInstructions(){
    setInstructions(false)
    if(window.location.hash==='#instructions'){
      window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search)
    }
  }
  const titles=topics.map(t=>t.title)
  const descriptions=[
    'Ask how the Washington Utilities and Transportation Commission (UTC) reviews PSE projects, customer costs and reliability commitments.',
    'Ask the UTC, Washington’s utility regulator, to tie earnings to fewer and shorter outages and publish results for each circuit.',
    'Ask for a law requiring public repair timelines, measurable improvements and oversight when utilities miss their targets.',
    'Ask your city or county to coordinate with the electric utility and report planned work, costs and completion dates.',
    !match||!matchesServiceMap(match.county,service)||day>=reviewDates.coverage.review?'Ask PSE how it prioritizes infrastructure across its system and where to track its progress.':
    service==='gas'?'Ask PSE’s Major Projects team about gas infrastructure and coordination with your electricity provider.':
      service==='neither'||(match&&!region(match.county))?'Ask how PSE prioritizes infrastructure across its electric system and where to track the results.':
      'Ask PSE’s Major Projects team which upgrades are planned for your area, when work will finish and how to track the results.'
  ]
    return <div id="top" className={'hub'+(contrast?' contrast':'')+(fontSize===2?' enlarged':'')}>
    <div className="forest" aria-hidden="true"/>
    <header className="mast glass">
      <a className="brand" href="#top" onClick={()=>setNavigation(false)}>
        <span className="brand-icon" aria-hidden="true"><Power/><Leaf/></span>
        <span>WA Power Accountability<small>Civic Action Hub</small></span>
      </a>
      <nav id="main-menu" aria-label="Main" className={navigation?'open':''}>
        <button onClick={()=>{setNavigation(false);focusSection('plan')}}>Take Action</button>
        <button onClick={()=>{setNavigation(false);showFacts(true)}}>UK vs WA<span> Comparison</span></button>
      </nav>
      <div className="header-links">
        {!offlineReview&&<a className="guide-link" href={mapUrl} target="_blank" rel="noopener noreferrer" title="Open the PSE grid map in a new tab"><MapIcon size={18} aria-hidden="true"/>PSE Lines</a>}
        <a className="guide-link" href="#instructions" aria-haspopup="dialog" onClick={event=>{
            if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
            event.preventDefault()
            event.currentTarget.focus({preventScroll:true})
            setNavigation(false)
            setInstructions(true)
        }}><BookOpen size={18} aria-hidden="true"/>Instructions</a>
      </div>
      <ReadingControls fontSize={fontSize} setFontSize={setFontSize} contrast={contrast} setContrast={setContrast}/>
      <button type="button" className="share" aria-label="Share this tool" aria-haspopup="dialog" onClick={()=>setShare(toolShare(window.location.origin))}><Share2 size={16}/><span>Share</span></button>
      <button className="menu-button" aria-controls="main-menu" aria-expanded={navigation} aria-label={navigation?'Close menu':'Open menu'} onClick={()=>setNavigation(!navigation)}>{navigation?<X/>:<Menu/>}</button>
    </header>
    <main className="wrap content">
        <section className={'glass finder'+(editing?'':' matched')} tabIndex={-1} ref={form} aria-label="Find your officials">
          {editing?<><div className="intro">
            <div className="eyebrow">Pacific Northwest Civic Reform</div>
            <h1>Prevent Outages. Hold Utilities Accountable.</h1>
            <p>Ask Washington officials and PSE for a plan to fix unreliable power lines, show what it costs and report whether outages fall.</p>
          </div>
          <form id="officials-lookup" ref={lookupForm} onSubmit={submit} spellCheck={false}>
            <div className="lookup-bar">
              <span className="lookup-title"><MapPin size={16}/>{offlineReview?'Offline examples':'Washington address'}</span>
              {privacyLink('Privacy')}
            </div>
            <fieldset disabled={busy} className="form-fields">
              <div className="lookup-entries address">
              <AddressFields p={p} change={changeAddress} suggest={suggest&&!busy&&!offlineReview}/>
              <SenderFields p={p} set={setP} offerAddress/>
              <div className="address-consent"><label className="check"><input type="checkbox" checked={includeLookupStreet} onChange={e=>setIncludeLookupStreet(e.target.checked)}/>Include my address for legislators, local officials and PSE</label></div>
              <details className="experience outage">
                <summary><MessageSquareText size={19}/> My outage experience <span className="opt">(optional)</span><ChevronDown className="chev" size={19}/></summary>
                <OutageFields p={outageDetails(p)} set={changeOutage}/>
              </details>
              </div>
            </fieldset>
            {error&&<div role="alert" className="warning error"><AlertCircle size={19}/><div>{error} <Resource href={districtsURL}>Official District Finder</Resource></div></div>}
            <button type="submit" className="primary find" disabled={busy}>{busy?<><LoaderCircle className="spin" size={20}/>Finding your officials…</>:<>Find My Officials<ArrowRight size={19}/></>}</button>
            <p className="privacy"><ShieldCheck size={16}/><span>Address lookup uses online services. Your name and drafts stay in your browser until you copy or open them.</span></p>
            {previousMatch&&<button type="button" className="text-link cancel" onClick={()=>{setEdit(false);setError('')}} disabled={busy}>Back to previous drafts</button>}
          </form></>:match&&<div className="result">
            <div className="head"><h1><MapPin/>{locationLine(match)}</h1><button className="why" onClick={edit}><Pencil size={16}/>Edit details</button></div>
            <p>WA Legislative District {match.ld}{match.council?' · King County Council District '+match.council:''}</p>
            {!offlineReview&&match.point&&mapKey&&<p><a className="text-link" href={mapUrl} target="_blank" rel="noopener noreferrer"><MapIcon size={16}/>View nearby feeders on PSE Lines</a></p>}
            <ServiceChoice match={match} day={day} service={service} change={value=>{setProfile({...profile,service:value});setMailRequest('')}}/>
            {!match.city&&<div className="badge">Unincorporated {match.county} County (no city council)</div>}
            {match.county==='King'&&!match.council&&<div className="missing"><p>We couldn’t confirm your King County Council district. <Resource href={councilURL}>Check your council contact</Resource> or retry the address lookup.</p></div>}
            <div className="small">{verified?'Serving legislators · '+match.rosterNote:match.rosterStatus==='current'?'This lookup has expired. Update your details to check the latest roster.':match.rosterNote||'Use the official directory to confirm your representatives.'} <Resource href={districtsURL}>Verify your officials</Resource></div>
          </div>}
        </section>
        <section className="plan" ref={actions} tabIndex={-1} aria-label="Your action plan">
          <div className="tracker glass">
            <div className="steps-total">
              <h2 aria-live="polite">{done.length} of {topics.length} marked done</h2>
              <progress max={topics.length} value={done.length} aria-label="Actions you marked done"/>
            </div>
            <div className="steps">{topics.map(({step},j)=>{
              const checked=done.includes(String(j))
              return <button className={checked?'complete':''} key={step} type="button" onClick={()=>open(j)}>
                <span className="node">{checked?<Check size={14}/>:j+1}</span>
                <span>{step}{checked&&<span className="sr-only"> completed</span>}</span>
              </button>
            })}</div>
          </div>
          {match&&<div className="ready glass" role="status"><MailOpen size={19}/>Check the recipients for each draft. Marking an action done only updates your checklist.</div>}
          <div className="items">{topics.map((topic,j)=>{
            const Icon=icons[j],checked=done.includes(String(j))
            const people=contacts(j,match,now)
            const action=j<2||match||j===4
            return <article className={'item glass'+(checked?' checked':'')} key={topic.title}>
              <div className="task-head"><span className="step-label">{checked?<CheckCircle2 size={16}/>:<Icon size={16}/>}Action {j+1} of {topics.length}{checked?' · Done':''}</span>
                {j<2&&<span className={'case-label'+(j===0?' amber':'')}>{j===0?'UE-260005':'U-210590'} · {caseInfo[j].label}</span>}
              </div>
              <h2>{titles[j]}</h2>
              <p>{descriptions[j]}</p>
              {j<2&&<p className="small date-note"><CalendarDays size={16}/>{caseInfo[j].text}</p>}
              {j===1&&<button className="text-link compare-link" onClick={()=>showFacts(true)}><BookOpen size={16}/>Compare outage protections</button>}
              {j>=2&&match&&<p className="detail-line">{j===2?(verified?'Serving now · District ':'Check district ')+match.ld:locationLine(match)}</p>}
              {j===2&&verified&&!!match?.incoming?.length&&<p className="small incoming">Incoming, for information only · {match.incoming.map(m=>m.name).join(', ')} · Jan 11, 2027</p>}
              {people.length>0&&<div className="contact-list">{people.map(person=>
                <div className="contact-tile" key={person.name}>
                  {j===2&&verified&&<span className="initials" aria-hidden="true">{person.name.split(' ').slice(0,2).map(t=>t[0]).join('')}</span>}
                  <div><strong>{person.name}</strong>{person.role&&<div className="small">{person.role}</div>}
                    {person.email?<span className="mail-address"><Mail size={14}/>{person.email}</span>:<Resource href={person.url}>{person.link||'Contact page'}</Resource>}
                  </div>
                  {person.email&&<CopyAction label="Copy email" detail={person.name} value={person.email}/>}
                </div>
              )}</div>}
              {activity[progressKey(j)]&&<p className="small detail-line">{activity[progressKey(j)]}</p>}
              <div className="task-actions">
                {action?<button type="button" className="secondary" onClick={()=>open(j)} aria-label={'Review draft for '+titles[j]}><Mail size={18}/>Review draft</button>:
                  <button type="submit" form="officials-lookup" className="secondary" disabled={busy} aria-label={'Find my officials for '+titles[j]}><Search size={18}/>{busy?'Finding your officials…':'Find my officials'}</button>}
                <label className="check"><input type="checkbox" checked={checked} onChange={()=>mark(j)} aria-label={'Mark '+topic.title+' as done'}/>{checked?'Done':'Mark as done'}</label>
              </div>
            </article>
          })}
          {!offlineReview&&<aside className="glass utc-entry" aria-labelledby="utc-heading">
            <span className="step-label"><Landmark size={16}/>Commission updates</span>
            <h2 id="utc-heading">UTC links and information</h2>
            <p>What changed at the December 17, 2026 workshop? Read how utilities will report repeat outages and what UTC staff said about who pays penalties.</p>
            <a className="guide-link" href="/utc" target="_blank" rel="noreferrer">Read the update and get the PDF <ArrowRight size={17}/></a>
          </aside>}
          </div>
          <button className="factbar glass" onClick={()=>showFacts()}><Zap size={20}/><strong>Why this matters</strong><span>Reliability plans, bills, outage credits and sources</span><ChevronRight size={18}/></button>
        </section>
    </main>
    <footer className="wrap glass">
      {!offlineReview&&<UsageCounters submissions={submissions}/>}
      <div className="footer-info"><span>WA Power Accountability Action Hub</span><span>Independent resident tool. Unaffiliated with PSE or any government agency.</span>{privacyLink('Privacy details')}</div>
      {!offlineReview&&<a href="/ekc-pud-archive" className="archive-entry"><Archive size={17} aria-hidden="true"/> EKC-PUD Archive <ChevronRight size={15} aria-hidden="true"/></a>}
    </footer>
    {share&&<ShareDialog info={share} close={()=>setShare(null)}/>}
    {instructions&&<Sheet name="Instructions" close={closeInstructions}>
      <Instructions matched={!!match} goTo={side=>{closeInstructions();focusSection(side)}}/>
    </Sheet>}
    {sheet!==null&&<Sheet key={i} name={i===-2?'Your privacy':i<0?'Why this matters':topics[i].title} close={close}
      caption={i<0?undefined:'Action '+(i+1)+' of '+topics.length+(i===0?' · Docket UE-260005':i===1?' · Docket U-210590':'')}>
      {i===-2?<PrivacyDetails suggest={suggest} setSuggest={setSuggest}/>:i<0?<><Facts comparisonFirst={comparisonFirst}/><ReferenceList day={day}/></>:<div className="compose" spellCheck={false}>
        <div className="action-overview">
        <p className="lead">{descriptions[i]}</p>
        {i<2&&<div className="case-note">
          <strong>{caseInfo[i].label}</strong> · {caseInfo[i].text}{' '}
          <Resource href={caseInfo[i].url}>{i?'UTC notices':'Check case orders'}</Resource>
          <div className="small">{caseInfo[i].kind!=='open'?'This is a request for information, not a filing. ':''}
            {i===1&&<>For an open comment period, use the UTC e-filing portal. Use the Records Center only if you cannot file online. Include the docket, name, title and date. <Resource href={pbrURL}>Filing instructions</Resource> </>}
            Checked {displayDay(dockets[i].checked)}.</div>
        </div>}
        {(i===2||i===3)&&!match&&<div className="notice"><p>Look up your address to find the right recipients for this draft.</p><button type="button" className="secondary" disabled={busy} onClick={()=>{close();setLookupAfterClose(true)}}><Search size={18}/>Find my officials</button></div>}
        {(i<2||i===4)&&!hasName(profile.name)&&<form className="form-fields" onSubmit={startDirect}>
          {i===4?<><p>For a local plan, use your address to find officials first. You can also ask PSE about its regional projects with just your name.</p>
            <button type="button" className="secondary" onClick={edit}><MapPin size={17}/>Go to address lookup</button>
            <label>Full name (required)<input autoComplete="name" required maxLength={100} pattern=".*\p{L}.*" value={p.name} onChange={e=>setP({...p,name:e.target.value})}/></label></>:
            <><p>Enter your full name to prepare a signed draft. You can write to the UTC without looking up a district.</p>
            <SenderFields p={p} set={setP}/></>}
          <button type="submit" className="primary"><MailOpen size={19}/>Prepare {i===4?'PSE':'UTC'} draft</button>
        </form>}
        </div>
        {hasName(profile.name)&&(i<2||i===4||match)&&<>
        <aside className="recipient-pane"><h3>Recipients</h3>
        {!match&&<button className="text-link" onClick={()=>{setDirectProfile(emptyProfile);setMailRequest('')}}>Edit sender details</button>}
        {i<2&&<details className="utc-note"><summary>UTC reply guidance<ChevronDown className="chev" size={16}/></summary><div className="small">For a reply, the UTC recommends including your full name, mailing address, telephone and email. If writing for an organization, include its name and your role. Comments can become public. <Resource href={publicSources.utcRule}>WAC 480-07-140</Resource></div></details>}
        {i===4&&!match&&<button className="text-link" onClick={edit}>Add a local address</button>}
        {match&&<div className="small">PSE services · {serviceOptions[service]}</div>}
        {i===3&&match&&!match.city&&<div className="badge">Unincorporated {match.county} County (no city council)</div>}
        {recipients.map((c,k)=><div className="recipient" key={k}><strong>{c.name}</strong>{c.role&&<div className="small">{c.role}</div>}
          {c.email&&<div className="emails">{c.email.split(',').map(addr=><span key={addr}>{addr.trim()}</span>)}</div>}
          <div className="linkrow">{c.phone&&<a href={'tel:'+c.phone.replace(/-/g,'')}><Phone size={15}/>{c.phone}</a>}<Resource href={c.url}>{c.link||'Contact page'}</Resource>
          {i===4&&<Resource href={urls.customerCare}>Customer Care form</Resource>}
          {i<2&&c.email&&<Resource href={urls.divisions}>UTC directory</Resource>}</div>
          {c.note&&<p className="small">{c.note}</p>}
          {!c.email&&<div className="small"><strong>Contact separately.</strong> Copy the subject and message and use the link above. This office won’t be added to the email.</div>}
          {c.email&&recipients.length>1&&<CopyAction label="Copy email" detail={c.name} value={c.email}/>}</div>)}
        {i===2&&<div className="small hotline">{verified?'Serving officials · '+match?.roster+'. ':'Verify current members before sending. '}<Resource href={districtsURL}>Check your district</Resource></div>}
        {i===3&&match&&match.county==='King'&&!match.council&&<button className="text-link" onClick={edit}>Retry address lookup</button>}
        {emails&&<CopyAction label="Copy Email Addresses" value={emails}/>}
        {i<2&&match&&verified&&<section className="related-officials">
          <h3>Your state legislators</h3>
          <p className="small">District {match.ld} · Separate email</p>
          {match.legislators.map(member=><div key={member.email} className="contact-tile">
            <span className="initials" aria-hidden="true">{member.name.split(' ').slice(0,2).map(t=>t[0]).join('')}</span>
            <div><strong>{member.chamber==='Senator'?'Sen.':'Rep.'} {member.name}</strong><span className="mail-address"><Mail size={14}/>{member.email}</span></div>
            <CopyAction label="Copy email" detail={member.name} value={member.email}/>
          </div>)}
          <button className="text-link" onClick={()=>open(2)}>Review legislators’ email <ArrowRight size={16}/></button>
        </section>}
        </aside><div className="editor-pane"><h3>Message tone</h3><div className="tones">{tones.map((t,k)=><button key={t} aria-pressed={tone[i]===k} aria-haspopup={k===personalTone&&!experience?'dialog':undefined} onClick={()=>updateTone(k)}>{t}</button>)}</div>
        {tone[i]===personalTone&&!experience&&<button className="text-link" aria-haspopup="dialog" onClick={()=>updateTone(personalTone)}><MessageSquareText size={17}/>Add my outage experience</button>}
        <div className="energy-option">
          <label className="check"><input type="checkbox" checked={includeCredits[i]} onChange={e=>{
            const checked=e.currentTarget.checked
            setIncludeCredits(prev=>prev.map((enabled,k)=>k===i?checked:enabled))
          }}/>Include shareholder-funded outage credits</label>
          <label className="check"><input type="checkbox" checked={includeEnergy[i]} aria-describedby="energy-help" onChange={e=>{
            const checked=e.currentTarget.checked
            setIncludeEnergy(prev=>prev.map((enabled,k)=>k===i?checked:enabled))
          }}/>Include clean energy costs and refunds</label>
          <div className="small" id="energy-help">Applies to this draft. Each combination keeps its own edits.</div>
        </div>
        <DraftDisclosure profile={profile} match={match} body={message} subject={subject.full} edited={edits[editingKey]!==undefined||edits[wordingKey]!==undefined} action={i}/>
        <details className="subject">
          <summary><span><span className="subject-title">Choose or edit subject</span><span className="subject-full">{subject.full}</span></span><ChevronDown size={19} className="chev"/></summary>
          <fieldset className="subject-choices">
            <legend>Choose a subject</legend>
            {subject.options.map(option=>{
              const saved=edits[subjectKey+'-'+option]?.replace(/\s+/g,' ').trim()
              const selected=subject.suggestion===option
              return <label className={'subject-option'+(selected?' selected':'')} key={option}>
                <input type="radio" name="subject-choice" checked={selected} value={option}
                  onChange={()=>setEdits({...edits,[subjectKey]:option})}/>
                <span>{saved||option}{saved&&saved!==option&&<span className="edited"> Edited</span>}</span>
              </label>
            })}
          </fieldset>
          {edits[wordingKey]!==undefined&&<label className="wording">Subject wording
            <input type="text" maxLength={120} autoComplete="off" placeholder={subject.suggestion} value={edits[wordingKey]} onChange={e=>setEdits({...edits,[wordingKey]:e.target.value})}/>
            <span className="small">Leave blank to use the suggested wording.</span>
          </label>}
          <div className="between">
            <span className="small">You can copy the subject below.</span>
            {edits[wordingKey]===undefined
              ? <button type="button" className="text-link" onClick={()=>setEdits({...edits,[subjectKey]:subject.suggestion,[wordingKey]:subject.suggestion})}><Pencil size={15}/>Edit subject</button>
              : <button type="button" className="text-link" onClick={()=>resetEdit(wordingKey)}>Reset wording</button>}
          </div>
        </details>
        {tone[i]===personalTone&&edits[editingKey]!==undefined&&experience&&!message.includes(experience)&&
          <p role="status" className="small">We kept your edited message. You can add your outage details by hand or use <strong>Reset body</strong> to replace your edits with a new draft.</p>}
        <label className="message">Email body<textarea rows={10} value={message} onChange={e=>setEdits({...edits,[editingKey]:e.target.value})}/></label>
        {!signed&&<p className="warning" role="alert">Put your full name ({profile.name.trim()}) on its own line in the signature to copy or open this draft.</p>}
        <div className="between">{edits[editingKey]!==undefined&&<button className="text-link" onClick={()=>resetEdit(editingKey)}>Reset body</button>}</div>
        {signed&&<div className="handoff">
          <CopyAction key={subject.full} label="Copy Subject" value={subject.full}/>
          <p className="small">{emails?'If the email app won’t open or cuts off text, paste the copied addresses, subject and full body into a new message.':'Copy the subject and body, then use the recipient links above.'}</p>
          {!!separate.length&&<p className="small"><strong>Contact separately</strong> · {separate.map(c=>c.name).join(', ')}</p>}
        </div>}
        </div>
        <div className="send">
          <div className="send-status small" role="status">
            {mailRequest===editingKey?'Email app requested. Check the draft in your app. ':''}
            {profile.street&&message.includes(profile.street)?'Street address included. ':i<2&&profile.mailing?.trim()&&message.includes(profile.mailing.trim())?'Mailing address included. ':''}
            {i===4?'Check personal details before sharing.':'Your message may become a public record.'} Only you can send.
          </div>
          <label className="check"><input type="checkbox" checked={done.includes(String(i))} onChange={()=>mark(i)}/>Mark as done</label>
          <div className="mail-actions"><CopyAction label="Copy Email Body" value={signed?message:''}/>
            {emails?<a className="primary" aria-disabled={!signed} onClick={()=>{if(signed){setMailRequest(editingKey);setActivity(prev=>({...prev,[activityKey]:'Email app requested · Delivery unknown'}))}}} href={signed?link.href:undefined}><Mail size={20}/>Open in Email App</a>:
              <a className="primary" target="_blank" rel="noreferrer" href={recipients[0]?.url}>Find contact details <ArrowRight size={18}/></a>}
          </div>
          <div className="draft-progress"><span>Action {i+1} of {topics.length} · {Math.round(done.length*100/topics.length)}% marked done</span><progress max={topics.length} value={done.length} aria-label="Checklist progress"/></div>
        </div>
        </>}
      </div>}
    </Sheet>}
    {promptForImpact&&i>=0&&<OutagePrompt initial={outageDetails(profile)} apply={applyImpact} close={()=>setPromptForImpact(false)}/>}
  </div>
}
