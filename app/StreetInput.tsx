import {useEffect,useRef,useState} from 'react'
import type {Profile} from '../lib/messages'
import {suggestStreet} from '../lib/client-lookup'
type Address=Pick<Profile,'street'|'city'|'zip'>

export default function StreetInput({p,change,enabled}:{p:Profile,change:(value:Profile)=>void,enabled:boolean}){
  const [search,setSearch]=useState(false)
  const [items,setItems]=useState<Address[]>([])
  const [active,setActive]=useState(-1)
  const [note,setNote]=useState('')
  const picked=useRef<Address|null>(p.street&&p.city&&p.zip?{street:p.street,city:p.city,zip:p.zip}:null)
  const list=useRef<HTMLUListElement>(null)
  const street=enabled&&search?suggestStreet(p.street):''
  function dismiss(){
    setSearch(false)
    setItems([])
    setActive(-1)
    setNote('')
  }
  function choose(item:Address){
    picked.current=item
    change({...p,...item})
    dismiss()
  }
  useEffect(()=>{
    if(!street)return
    const ctrl=new AbortController()
    const timer=setTimeout(async()=>{
      setNote('Finding addresses…')
      try{
        const response=await fetch('/api/suggest',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({street}),signal:ctrl.signal})
        if(!response.ok)throw Error()
        const {suggestions}=await response.json() as {suggestions:Address[]}
        if(ctrl.signal.aborted)return
        setItems(suggestions)
        setNote(suggestions.length?'':'No match yet. Keep typing or fill in the city and ZIP.')
      }catch{
        if(!ctrl.signal.aborted)setNote('Suggestions unavailable. Enter the city and ZIP.')
      }
    },420)
    return ()=>{clearTimeout(timer);ctrl.abort()}
  },[street])
  useEffect(()=>{if(active>=0)list.current?.children[active]?.scrollIntoView({block:'nearest'})},[active])
  const open=Boolean(street&&items.length)
  return <div className="street-field">
    <label htmlFor="street">Street address</label>
    <input id="street" role="combobox" aria-autocomplete="list" aria-expanded={open}
      aria-controls="street-options" aria-activedescendant={open&&active>=0?'street-option-'+active:undefined}
      autoComplete={enabled?'off':'address-line1'} maxLength={125} value={p.street} required pattern=".*\S.*"
      placeholder="123 Main St" onBlur={dismiss}
      onFocus={()=>{if(!p.city&&!p.zip)setSearch(true)}}
      onChange={e=>{
        const value=e.target.value
        const last=picked.current
        const changed=last&&suggestStreet(value)!==suggestStreet(last.street)
        const clear=changed&&last.city===p.city&&last.zip===p.zip
        if(changed)picked.current=null
        change({...p,street:value,...(clear?{city:'',zip:''}:{})})
        setSearch(true)
        setActive(-1)
        if(suggestStreet(value)!==street){setItems([]);setNote('')}
      }}
      onKeyDown={event=>{
        if(event.key==='Escape'){event.preventDefault();dismiss();return}
        if(!open)return
        if(event.key==='ArrowDown'||event.key==='ArrowUp'){
          event.preventDefault()
          setActive(n=>event.key==='ArrowDown'?(n+1)%items.length:n<=0?items.length-1:n-1)
        }
        if(event.key==='Enter'&&active>=0){event.preventDefault();choose(items[active])}
      }}/>
    <ul ref={list} id="street-options" className="street-options" role="listbox" aria-label="Washington addresses" hidden={!open}>
      {items.map((item,i)=><li key={item.street+item.city+item.zip} role="option" id={'street-option-'+i} aria-selected={active===i}
        onMouseDown={e=>e.preventDefault()} onClick={()=>choose(item)}>
        <strong>{item.street}</strong><span>{item.city}, WA {item.zip}</span>
      </li>)}
    </ul>
    <div role="status" className={open?'sr-only':'small street-note'}>{open?items.length+' matches. Use arrow keys and Enter to select.':street&&note}</div>
  </div>
}
