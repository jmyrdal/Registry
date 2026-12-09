import React, {useMemo, useState} from 'react';
import {LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend} from 'recharts';
import {TRIALS} from './trialsData';

export interface TrialDay {
  day: number;
  actual: number[];
  adaptive: number[];
  baseline: number[];
  menus?: string[];
  trafficForecast?: number;
  weekday?: string;
}
export interface Trial {
  id: string;
  label: string;
  days: TrialDay[];
  notes?: string;
}
export interface TrialResults {
  schemaVersion: number;
  generatedAt: string;
  stationNames: string[];
  methodology?: string[];
  trials: Trial[];
}
const mean = (values: number[]) => values.length ? values.reduce((a,b)=>a+b,0)/values.length : 0;
const mae = (days:TrialDay[], field:'adaptive'|'baseline') => mean(days.flatMap(d=>d.actual.map((n,i)=>Math.abs(n-d[field][i]))));
const one = (n:number) => n.toFixed(1);
export function trialCsv(results:TrialResults=TRIALS) {
  const rows:(string|number)[][]=[['Trial','Day','Week','Weekday','Station','Menu','Traffic forecast','Adaptive frozen forecast','Fixed baseline forecast','Actual synthetic demand','Adaptive absolute error','Baseline absolute error']];
  for(const trial of results.trials) for(const day of trial.days) results.stationNames.forEach((station,i)=>rows.push([trial.id,day.day,Math.ceil(day.day/5),day.weekday||'',station,day.menus?.[i]||'',day.trafficForecast??'',day.adaptive[i],day.baseline[i],day.actual[i],Math.abs(day.actual[i]-day.adaptive[i]),Math.abs(day.actual[i]-day.baseline[i])]));
  return rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
}

