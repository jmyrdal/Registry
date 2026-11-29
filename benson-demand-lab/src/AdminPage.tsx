import React, {useState} from 'react';
import {ArrowRight, BarChart3, CheckCircle2, Database, Download, FlaskConical, Info, Route, Sparkles, Utensils} from 'lucide-react';
import {exportTrialData, LearningTrials} from './LearningTrials';
import {USABILITY_TRIALS} from './usabilityData';

type AdminView='overview'|'forecast'|'usability';

interface AdminPageProps {
  completed:number;
  onStartPlanning:()=>void;
  onReviewAccuracy:()=>void;
  onOpenSources:()=>void;
}

const delta=(before:number,after:number,digits=0)=>`${after-before>0?'+':''}${(after-before).toFixed(digits)}`;

export function AdminPage({completed,onStartPlanning,onReviewAccuracy,onOpenSources}:AdminPageProps) {
  const [view,setView]=useState<AdminView>('overview');
  const [showGraphs,setShowGraphs]=useState(true);
  const [exported,setExported]=useState('');
  const trials=USABILITY_TRIALS;
  return <div className="admin-workspace">
    <nav className="admin-tabs" aria-label="Admin sections">
      <button aria-current={view==='overview'?'page':undefined} onClick={()=>setView('overview')}><Sparkles size={16}/> Overview</button>
      <button aria-current={view==='forecast'?'page':undefined} onClick={()=>setView('forecast')}><BarChart3 size={16}/> Forecast evidence</button>
      <button aria-current={view==='usability'?'page':undefined} onClick={()=>setView('usability')}><Route size={16}/> Usability trials</button>
    </nav>

    {view==='overview'&&<>
      <section className="admin-hero">
        <div><div className="eyebrow">OPERATIONS LAB · LOCAL & PRIVATE</div><h2>Start with the decision you need to make.</h2><p>Plan a lunch, inspect model performance, or review the evidence behind this prototype. All outcomes are synthetic and nothing places an order.</p></div>
        <div className="admin-health"><CheckCircle2 size={20}/><div><strong>System ready</strong><span>{completed} of 25 demonstration lunches completed</span></div></div>
      </section>
      <div className="admin-action-grid">
        <button onClick={onStartPlanning}><span className="admin-action-icon burgundy"><Utensils size={21}/></span><span><small>PRIMARY WORKFLOW</small><strong>Plan today’s lunch</strong><em>Review demand, compare preparation options and save a decision.</em></span><ArrowRight size={18}/></button>
        <button onClick={onReviewAccuracy}><span className="admin-action-icon sage"><BarChart3 size={21}/></span><span><small>MODEL REVIEW</small><strong>Compare forecast and demand</strong><em>Open the latest available station and service comparison.</em></span><ArrowRight size={18}/></button>
        <button onClick={()=>setView('forecast')}><span className="admin-action-icon gold"><FlaskConical size={21}/></span><span><small>EVIDENCE</small><strong>Inspect forecast trials</strong><em>Five fixed synthetic worlds, all outcomes and no omitted samples.</em></span><ArrowRight size={18}/></button>
      </div>
      <section className="admin-overview-grid">
        <article className="panel admin-evidence-card"><div className="eyebrow">FORECAST EVIDENCE</div><h3>5 trials · 300 station-days</h3><p>The adaptive learner beat its fixed baseline overall in every sealed sample, but three samples worsened from week one to week three.</p><button className="text-button" onClick={()=>setView('forecast')}>Review full results <ArrowRight size={14}/></button></article>
        <article className="panel admin-evidence-card"><div className="eyebrow">USABILITY CHECK</div><h3>{trials.totalHeldOutSessions.toLocaleString()} simulated sessions</h3><p>The revised task launchers reduced median completed-task navigation from {trials.before.medianSteps} to {trials.after.medianSteps} actions. Overall completion changed only {delta(trials.before.completionRate,trials.after.completionRate,1)} percentage points.</p><button className="text-button" onClick={()=>setView('usability')}>See method and limits <ArrowRight size={14}/></button></article>
        <article className="panel admin-evidence-card"><div className="eyebrow">DATA & ASSUMPTIONS</div><h3>Transparent by design</h3><p>Traffic, demand, recipes, behaviors and outcomes are synthetic. Station and selected dish names are the only public-menu inputs.</p><button className="text-button" onClick={onOpenSources}>Open sources and limits <Info size={14}/></button></article>
      </section>
      <section className="panel admin-export-strip"><div><Database size={20}/><span><strong>Need the underlying forecast-trial rows?</strong><small>Export all 300 frozen station-day forecasts, outcomes and errors as CSV.</small></span></div><button className="button secondary" onClick={()=>setExported(exportTrialData())}><Download size={15}/> Export CSV</button>{exported&&<p role="status">{exported}</p>}</section>
    </>}

    {view==='forecast'&&<>
      <section className="panel admin-toolbar"><div><div className="eyebrow">FORECAST EVIDENCE</div><h2>Frozen predictions, synthetic outcomes and error records.</h2><p>Use the controls below to inspect every sample and station. Hiding charts keeps all numerical evidence available.</p></div><button className="button secondary" aria-pressed={showGraphs} onClick={()=>setShowGraphs(value=>!value)}>{showGraphs?'Hide charts':'Show charts'}</button></section>
      <LearningTrials showGraphs={showGraphs}/>
    </>}

    {view==='usability'&&<>
      <section className="admin-hero usability-hero"><div><div className="eyebrow">AGENTIC REINFORCEMENT-LEARNING CHECK</div><h2>Can a learned navigation policy finish common tasks?</h2><p>A tabular Q-learning agent trained separately for three simulated personas and four tasks. Held-out sessions compare the previous admin workflow with this revision.</p></div><span className="pill">Seed {trials.seed} · reproducible</span></section>
      <div className="summary-grid usability-metrics">
        <section className="metric-card"><div className="metric-label">Held-out sessions</div><div className="metric-value">{trials.totalHeldOutSessions.toLocaleString()}</div><small>3,000 before and 3,000 after; training episodes are separate.</small></section>
        <section className="metric-card"><div className="metric-label">Median actions · completed tasks</div><div className="metric-value">{trials.before.medianSteps} → {trials.after.medianSteps}</div><small>One fewer navigation action in the pooled simulation.</small></section>
        <section className="metric-card"><div className="metric-label">Completion rate</div><div className="metric-value">{trials.before.completionRate}% → {trials.after.completionRate}%</div><small>A {delta(trials.before.completionRate,trials.after.completionRate,1)} point change; essentially flat.</small></section>
      </div>
      <section className="panel"><div className="eyebrow">TASK-BY-TASK RESULTS</div><h2>Direct launchers shortened three workflows.</h2><p className="section-intro">Completion is reaching the modeled task goal within 14 actions. Invalid actions are clicks that leave the agent in the same workflow state.</p><div className="table-scroll"><table><thead><tr><th>Task</th><th>Completion · before</th><th>Completion · after</th><th>Median actions · before → after</th><th>Invalid actions · before → after</th></tr></thead><tbody>{trials.tasks.map(task=><tr key={task.name}><td>{task.name}</td><td>{task.before.completionRate}%</td><td>{task.after.completionRate}%</td><td>{task.before.medianSteps} → {task.after.medianSteps}</td><td>{task.before.invalid.toFixed(2)} → {task.after.invalid.toFixed(2)}</td></tr>)}</tbody></table></div></section>
      <section className="panel"><div className="eyebrow">METHOD & INTERPRETATION</div><h2>Useful regression check, not a human study.</h2><ul className="trials-method"><li>{trials.method}</li><li>Personas: {trials.personas.join(', ')}. They differ only in modeled action-slip probability; they do not reproduce human judgment.</li><li>The revised workflow adds an Admin overview, direct task launchers and a one-click CSV export. No forecasting outcome was used to tune these usability results.</li><li>{trials.limits}</li></ul><p className="fineprint">Evaluation date: {trials.evaluatedAt}. Source and full reproducible simulator are included with the desktop package.</p></section>
    </>}
  </div>;
}
