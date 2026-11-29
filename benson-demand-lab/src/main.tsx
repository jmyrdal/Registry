import React,{useEffect,useMemo,useState,useRef} from 'react';
import{createRoot}from'react-dom/client';
import{LineChart,Line,BarChart,Bar,XAxis,YAxis,CartesianGrid,Tooltip,ResponsiveContainer,Legend,ReferenceLine}from'recharts';
import{ArrowRight,ArrowUpRight,BarChart3,CalendarDays,Check,ChevronRight,FlaskConical,Info,Leaf,Play,Pause,RotateCcw,SlidersHorizontal,Utensils,X}from'lucide-react';
import{STATIONS,DISHES,DAYS,initialState,forecast,completeService,simulate,plans,ingredients,restoreState,weeklySummary,evaluatePlan}from'./engine';
import'./style.css';
import'./admin.css';
import'./wizard.css';
import'./wizard-compact.css';
import'./planning-heading.css';
import {ForecastVisuals} from './ForecastVisuals';
import {ResultsWorkspace} from './ResultsWorkspace';
import {AdminPage} from './AdminPage';
const KEY='benson-demand-lab-v1';const num=(n:number)=>Math.round(n).toLocaleString();const dish=(id:string|null)=>DISHES.find(d=>d.id===id);
function App(){
const navigationTarget=useRef<string|null>(null);
const [selectedStation,setSelectedStation]=useState(0);
const replayDecision=useRef<{index:number;quantities:number[]}|null>(null);
const[state,setState]=useState(()=>{try{return restoreState(localStorage.getItem(KEY)||'')}catch{return initialState()}});
const[storageError,setStorageError]=useState(false),[tab,setTab]=useState('Admin'),[planningStep,setPlanningStep]=useState(0),[selected,setSelected]=useState(0),[sandbox,setSandbox]=useState(false),[menu,setMenu]=useState<(string|null)[]>(DAYS[0].menu),[traffic,setTraffic]=useState(DAYS[0].traffic),[policy,setPolicy]=useState(''),[approved,setApproved]=useState<number[]|null>(null),[overrides,setOverrides]=useState<number[]|null>(null),[playing,setPlaying]=useState(false),[modal,setModal]=useState<'sources'|'reset'|null>(null),[guide,setGuide]=useState(false);
const record=state.records.find(r=>r.dayIndex===selected),day=DAYS[selected],model=record?.modelBefore||state.model,current=state.records.length;
const wizardSteps=[['Choose the menu','Set the lunch, traffic and open stations.'],['Review the forecast','Understand expected demand before deciding quantities.'],['Choose preparation','Compare tradeoffs and approve one plan.'],['Reveal and learn','Complete the service, then review the result.']] as const;
useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(state));setStorageError(false)}catch{setStorageError(true)}},[state]);
useEffect(()=>{setMenu(record?.forecast.menu||day.menu);setTraffic(record?.forecast.traffic??day.traffic);setSandbox(false);setApproved(null);setOverrides(null);setPolicy('')},[selected,record?.dayIndex]);
useEffect(()=>{if(!playing)return;const t=setInterval(()=>setState(s=>{if(s.records.length>=25){setPlaying(false);return s}setSelected(s.records.length);const pending=replayDecision.current;return completeService(s,pending?.index===s.records.length?{preparation:pending.quantities}:undefined)}),2200);return()=>clearInterval(t)},[playing]);
useEffect(()=>{if(!modal)return;const previous=document.activeElement as HTMLElement;const handler=(e:KeyboardEvent)=>{if(e.key==='Escape'){setModal(null);return}if(e.key!=='Tab')return;const items=Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"] button,[role="dialog"] a[href]'));const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}};document.addEventListener('keydown',handler);return()=>{document.removeEventListener('keydown',handler);previous?.focus()}},[modal]);
const f=useMemo(()=>record&&!sandbox?record.forecast:forecast(menu,traffic,model,selected),[record,sandbox,menu,traffic,model,selected]);
const simulation=useMemo(()=>simulate(f,model,selected),[f,model,selected]),options=useMemo(()=>plans(f,simulation),[f,simulation]),plan=options.find(p=>p.id===policy)||options[1]||options[0];
const quantities=record&&!sandbox?record.preparation:overrides||plan.quantities,recipe=ingredients(f.menu,quantities),predictedIngredients=ingredients(f.menu,f.portions),original=record?.forecast||forecast(day.menu,day.traffic,model,selected),beforeIngredients=ingredients(original.menu,original.portions),stats=weeklySummary(state.records),metrics=evaluatePlan(quantities,simulation);
const learningData=STATIONS.map((s,i)=>({name:s.name,Forecast:record?.forecast.portions[i]||0,Observed:record?.observed[i]||0}));
const originalSimulation=useMemo(()=>simulate(original,model,selected),[original,model,selected]);
const originalPlan=plans(original,originalSimulation).find(p=>p.id===plan.id)||plans(original,originalSimulation)[1];
const stationData=STATIONS.map((s,i)=>({name:s.name,Forecast:f.portions[i],Observed:record?.observed[i]||0,Before:original.portions[i],After:f.portions[i]}));
useEffect(()=>{replayDecision.current=!sandbox&&selected===current?{index:current,quantities:approved||quantities}:null},[approved,quantities,sandbox,selected,current]);
const mutate=(fn:()=>void)=>{setSandbox(true);setApproved(null);setOverrides(null);fn()},go=(i:number)=>{setPlaying(false);setSelected(i)};
const scrollTo=(id:string)=>{document.getElementById(id)?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})};
useEffect(()=>{const target=navigationTarget.current;navigationTarget.current=null;if(target)scrollTo(target);else window.scrollTo({top:0,behavior:'instant'})},[tab]);
const next=()=>{if(current>=25)return;setSelected(current);setSandbox(false);setPlaying(false);setState(s=>{const p=replayDecision.current;return completeService(s,p?.index===s.records.length?{preparation:p.quantities}:undefined)});setTab('Demand & accuracy')};
const runWeek=()=>{setPlaying(false);setState(s=>{let r=s;const end=Math.min(25,(Math.floor(s.records.length/5)+1)*5);while(r.records.length<end){const p=replayDecision.current;r=completeService(r,p?.index===r.records.length?{preparation:p.quantities}:undefined)}setSelected(end-1);return r})};
const execute=()=>{if(selected!==current||sandbox||current>=25)return;setState(s=>completeService(s,{menu:f.menu,traffic:f.traffic,preparation:approved||quantities}));setPlaying(false);setTab('Demand & accuracy')};
const bars=(comparison=false)=>
<div className="chart small-chart" role="img" aria-label={comparison?"Original versus what-if station demand, in portions":"Original pre-service forecast versus observed station demand, in portions"}>
<ResponsiveContainer width="100%" height="100%">
<BarChart layout="vertical" margin={{left:0,right:15,bottom:5,top:5}} data={comparison?stationData:learningData}>
<CartesianGrid strokeDasharray="3 3" vertical={false}/>
<XAxis type="number"/>
<YAxis type="category" dataKey="name" tick={{fontSize:10}} width={112}/>
<Tooltip formatter={(v:any)=>[num(v)+' portions']}/>
<Legend/>
<Bar isAnimationActive={false} dataKey={comparison?'Before':'Forecast'} fill={comparison?'#b6aaa0':'#8c2332'} radius={[4,4,0,0]}/>
<Bar isAnimationActive={false} dataKey={comparison?'After':'Observed'} fill={comparison?'#8c2332':'#52756a'} radius={[4,4,0,0]}/>
</BarChart>
</ResponsiveContainer>
</div>;
return <div className="app-shell">
<aside className="sidebar">
<a className="brand" href="#" aria-label="Demand Lab" onClick={e=>{e.preventDefault();setTab('Admin')}}>
<span className="brand-mark">
<img src="./benson-mark.svg" alt="" width="52" height="52"/>
</span>
<span className="brand-wordmark">Demand Lab</span>
</a>
<div className="workspace-label">STAFF WORKSPACE</div>
<nav>{[['Daily planning',CalendarDays],['Demand & accuracy',BarChart3],['Ingredients & records',Utensils],['Admin',FlaskConical]].map(([label,Icon]:any)=>
<button key={label} aria-current={tab===label?'page':undefined} className={tab===label?'nav-item active':'nav-item'} onClick={()=>{setPlaying(false);if(label==='Daily planning')setPlanningStep(0);setTab(label)}}>
<Icon size={19}/>{label}<ChevronRight size={15}/>
</button>)}</nav>
<div className="sidebar-note">
<FlaskConical size={22}/>
<strong>Decision support, clearly labeled.</strong>
<p>Plan fictional lunches, inspect forecast evidence and test assumptions locally.</p>
<button onClick={()=>setGuide(!guide)}>Open guided walkthrough <ArrowRight size={14}/>
</button>
</div>
<div className="sidebar-bottom">
<span className="status-dot"/> Browser-local workspace<button onClick={()=>setModal('sources')}>
<Info size={16}/> Sources & assumptions</button>
<p>SCU · ECON 101 / MGMT 173</p>
</div>
</aside>
<div className="main-shell">
<header className="topbar">
<span>BENSON DINING <span className="slash">/</span> LUNCH OPERATIONS</span>
<button className="demo-badge" onClick={()=>setModal('sources')}>
<span/> Synthetic demonstration <Info size={13}/>
</button>
</header>
<main>
<div className={tab==='Daily planning'?'page-heading planning-heading':'page-heading'}>
<div>
<div className="eyebrow">PLAN WITH CONTEXT. PREPARE WITH CONFIDENCE.</div>
<h1>{tab==='Admin'?'Operations lab: act, evaluate and verify.':tab==='Daily planning'?wizardSteps[planningStep][0]+'.':tab==='Demand & accuracy'?'Demand & accuracy: predictions versus simulated results.':'Ingredients & records: quantities, recipes and past lunches.'}</h1>
<p>{tab==='Admin'?'Use a task launcher for daily work, then inspect the forecast and usability evidence behind the prototype.':tab==='Daily planning'?wizardSteps[planningStep][1]:tab==='Demand & accuracy'?'See what was predicted before lunch, what demand the simulation generated, and how far apart they were. Then compare errors across completed lunches.':'Translate forecast and planned portions into ingredient weights, inspect recipe assumptions, and review saved results for completed lunches.'}</p>
</div>
<button className="text-button" onClick={()=>setModal('reset')}>
<RotateCcw size={15}/> Reset demo</button>
</div>{storageError&&<div role="alert" className="notice">Local progress storage is unavailable. Progress works for this session but will not survive a reload.</div>}{guide&&<div className="guide">
<div>
<strong>Your seven-step walkthrough</strong>
<p>1 Open Daily planning → 2 Swap Fire Grill’s dish → 3 Inspect redistributed demand and ingredients → 4 Compare plans → 5 Return to original and complete service → 6 Read the update → 7 Replay five weeks and compare errors.</p>
</div>
<button aria-label="Close guided demo" onClick={()=>setGuide(false)}>
<X size={18}/>
</button>
</div>}
{tab!=='Admin'&&tab!=='Daily planning'&&<>
<section className="replay-bar">
<div className="week-select">
<label htmlFor="week">SELECT LUNCH TO INSPECT</label>
<div>
<select id="week" value={Math.floor(selected/5)} onChange={e=>go(Number(e.target.value)*5)}>{[0,1,2,3,4].map(w=>
<option key={w} value={w}>Week {w+1}</option>)}</select>
<div className="day-tabs">{['M','T','W','T','F'].map((d,i)=>{const idx=Math.floor(selected/5)*5+i;return <button title={DAYS[idx].label} aria-label={DAYS[idx].label} aria-pressed={selected===idx} className={selected===idx?'selected':''} key={i} onClick={()=>go(idx)}>{d}{idx<current&&<span className="day-done"/>}</button>})}</div>
</div>
</div>
<div className="replay-progress">
<span>
<strong>{current}</strong> / 25 lunches completed and used for learning</span>
<div className="track">
<span style={{width:`${current*4}%`}}/>
</div>
<small title="Automatic replay honors the selected next-service plan, then uses forecast portions as preparation for subsequent services.">{current===25?'Five-week replay complete':`Next: ${DAYS[current].label}`}</small>
</div>
<button className="button secondary" disabled={current===25&&!playing} onClick={()=>setPlaying(!playing)}>{playing?<Pause size={16}/>:<Play size={16}/>} {playing?'Pause demo':'Play five weeks'}</button>
<button className="text-button week-run" disabled={current===25||playing} onClick={runWeek}>Run remaining week <ArrowRight size={14}/>
</button>
</section>
<p className="replay-rule">Replay saves each forecast, reveals simulated demand, then learns for the next lunch. “Play five weeks” advances automatically; “Run remaining week” finishes the current replay week immediately. Your selected next-lunch plan is used first, then forecast portions for later lunches. Menu edits remain separate what-if previews.</p>
<div className="context-line">
<span>
<span className="status-dot"/>{day.label} · Fictional lunch service</span>
<span>{sandbox&&tab!=='Demand & accuracy'?'WHAT-IF · Isolated edits':record?`FROZEN RECORD · Model after ${record.modelBefore.services} services`:`LIVE PLAN · Model after ${state.model.services} services`}</span>
</div>
</>}
{tab==='Admin'&&<AdminPage completed={current} onStartPlanning={()=>{setPlanningStep(0);setTab('Daily planning')}} onReviewAccuracy={()=>{setSelected(Math.max(0,current-1));setTab('Demand & accuracy')}} onOpenSources={()=>setModal('sources')}/>}
{tab==='Daily planning'&&<>
<section className="wizard-progress" aria-label={'Planning step '+(planningStep+1)+' of 4'}>
<div className="wizard-progress-copy">
<span>STEP {planningStep+1} OF 4</span>
<strong>{wizardSteps[planningStep][0]}</strong>
<p>{wizardSteps[planningStep][1]}</p>
</div>
<div className="wizard-dots" aria-hidden="true">{wizardSteps.map((_,index)=><i className={index<=planningStep?'complete':''} key={index}/>)}</div>
</section>
{planningStep===0&&<section className="wizard-lunch-card">
<div><span>Lunch being planned</span><strong>{day.label}</strong></div>
<label>Week<select value={Math.floor(selected/5)} onChange={e=>go(Number(e.target.value)*5)}>{[0,1,2,3,4].map(w=><option key={w} value={w}>Week {w+1}</option>)}</select></label>
<div className="wizard-day-tabs">{['M','T','W','T','F'].map((d,i)=>{const idx=Math.floor(selected/5)*5+i;return <button aria-label={DAYS[idx].label} aria-pressed={selected===idx} key={i} onClick={()=>go(idx)}>{d}</button>})}</div>
<label>Expected diners<input className="wizard-traffic-input" aria-label="Expected lunch traffic" type="number" min="0" max="3000" value={traffic} onChange={e=>mutate(()=>setTraffic(Math.max(0,Math.min(3000,Number(e.target.value)||0))))}/></label>
</section>}
{planningStep===1&&<div id="forecast-workspace">{sandbox&&<div className="whatif-banner">
<div>
<strong>You’re exploring a what-if.</strong>
<span>Your saved services are unchanged. Return to continue the original replay.</span>
</div>
<button className="button secondary" onClick={()=>{setSandbox(false);setMenu(record?.forecast.menu||day.menu);setTraffic(record?.forecast.traffic??day.traffic);setOverrides(null);setApproved(null)}}>
<RotateCcw size={14}/> Return to original</button>
</div>}<ForecastVisuals station={selectedStation} onStationChange={setSelectedStation} forecast={f} model={model} dayIndex={selected} quantities={quantities} options={options} onMenu={()=>setPlanningStep(0)} onPlan={()=>setPlanningStep(2)} onResults={()=>setTab('Demand & accuracy')} completed={!!record} sandbox={sandbox}/>
</div>}
{planningStep===0&&<section id="menu-workspace" className="summary-grid wizard-menu-summary">
<div className="metric-card traffic-card">
<div className="metric-label">Expected lunch traffic <span>INPUT</span>
</div>
<label>
<input aria-label="Expected lunch traffic" type="number" min="0" max="3000" value={traffic} onChange={e=>mutate(()=>setTraffic(Math.max(0,Math.min(3000,Number(e.target.value)||0))))}/>
<span>diners</span>
</label>
<small>Input: expected diners across all stations; each chooses one main dish.</small>
</div>
<div className="metric-card">
<div className="metric-label">Planned preparation · all stations <Utensils size={16}/>
</div>
<div className="metric-value">{num(quantities.reduce((a,b)=>a+b,0))}<span> portions</span>
</div>
<small>{record&&!sandbox?'Stored staff decision':approved?'Staff-approved quantities':'Review the suggested plan below'}</small>
</div>
<div className="metric-card">
<div className="metric-label">Expected unserved surplus <Leaf size={16}/>
</div>
<div className="metric-value">{num(metrics.surplus)}<span> portions</span>
</div>
<small>Average portions left unserved across 800 scenarios; not measured waste.</small>
</div>
</section>}
{(planningStep===0||planningStep===2)&&<div className={'two-columns wizard-step-'+planningStep}>
<section id="menu-details" className="panel menu-panel">
<div className="panel-heading">
<div>
<div className="eyebrow">01 / MENU & DEMAND</div>
<h2>Menu choices and predicted demand by station.</h2>
</div>
<span className="pill">{num(f.portions.reduce((a,b)=>a+b,0))} selections</span>
</div>
<p className="section-intro">Confirm which stations are open and choose one main dish for each. Demand and uncertainty appear on the next screen.</p>
<div className="station-list">{STATIONS.map((s,i)=>
<article className={!f.menu[i]?'station-row closed':'station-row'} key={s.id}>
<div className="station-title">
<span className="station-icon" style={{background:s.color+'18',color:s.color}}>0{i+1}</span>
<div>
<h3>{s.name}</h3>
<span>{dish(f.menu[i])?.provenance.startsWith('SCU')?'SCU menu example':f.menu[i]?'Fictional dish':'Station unavailable'}</span>
</div>
<label className="toggle">
<input aria-label={`${s.name} open`} type="checkbox" checked={!!f.menu[i]} onChange={e=>mutate(()=>setMenu(m=>m.map((v,j)=>j===i?e.target.checked?day.menu[i]:null:v)))}/>
<span/>
</label>
</div>
<div className="dish-control">
<select aria-label={`${s.name} dish`} value={f.menu[i]||''} disabled={!f.menu[i]} onChange={e=>mutate(()=>setMenu(m=>m.map((v,j)=>j===i?e.target.value:v)))}>
<option value="">Station closed</option>{DISHES.filter(d=>d.stationId===s.id).map(d=>
<option value={d.id} key={d.id}>{d.name}</option>)}</select>
<div className="portions">
<strong>{num(f.portions[i])}</strong>
<span>portions</span>
</div>
</div>
<div className="share-row">
<div className="share-track">
<span style={{width:`${f.shares[i]*100}%`,background:s.color}}/>
</div>
<span>{(f.shares[i]*100).toFixed(1)}% share</span>
<small>{simulation.ranges[i].map(num).join('–')} <span>80% range</span>
</small>
</div>{sandbox&&<div className="delta">Share: {(original.shares[i]*100).toFixed(1)}% → {(f.shares[i]*100).toFixed(1)}% · {f.portions[i]-original.portions[i]>=0?'+':''}{num(f.portions[i]-original.portions[i])} portions vs original menu</div>}</article>)}</div>{f.menu.every(x=>!x)&&<p role="status" className="notice">All stations closed. Zero portions allocated; {traffic} expected diners are outside this modeled service.</p>}<div className="menu-footnote">
<Info size={15}/> Ranges from 800 seeded traffic-and-choice simulations.</div>
<button className="button secondary full back-to-forecast" onClick={()=>setPlanningStep(1)}>Continue to forecast <ArrowRight size={15}/>
</button>
</section>
<div className="right-stack">
<section id="preparation-workspace" className="panel decision-panel">
<div className="panel-heading">
<div>
<div className="eyebrow">02 / PREPARATION DECISION</div>
<h2>Preparation plans: compare surplus and shortage.</h2>
</div>
<SlidersHorizontal size={20}/>
</div>
<p className="section-intro">Choose how many portions to prepare. Surplus means prepared portions left unserved; unmet demand means requests beyond available portions. The shortage percentage is how often at least one station runs short across 800 scenarios.</p>
<div className="policy-options">{record&&!sandbox?<div className="stored-plan">
<Check size={18}/>
<strong>Stored staff plan</strong>
<p>{record.preparation.map((q,i)=>`${STATIONS[i].name}: ${q} portions`).join(" · ")}</p>
<small>Exact quantities recorded before service. Policy selection is not retained.</small>
</div>:options.map(p=>
<button disabled={!!record&&!sandbox} onClick={()=>{setPolicy(p.id);setOverrides(null);setApproved(null)}} aria-pressed={plan.id===p.id} className={plan.id===p.id?'policy selected':'policy'} key={p.id}>
<span className="radio"/>
<span>
<strong>{p.name}</strong>
<small>{p.id==='static'?'Split expected diners equally across open stations, regardless of which dishes are popular.':p.id==='buffer'?'Prepare enough at each station to cover demand in about 80% of scenarios. Extra portions improve availability but may leave more unserved.':'Start with 75% of predicted portions, then replenish up to the full prediction. Assumes refills are feasible during lunch.'}</small>
<small className="policy-risk">Surplus {num(p.surplus)} portions · Unmet {num(p.unmet)} portions · {(p.shortageProbability*100).toFixed(0)}% chance of a station shortage</small>
</span>
<span className="policy-number">{num(p.quantities.reduce((a,b)=>a+b,0))}<small>portions</small>
</span>
</button>)}</div>
<div className="tradeoffs">
<div>
<span>Expected surplus</span>
<strong>{num(metrics.surplus)} <small>portions</small>
</strong>
</div>
<div>
<span>Expected unmet demand</span>
<strong>{num(metrics.unmet)} <small>portions</small>
</strong>
</div>
<div>
<span>Chance any station runs short</span>
<strong>{(metrics.shortageProbability*100).toFixed(0)}<small>% of samples</small>
</strong>
</div>
</div>
<details className="overrides">
<summary>Adjust quantities by station</summary>{STATIONS.map((s,i)=>
<label key={s.id}>{s.name}<input type="number" min="0" max="5000" aria-label={`${s.name} preparation`} disabled={!f.menu[i]||!!record&&!sandbox} value={quantities[i]} onChange={e=>{setOverrides(quantities.map((v,j)=>j===i?Math.max(0,Math.min(5000,Number(e.target.value)||0)):v));setApproved(null)}}/>
</label>)}</details>
<button className="button primary full" disabled={!!record&&!sandbox} onClick={()=>{setApproved([...quantities]);setPlanningStep(3)}}>
<Check size={17}/>{record&&!sandbox?'Stored staff plan':approved?'Plan approved':'Approve and continue'}</button>
<small className="decision-note">Approval confirms quantities for this demo; it does not place an order. Preparation changes availability, not how many diners want each dish.</small>
</section>
<section className="insight-card">
<div className="eyebrow">WHY THE WHOLE MENU MATTERS</div>
<h3>Why changing one dish affects other stations.</h3>
<p>A burger competes with the bowl, salad and tofu on offer. Changing one option changes every choice share.</p>
<button onClick={()=>mutate(()=>setMenu(m=>m.map((v,i)=>i===0?DISHES.filter(d=>d.stationId===STATIONS[0].id).find(d=>d.id!==v)?.id||v:v)))}>Try a competing dish <ArrowUpRight size={16}/>
</button>
</section>
</div>
</div>}
{planningStep===1&&sandbox&&<section className="panel sandbox-panel">
<div className="panel-heading">
<div>
<div className="eyebrow">ISOLATED WHAT-IF</div>
<h2>What-if comparison: original menu versus edited menu.</h2>
</div>
<button className="button secondary" onClick={()=>{setSandbox(false);setMenu(record?.forecast.menu||day.menu);setTraffic(record?.forecast.traffic??day.traffic);setOverrides(null);setApproved(null)}}>
<RotateCcw size={15}/> Return to original</button>
</div>
<p>Compare predicted portions in the bars and forecast ingredient weights in the table. Before = original menu; After = edited menu. Using the {record?'original pre-service':'current learned'} model. These edits never train the model or modify frozen records.</p>
<div className="sandbox-risks">
<strong>Plan comparison · {overrides?'staff overrides vs original '+originalPlan.name:plan.name+' on each menu'}</strong>
<span>Expected surplus: {num(originalPlan.surplus)} → {num(metrics.surplus)} portions</span>
<span>Expected unmet demand: {num(originalPlan.unmet)} → {num(metrics.unmet)} portions</span>
<span>Any station short: {(originalPlan.shortageProbability*100).toFixed(0)}% → {(metrics.shortageProbability*100).toFixed(0)}%</span>
</div>{bars(true)}<table>
<thead>
<tr>
<th>Ingredient</th>
<th>Original forecast</th>
<th>What-if forecast</th>
<th>Change</th>
</tr>
</thead>
<tbody>{Array.from(new Set([...predictedIngredients,...beforeIngredients].map(r=>r.ingredient))).map(name=>{let before=beforeIngredients.find(r=>r.ingredient===name)?.kilograms||0,after=predictedIngredients.find(r=>r.ingredient===name)?.kilograms||0;return <tr key={name}>
<td>{name}</td>
<td>{before.toFixed(2)} kg</td>
<td>{after.toFixed(2)} kg</td>
<td>{(after-before).toFixed(2)} kg</td>
</tr>})}</tbody>
</table>
</section>}
{planningStep===3&&<section id="service-workspace" className="service-action">
<div>
<div className="eyebrow">{record?'STEP 4 · SERVICE COMPLETED':selected===current?'STEP 4 · REVEAL THE SERVICE & LEARN':'REPLAY IN ORDER'}</div>
<h3>{record?'The original forecast stays frozen.':selected===current?'Complete this lunch: reveal demand and update the model.':'Future outcomes are still hidden.'}</h3>
<p>{record?`Average forecast error: ${record.mae.toFixed(1)} portions per station at the end of this lunch. The model used the difference between predicted and simulated station choices to adjust future forecasts. This saved prediction stays unchanged.`:sandbox?'Return to the original replay plan to complete service.':selected===current?'Save the pre-lunch prediction and preparation plan, generate this lunch’s simulated demand, then use the difference to adjust future forecasts. The original prediction stays unchanged for a fair comparison.':`Complete earlier services first. Next: ${DAYS[Math.min(current,24)].label}.`}</p>
</div>{record?<button className="button primary" onClick={()=>setTab('Demand & accuracy')}>Compare forecast & observed <ArrowRight size={16}/>
</button>:selected===current?<button className="button primary" disabled={sandbox||playing} onClick={execute}>Complete service & update model <ArrowRight size={16}/>
</button>:<button className="button secondary" disabled={current>=25} onClick={()=>go(Math.min(current,24))}>Go to next service <ArrowRight size={16}/>
</button>}</section>}
{planningStep>0&&<nav className="wizard-actions" aria-label="Planning step navigation">
{planningStep>0&&<button className="button secondary" onClick={()=>setPlanningStep(step=>Math.max(0,step-1))}>Back</button>}
{planningStep<2&&<button className="button primary" onClick={()=>setPlanningStep(step=>step+1)}>{planningStep===0?'Review forecast':'Choose preparation'} <ArrowRight size={16}/></button>}
{planningStep===2&&record&&<button className="button primary" onClick={()=>setPlanningStep(3)}>Review completed service <ArrowRight size={16}/></button>}
{planningStep===2&&!approved&&!record&&<span>Approve a preparation plan to continue.</span>}
</nav>}
</>}
{tab==='Demand & accuracy'&&<ResultsWorkspace station={selectedStation} onStationChange={setSelectedStation} dayIndex={selected} records={state.records} record={record} plannedForecast={record?.forecast||forecast(day.menu,day.traffic,model,selected)} model={model} onReveal={next} onGoNext={()=>go(Math.min(current,24))} onPlan={()=>{setPlanningStep(0);setTab('Daily planning')}} sandbox={sandbox}/>}
{tab==='Ingredients & records'&&<>
<section className="panel">
<div className="panel-heading">
<div>
<div className="eyebrow">AGGREGATED PREPARATION</div>
<h2>Ingredient weights: forecast needs versus preparation plan.</h2>
</div>
<span className="pill">{sandbox?'What-if plan':record?'Stored plan':'Selected plan'}</span>
</div>
<p className="section-intro">Each row combines the same ingredient across stations. Forecast needs use predicted portions; preparation weights use your selected plan. Difference = preparation minus forecast needs, not leftover food. Portions × recipe grams per portion ÷ 1,000 = kilograms.</p>
<table>
<thead>
<tr>
<th>Ingredient</th>
<th>For forecast portions</th>
<th>For planned portions</th>
<th>Plan minus forecast</th>
</tr>
</thead>
<tbody>{Array.from(new Set([...predictedIngredients,...recipe].map(r=>r.ingredient))).map(name=>{const f=predictedIngredients.find(r=>r.ingredient===name)?.kilograms||0,p=recipe.find(r=>r.ingredient===name)?.kilograms||0;return <tr key={name}>
<td>{name}</td>
<td>{f.toFixed(2)} kg</td>
<td>{p.toFixed(2)} kg</td>
<td>{(p-f).toFixed(2)} kg</td>
</tr>})}</tbody>
</table>
</section>
<section className="panel">
<div className="panel-heading">
<div>
<div className="eyebrow">RECIPE ASSUMPTIONS</div>
<h2>Recipe assumptions: ingredient grams per portion.</h2>
</div>
<span className="pill">Synthetic weights · 100% usable yield</span>
</div>
<p className="section-intro">Expand a dish to see the assumed weight of each ingredient in one portion. These sample recipes drive the ingredient calculations; they are not official Benson recipes.</p>{f.menu.map((id,i)=>{const d=dish(id);return d&&<details className="recipe-detail" key={i}>
<summary>
<strong>{STATIONS[i].name}</strong> · {d.name}<ChevronRight size={16}/>
</summary>
<p>{d.fullName}</p>
<p className="fineprint">{d.provenance.startsWith('SCU')?'Name sourced from the public SCU menu.':'Fictional demonstration dish.'} Sample recipe only; not nutrition or allergen guidance.</p>
<table>
<thead>
<tr>
<th>Ingredient</th>
<th>Grams / serving</th>
</tr>
</thead>
<tbody>{d.recipe.map(r=>
<tr key={r.ingredient}>
<td>{r.ingredient}</td>
<td>{r.grams} g</td>
</tr>)}</tbody>
</table>
</details>})}</section>
<section className="panel">
<div className="panel-heading">
<div>
<div className="eyebrow">FROZEN SERVICE LEDGER</div>
<h2>Completed lunch records: forecasts, errors and outcomes.</h2>
</div>
</div>
<p className="section-intro">One row per completed lunch. Compare predicted and simulated diner totals, average forecast error per station, and portions left over or requested beyond preparation. “Inspect” opens that day’s saved plan.</p>{!current?<div className="empty-state compact">
<p>Complete a service to store its forecast, model snapshot, staff plan and synthetic outcome.</p>
</div>:<div className="table-scroll">
<table>
<thead>
<tr>
<th>Service</th>
<th>Predicted / observed diners</th>
<th>Average error / station</th>
<th>Unserved surplus</th>
<th>Unmet demand</th>
<th/>
</tr>
</thead>
<tbody>{state.records.map(r=>
<tr key={r.dayIndex}>
<td>{DAYS[r.dayIndex].label}</td>
<td>{r.forecast.traffic} / {r.actualTraffic}</td>
<td>{r.mae.toFixed(1)} portions</td>
<td>{num(r.surplus)} portions</td>
<td>{num(r.unmet)} portions</td>
<td>
<button className="text-button" onClick={()=>{go(r.dayIndex);setTab('Daily planning')}}>Inspect <ArrowUpRight size={14}/>
</button>
</td>
</tr>)}</tbody>
</table>
</div>}<p className="fineprint">Unmet demand = demand above prepared capacity. Forecast evaluation uses uncapped true demand. Surplus is not a disposal measurement.</p>
</section>
</>}
<footer>
<span>Demand Lab <span> / </span> Built for thoughtful preparation.</span>
<button onClick={()=>setModal('sources')}>Sample data. Transparent assumptions. <ArrowUpRight size={13}/>
</button>
</footer>
</main>
</div>
{modal&&<div className="modal-backdrop" onClick={()=>setModal(null)}>
<section role="dialog" aria-modal="true" aria-labelledby="modal-title" className="modal" onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==='Escape')setModal(null)}}>
<button autoFocus className="modal-close" aria-label="Close dialog" onClick={()=>setModal(null)}>
<X/>
</button>{modal==='reset'?<>
<div className="eyebrow">START FRESH</div>
<h2 id="modal-title">Reset all 25 services?</h2>
<p>This clears local replay history, learned estimates and staff decisions in this local app.</p>
<div className="modal-actions">
<button className="button secondary" onClick={()=>setModal(null)}>Keep my progress</button>
<button className="button primary" onClick={()=>{setPlaying(false);setState(initialState());setSelected(0);setSelectedStation(0);setMenu(DAYS[0].menu);setTraffic(DAYS[0].traffic);setApproved(null);setOverrides(null);setSandbox(false);setModal(null)}}>Reset demo</button>
</div>
</>:<>
<div className="eyebrow">SOURCE & MODEL NOTES</div>
<h2 id="modal-title">Sources, simulated data and model assumptions.</h2>
<p>SCU station and example dish names checked on <strong>November 10, 2026</strong> at <a href="https://scudining.cafebonappetit.com/" target="_blank" rel="noreferrer">SCU Bon Appétit</a>. Fictional additions are labeled. Some dishes appeared in other meal periods; all five-week lunch menus are invented.</p>
<h3>What is synthetic?</h3>
<p>All traffic, dish appeal, recipe weights, 100% usable yields, preparation quantities, observed demand and outcomes. No official recipes, student records, nutrition or allergen claims.</p>
<h3>How the model works</h3>
<p>Relative dish scores become shares across open stations, with learned weekday preference adjustments. One primary dish per simulated diner is a simplification, not a claim about real station visits. After service, residuals adjust dish appeal. Historical predictions stay unchanged.</p>
<h3>Uncertainty & staff decisions</h3>
<p>800 seeded samples vary traffic and choice shares, preserving each sample’s total. Ranges are marginal 10th–90th percentiles and need not sum to traffic. Policies and overrides change preparation only. Expected surplus and unmet demand are sample averages; shortage probability means at least one station’s demand exceeds capacity. Smaller batches assume replenishment within service; the final capacity is shown.</p>
<p>MAE is the mean absolute station-portion error across four stations, averaged across revealed services. The static baseline never learns. All-closed stations allocate zero portions. Synthetic improvement is not evidence of real-world forecasting performance.</p>
<button className="button primary" onClick={()=>setModal(null)}>Return to workspace <ArrowRight size={16}/>
</button>
</>}</section>
</div>}
</div>}
createRoot(document.getElementById('root')!).render(<App/>);