export function exportTrialData(results:TrialResults=TRIALS) {
  const text=trialCsv(results);
  const native=(window as any).webkit?.messageHandlers?.benson;
  if(native){
    native.postMessage(JSON.stringify({type:'exportCSV',value:text}));
    return 'Export requested. The app will confirm the file location when it is saved.';
  }
  const blob=new Blob([text],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='benson-learning-trials.csv';a.click();URL.revokeObjectURL(url);
  return 'CSV exported.';
}

export function LearningTrials({showGraphs=true}:{showGraphs?:boolean}) {
  const [trialIndex,setTrialIndex]=useState(0), [station,setStation]=useState(0), [exported,setExported]=useState('');
  const results:TrialResults|null=TRIALS;
  const trial=results?.trials[trialIndex];
  const rows=useMemo(()=>trial?.days.map(d=>({day:d.day,week:Math.ceil(d.day/5),actual:d.actual[station],adaptive:d.adaptive[station],baseline:d.baseline[station],adaptiveError:Math.abs(d.actual[station]-d.adaptive[station]),baselineError:Math.abs(d.actual[station]-d.baseline[station]),menu:d.menus?.[station]}))||[],[trial,station]);
  if(!results||!trial)return <section className="panel"><h2>Learning trials</h2><p>The five independent trial results are being prepared. No trial outcome is shown before it has been measured.</p></section>;
  const adaptive=mae(trial.days,'adaptive'),baseline=mae(trial.days,'baseline');
  const first=mae(trial.days.slice(0,5),'adaptive'),last=mae(trial.days.slice(-5),'adaptive');
  const exportAll=()=>{
    setExported(exportTrialData(results));
  };
  const axis={tick:{fontSize:10},axisLine:false,tickLine:false};
  return <div className="trials-workspace">
    <section className="panel trials-intro">
      <div className="panel-heading"><div><div className="eyebrow">FIVE INDEPENDENT · THREE-WEEK TRIALS</div><h2>Can a blinded learner predict tomorrow’s station demand?</h2></div><span className="pill">Synthetic experiment · 75 lunches</span></div>
      <p>Each trial contains 15 weekdays and four stations. The learner forecasts each lunch before seeing its outcome, then uses that day’s result to update the next forecast. Every prediction shown here is frozen. Each trial starts fresh; outcomes are never shared between trials.</p>
      <p className="trials-disclosure">This is a statistical learner orchestrated by Codex. Codex’s neural-network weights are not being trained. The separate original 25-lunch planning demo remains available in the other tabs.</p>
      <div className="trial-controls"><label>Sample dataset<select aria-label="Learning trial" value={trialIndex} onChange={e=>setTrialIndex(Number(e.target.value))}>{results.trials.map((t,i)=><option key={t.id} value={i}>Sample {t.id} · {t.label}</option>)}</select></label><label>Station for both graphs<select aria-label="Trial station" value={station} onChange={e=>setStation(Number(e.target.value))}>{results.stationNames.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label><button className="button secondary" onClick={exportAll}>Export all 300 station-days</button></div>
      {exported&&<p role="status" className="trials-export-status">{exported}</p>}
      {trial.notes&&<p className="fineprint">{trial.notes}</p>}
    </section>
    <div className="summary-grid trials-metrics">
      <section className="metric-card"><div className="metric-label">Learning model · whole trial</div><div className="metric-value">{one(adaptive)} <span>portions MAE</span></div><small>Average absolute error across all four stations and 15 lunches.</small></section>
      <section className="metric-card"><div className="metric-label">Frozen starting model · whole trial</div><div className="metric-value">{one(baseline)} <span>portions MAE</span></div><small>Same lunches and stations. This baseline never updates.</small></section>
      <section className="metric-card"><div className="metric-label">Learning model · week 1 → week 3</div><div className="metric-value">{one(first)} → {one(last)}</div><small>{last<first?'Lower':last>first?'Higher':'Unchanged'} late-trial error. Daily and weekly improvement is not guaranteed.</small></section>
    </div>
    {showGraphs&&<div className="trials-charts">
      <section className="panel"><div className="eyebrow">SAMPLE {trial.id} · {results.stationNames[station]}</div><h2>Frozen predictions versus actual demand.</h2><p className="section-intro">Daily requested portions. Red: learning model. Green: synthetic outcome. Tan: fixed starting model. Actual demand is revealed only after forecasting.</p><div className="chart" role="img" aria-label={`Sample ${trial.id} ${results.stationNames[station]} daily frozen forecasts and actual synthetic demand`}><ResponsiveContainer width="100%" height="100%"><LineChart data={rows} margin={{top:12,right:12,left:4,bottom:12}}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="day" {...axis} label={{value:'Lunch day',position:'insideBottom',offset:-8,fontSize:10}}/><YAxis {...axis}/><Tooltip labelFormatter={day=>`Day ${day}`} formatter={(value:any,name:any)=>[Number(value).toFixed(1)+' portions',name]}/><Legend verticalAlign="top"/><Line type="linear" dataKey="adaptive" name="Learning forecast" stroke="#8c2332" strokeWidth={2.4} dot={{r:2}} isAnimationActive={false}/><Line type="linear" dataKey="actual" name="Actual synthetic demand" stroke="#52756a" strokeWidth={2.4} dot={{r:2}} isAnimationActive={false}/><Line type="linear" dataKey="baseline" name="Fixed baseline" stroke="#b19b74" strokeWidth={1.8} strokeDasharray="6 4" dot={false} isAnimationActive={false}/></LineChart></ResponsiveContainer></div></section>
      <section className="panel"><div className="eyebrow">SAMPLE {trial.id} · {results.stationNames[station]}</div><h2>Daily forecast error: learning versus fixed.</h2><p className="section-intro">Absolute difference from that day’s synthetic demand, in portions. Lower is closer. Spikes and regressions remain visible; no trend is forced downward.</p><div className="chart" role="img" aria-label={`Sample ${trial.id} ${results.stationNames[station]} adaptive and baseline absolute error by day`}><ResponsiveContainer width="100%" height="100%"><LineChart data={rows} margin={{top:12,right:12,left:4,bottom:12}}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="day" {...axis} label={{value:'Lunch day',position:'insideBottom',offset:-8,fontSize:10}}/><YAxis {...axis}/><Tooltip labelFormatter={day=>`Day ${day}`} formatter={(value:any,name:any)=>[Number(value).toFixed(1)+' portions',name]}/><Legend verticalAlign="top"/><Line type="linear" dataKey="adaptiveError" name="Learning model error" stroke="#8c2332" strokeWidth={2.4} dot={{r:2}} isAnimationActive={false}/><Line type="linear" dataKey="baselineError" name="Fixed baseline error" stroke="#b19b74" strokeWidth={2} strokeDasharray="6 4" dot={{r:2}} isAnimationActive={false}/></LineChart></ResponsiveContainer></div></section>
    </div>}
    <section className="panel"><div className="eyebrow">SAMPLE {trial.id} · ALL FOUR STATIONS</div><h2>Weekly average error.</h2><p className="section-intro">Each week averages 20 absolute errors: five days × four stations. This is a forecast score, not measured waste reduction.</p><div className="table-scroll"><table><thead><tr><th>Week</th><th>Learning model MAE</th><th>Fixed model MAE</th><th>Learning minus fixed</th></tr></thead><tbody>{[0,1,2].map(w=>{const days=trial.days.slice(w*5,w*5+5),a=mae(days,'adaptive'),b=mae(days,'baseline');return <tr key={w}><td>Week {w+1}</td><td>{one(a)} portions</td><td>{one(b)} portions</td><td>{a-b>0?'+':''}{one(a-b)} portions</td></tr>})}</tbody></table></div><p className="fineprint">Negative learning-minus-fixed values mean the learning model did better on those lunches; positive values mean it did worse.</p></section>
    <section className="panel"><div className="eyebrow">COMPLETE EXPERIMENT · NO SAMPLE OMITTED</div><h2>All five sample results.</h2><p className="section-intro">The same 15-day protocol is applied once to every sample. Each cell averages all four station errors for the stated days.</p><div className="table-scroll"><table><thead><tr><th>Sample</th><th>Learning MAE · all days</th><th>Fixed MAE · all days</th><th>Learning · week 1</th><th>Learning · week 3</th></tr></thead><tbody>{results.trials.map(t=><tr key={t.id}><td>Sample {t.id}</td><td>{one(mae(t.days,'adaptive'))}</td><td>{one(mae(t.days,'baseline'))}</td><td>{one(mae(t.days.slice(0,5),'adaptive'))}</td><td>{one(mae(t.days.slice(-5),'adaptive'))}</td></tr>)}</tbody></table></div></section>
    <section className="panel"><div className="eyebrow">SAMPLE {trial.id} · {results.stationNames[station]}</div><h2>Every daily prediction and outcome.</h2><p className="section-intro">Daily values behind both graphs, displayed to one decimal place. “Actual” means synthetic requests, not real Benson sales.</p><div className="table-scroll"><table><thead><tr><th>Day</th><th>Learning forecast</th><th>Fixed forecast</th><th>Actual</th><th>Learning absolute error</th><th>Fixed absolute error</th></tr></thead><tbody>{rows.map(r=><tr key={r.day}><td title={r.menu}>Day {r.day} · W{r.week}</td><td>{one(r.adaptive)}</td><td>{one(r.baseline)}</td><td>{one(r.actual)}</td><td>{one(r.adaptiveError)}</td><td>{one(r.baselineError)}</td></tr>)}</tbody></table></div></section>
    <section className="panel"><h2>How to interpret this experiment.</h2><ul className="trials-method"><li>Forecasts are scored before their outcomes are used for learning. The fixed baseline starts from the same prior and never sees updates.</li><li>During forecasting, the learner was given only current public inputs and past observations; generator rules and future outcomes were withheld by protocol. This was procedural role/file separation, not an operating-system sandbox. Each sample has an independent learning state.</li><li>15 days per sample were fixed in advance. There are no reruns, cherry-picked samples or fabricated accuracy curves.</li>{results.methodology?.map((note,i)=><li key={i}>{note}</li>)}<li>These five short synthetic trials do not establish real-world forecasting accuracy, operational usefulness or reduced food waste.</li></ul><p className="fineprint">Results generated: {results.generatedAt}. Metric: mean absolute error (MAE), in station portions.</p></section>
  </div>;
}
