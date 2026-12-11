/* ================= ANALYSIS (objectives of the proposal) ================= */
const GRP=[[1,'Bupivacaine + Fentanyl','Bup + Fentanyl'],[2,'Bupivacaine + Tramadol','Bup + Tramadol'],[3,'Bupivacaine only','Bup only']];
let anaDemo=false,anaHTML='';
const fp=p=>!isFinite(p)?'–':p<0.001?'<0.001':p.toFixed(3);
const f1=(x,d)=>isFinite(x)?(+x).toFixed(d):'–';
const sig=p=>isFinite(p)&&p<0.05;
const NUMV=x=>x!==''&&x!=null&&isFinite(+x);
/* derived analysis variables */
function derive(v){v=Object.assign({},v);calcAll(v);
 const t=NT.find(t=>NUMV(v['nrs_'+t])&&+v['nrs_'+t]<4);v.onset_nrs4=t===undefined?'':t;
 const nr=NT.map(t=>v['nrs_'+t]).filter(NUMV).map(Number);v.nrs_mean=nr.length?nr.reduce((a,b)=>a+b,0)/nr.length:'';
 const br=BT.map(t=>v['brom_'+t]).filter(NUMV).map(Number);v.brom_worst=br.length?Math.min(...br):'';v.motor_block=br.length?(br.some(x=>x<=4)?1:0):'';
 const dm=+v.delivery_mode;v.instrumental=NUMV(v.delivery_mode)?(dm===2?1:0):'';v.caesarean=NUMV(v.delivery_mode)?(dm===3?1:0):'';
 v.any_rescue=NUMV(v.topup_n)?(+v.topup_n>0?1:0):'';
 for(const m of APT)v[`apgar${m}_low`]=NUMV(v[`apgar${m}_total`])?(+v[`apgar${m}_total`]<7?1:0):'';
 v.ph_low=NUMV(v.cord_ph)?(+v.cord_ph<7.2?1:0):'';v.satisfied=NUMV(v.satisfaction)?(+v.satisfaction>=5?1:0):'';
 return v}
function dataset(){const src=anaDemo?demoData():recs.map(r=>r.v);return src.map(derive).filter(v=>[1,2,3].includes(+v.group))}
/* continuous / ordinal variable across groups */
function contRow(D,k,label,d,opt){opt=opt||{};
 const gs=GRP.map(([g])=>D.filter(v=>+v.group===g&&NUMV(v[k])).map(v=>+v[k]));
 const ok=gs.filter(g=>g.length>0),r={k,label,d,gs,n:gs.map(g=>g.length),hourly:opt.hourly};
 r.sw=gs.map(g=>g.length>=3?Stats.shapiro(g):null);
 r.normal=!opt.ordinal&&gs.every((g,i)=>g.length>=3&&r.sw[i]&&isFinite(r.sw[i].p)&&r.sw[i].p>0.05);
 r.desc=gs.map(g=>!g.length?'–':r.normal?`${f1(Stats.mean(g),d)} ± ${f1(Stats.sd(g),d)}`:`${f1(Stats.pct(g,.5),d)} (${f1(Stats.pct(g,.25),d)}–${f1(Stats.pct(g,.75),d)})`);
 const use=gs.map((g,i)=>[g,GRP[i][2]]).filter(([g])=>g.length>=2);
 if(use.length<2||use.flat().length<4){r.test='Not enough data';r.p=NaN;return r}
 const all=use.map(x=>x[0]).flat();if(Math.max(...all)===Math.min(...all)){r.test='All values equal';r.p=NaN;return r}
 if(r.normal){const a=Stats.anova(use.map(x=>x[0]));r.test='ANOVA';r.stat=`F(${a.df1}, ${a.df2}) = ${f1(a.F,2)}`;r.p=a.p;r.lev=Stats.levene(use.map(x=>x[0]));if(sig(a.p))r.post={name:'Bonferroni',pairs:Stats.bonferroni(use.map(x=>x[0]),use.map(x=>x[1]))}}
 else{const h=Stats.kruskal(use.map(x=>x[0]));r.test='Kruskal-Wallis';r.stat=`H(${h.df}) = ${f1(h.H,2)}`;r.p=h.p;r.mr=h.meanRanks;if(sig(h.p))r.post={name:'Dunn (Bonferroni)',pairs:Stats.dunn(use.map(x=>x[0]),use.map(x=>x[1]))}}
 return r}
/* categorical variable across groups */
function catRow(D,k,label,levels){const gs=GRP.map(([g])=>D.filter(v=>+v.group===g&&NUMV(v[k])));
 const lv=levels||[...new Set(D.map(v=>v[k]).filter(NUMV).map(Number))].sort((a,b)=>a-b).map(x=>[x,String(x)]);
 const tab=lv.map(([c])=>gs.map(g=>g.filter(v=>+v[k]===c).length)),r={k,label,lv,tab,n:gs.map(g=>g.length)};
 const t2=tab.filter(row=>row.some(x=>x>0)),cols=r.n.map((n,j)=>n>0?j:-1).filter(j=>j>=0);
 if(t2.length<2||cols.length<2){r.test=t2.length<2&&r.n.some(x=>x)?'No variation':'Not enough data';r.p=NaN;return r}
 const tt=t2.map(row=>cols.map(j=>row[j])),c=Stats.chisq(tt);r.chi=c;
 if(c.lowPct>20||c.minE<1){const f=Stats.fisher(tt);r.test=f.method==='exact'?"Fisher's exact":"Fisher's exact (Monte Carlo)";r.p=f.p;r.stat=`χ²(${c.df}) = ${f1(c.X,2)}; ${f1(c.lowPct,0)}% cells expected <5`}
 else{r.test='Pearson χ²';r.p=c.p;r.stat=`χ²(${c.df}) = ${f1(c.X,2)}, V = ${f1(c.V,2)}`}
 return r}
const thG=`<th>${GRP.map(g=>esc(g[1])).join('</th><th>')}</th>`;
function contTable(rows,title,note){return `<h4>${esc(title)}</h4><div class="scroll"><table class="ta"><thead><tr><th>Variable</th>${thG}<th>Test</th><th>Statistic</th><th>p</th></tr></thead><tbody>${rows.map(r=>`<tr${r.hourly?' class="hr"':''}><td>${esc(r.label)}${r.normal?'':' <sup>†</sup>'}<div class="nn">n = ${r.n.join(' / ')}</div></td>${r.desc.map(x=>`<td class="num">${esc(x)}</td>`).join('')}<td>${esc(r.test)}</td><td class="num">${esc(r.stat||'')}</td><td class="num${sig(r.p)?' s':''}">${fp(r.p)}${sig(r.p)?' *':''}</td></tr>`).join('')}</tbody></table></div>
 <p class="fn">Values are mean ± SD when Shapiro-Wilk p &gt; 0.05 in every group, otherwise median (IQR)<sup>†</sup>. ${note||''}</p>${postHTML(rows)}${swHTML(rows)}`}
function postHTML(rows){const ps=rows.filter(r=>r.post);if(!ps.length)return '';return `<details${ps.length<=2?' open':''}><summary>Post hoc pairwise comparisons (${ps.length} variable${ps.length>1?'s':''})</summary><div class="scroll"><table class="ta"><thead><tr><th>Variable</th><th>Comparison</th><th>Method</th><th>Difference</th><th>95% CI</th><th>Adjusted p</th></tr></thead><tbody>${ps.map(r=>r.post.pairs.map((q,i)=>`<tr>${i?'<td></td>':`<td>${esc(r.label)}</td>`}<td>${esc(q.a)} vs ${esc(q.b)}</td><td>${esc(r.post.name)}</td><td class="num">${r.post.name==='Bonferroni'?f1(q.diff,r.d+1)+' (mean)':f1(q.diff,1)+' (mean rank)'}</td><td class="num">${q.lo!==undefined?`${f1(q.lo,r.d+1)} to ${f1(q.hi,r.d+1)}`:'z = '+f1(q.z,2)}</td><td class="num${sig(q.p)?' s':''}">${fp(q.p)}${sig(q.p)?' *':''}</td></tr>`).join('')).join('')}</tbody></table></div></details>`}
function swHTML(rows){return `<details><summary>Normality: Shapiro-Wilk by group</summary><div class="scroll"><table class="ta"><thead><tr><th>Variable</th>${thG}</tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.label)}</td>${r.sw.map(s=>`<td class="num">${s&&isFinite(s.W)?`W = ${f1(s.W,3)}, p = ${fp(s.p)}`:'n &lt; 3'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`}
function catTable(rows,title,note){return `<h4>${esc(title)}</h4><div class="scroll"><table class="ta"><thead><tr><th>Variable</th>${GRP.map((g,i)=>`<th>${esc(g[1])}</th>`).join('')}<th>Test</th><th>Statistic</th><th>p</th></tr></thead><tbody>${rows.map(r=>{const keep=r.lv.map((x,i)=>i).filter(i=>r.tab[i].some(x=>x>0)||r.lv.length<=2);const rr={...r,lv:keep.map(i=>r.lv[i]),tab:keep.map(i=>r.tab[i])};return rr}).map(r=>r.lv.map(([c,l],i)=>`<tr${i?' class="sub"':''}><td>${i?'':`<b>${esc(r.label)}</b><div class="nn">n = ${r.n.join(' / ')}</div>`}<span class="lv">${esc(l)}</span></td>${r.tab[i].map((x,j)=>`<td class="num">${x} (${r.n[j]?f1(100*x/r.n[j],1):'0.0'}%)</td>`).join('')}${i?'<td></td><td></td><td></td>':`<td rowspan="1">${esc(r.test)}</td><td class="num">${esc(r.stat||'')}</td><td class="num${sig(r.p)?' s':''}">${fp(r.p)}${sig(r.p)?' *':''}</td>`}</tr>`).join('')).join('')}</tbody></table></div><p class="fn">n (%) of patients with a recorded value. Pearson χ² is used unless more than 20% of cells have an expected count below 5 (or any below 1); then Fisher's exact test (Freeman-Halton extension; Monte Carlo with 10,000 tables for tables larger than 2 × 4). ${note||''}</p>`}
const YES=[[1,'Yes'],[0,'No']];
function yesOnly(rows){rows.forEach(r=>{const i=r.lv.findIndex(x=>x[0]===1);if(i>=0){r.lv=[r.lv[i]];r.tab=[r.tab[i]]}});return rows}
/* charts (SVG, drawn at fixed viewBox, scales with width) */
const GCOL=['var(--g1)','var(--g2)','var(--g3)'];
function lineChart(D,keyFn,times,title,yMax,ylab){const W=720,H=300,L=44,R=16,T=16,B=40;
 const series=GRP.map(([g],gi)=>times.map(t=>{const a=D.filter(v=>+v.group===g&&NUMV(v[keyFn(t)])).map(v=>+v[keyFn(t)]);return a.length?{t,y:Stats.pct(a,.5),n:a.length,q1:Stats.pct(a,.25),q3:Stats.pct(a,.75)}:null}).filter(Boolean));
 const ys=series.flat().map(p=>p.y);if(!ys.length)return '';let ymax=yMax||Math.ceil(Math.max(...ys)*1.05),ymin=yMax?0:Math.floor(Math.min(...ys)*0.95);
 {const st0=[1,2,2.5,5,10,20,25,50].find(x=>(ymax-ymin)/x<=6)||100;ymin=Math.floor(ymin/st0)*st0;ymax=Math.ceil(ymax/st0)*st0}
 const X=t=>L+(W-L-R)*(t-times[0])/(times[times.length-1]-times[0]),Y=y=>T+(H-T-B)*(1-(y-ymin)/(ymax-ymin||1));
 const st=[1,2,2.5,5,10,20,25,50].find(x=>(ymax-ymin)/x<=6)||100;const lo0=Math.floor(ymin/st)*st,hi0=Math.ceil(ymax/st)*st;const ticks=[];for(let v=lo0;v<=hi0+1e-9;v+=st)ticks.push(v);
 let s=`<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>`;
 s+=ticks.map(v=>`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${L-6}" y="${Y(v)+4}" class="ax" text-anchor="end">${f1(v,st%1?1:0)}</text>`).join('');
 s+=times.filter((t,i)=>times.length<12||i%2===0).map(t=>`<text x="${X(t)}" y="${H-B+16}" class="ax" text-anchor="middle">${t}</text>`).join('')+`<text x="${(L+W-R)/2}" y="${H-6}" class="ax" text-anchor="middle">Minutes after epidural activation (T0)</text>`;
 const ends=[];series.forEach((pts,gi)=>{if(!pts.length)return;s+=`<polyline fill="none" stroke="${GCOL[gi]}" stroke-width="2" points="${pts.map(p=>X(p.t)+','+Y(p.y)).join(' ')}"/>`+pts.map(p=>`<circle cx="${X(p.t)}" cy="${Y(p.y)}" r="4" fill="${GCOL[gi]}" stroke="var(--paper)" stroke-width="2"><title>${esc(GRP[gi][2])}, ${p.t} min: median ${f1(p.y,1)} (IQR ${f1(p.q1,1)}–${f1(p.q3,1)}), n = ${p.n}</title></circle>`).join('');const e=pts[pts.length-1];ends.push({gi,y:Y(e.y)})});
 ends.sort((a,b)=>a.y-b.y);for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<14)ends[i].y=ends[i-1].y+14;
 return `<figure><figcaption>${esc(title)}</figcaption>${legend()}${s}</svg><p class="fn">Points are group medians; hover a point for IQR and n. ${esc(ylab||'')}</p></figure>`}
function legend(){return `<div class="lg">${GRP.map((g,i)=>`<span><i style="background:${GCOL[i]}"></i>${esc(g[1])}</span>`).join('')}</div>`}
function barChart(rows,title){/* incidence (%) of yes per group, grouped horizontal bars */
 return `<figure><figcaption>${esc(title)}</figcaption>${legend()}<div class="bars">${rows.map(r=>`<div class="bg"><div class="bl">${esc(r.label)}${sig(r.p)?' *':''}</div><div>${r.tab[0].map((x,j)=>{const pc=r.n[j]?100*x/r.n[j]:0;return `<div class="br" title="${esc(GRP[j][2])}: ${x}/${r.n[j]} (${f1(pc,1)}%)"><span style="width:${pc}%;background:${GCOL[j]}"></span><em>${f1(pc,0)}%</em></div>`}).join('')}</div></div>`).join('')}</div><p class="fn">Bars show the percentage of patients in each group with the event. * p &lt; 0.05.</p></figure>`}
function analysisHTML(){const D=dataset(),N=GRP.map(([g])=>D.filter(v=>+v.group===g).length),tot=N.reduce((a,b)=>a+b,0);
 if(tot<2)return `<div class="empty">No records with a study group yet. Enter patients, or switch on the demo data to see how the analysis looks.</div>`;
 const C=(k,l,d,o)=>contRow(D,k,l,d,o),K=(k,l,lv)=>catRow(D,k,l,lv);
 const base=[C('age','Age (years)',1),C('weight','Weight (kg)',1),C('height','Height (m)',2),C('bmi','BMI (kg/m²)',1),C('parity','Parity',0,{ordinal:1}),C('ga_weeks','Gestational age (weeks)',1),C('cerv_dil_t0','Cervical dilatation at T0 (cm)',1),C('pre_sbp','Baseline systolic BP (mmHg)',0),C('pre_dbp','Baseline diastolic BP (mmHg)',0),C('pre_map','Baseline MAP (mmHg)',0),C('pre_hr','Baseline heart rate (bpm)',0),C('pre_spo2','Baseline SpO₂ (%)',0),C('hb','Haemoglobin (g/dL)',1),C('pcv','PCV (%)',1)];
 const baseC=[K('asa','ASA physical status',BYK.asa.o),K('marital','Marital status',BYK.marital.o)];
 const o1a=[C('t10_min','Onset: time to T10 sensory block (min)',1),C('onset_nrs4','Onset: time to NRS < 4 (min)',0),C('tmax_min','Time to maximum sensory level (min)',1),C('max_level30','Maximum sensory level at 30 min (1 = T1 … 12 = T12)',0,{ordinal:1})];
 const o1b=NT.map(t=>C('nrs_'+t,`NRS at ${t} min${t===0?' (baseline)':t%60===0?' (hourly)':''}`,1,{ordinal:1,hourly:t>0&&t%60===0})).concat([C('nrs_mean','Mean NRS over all recorded time points',1)]);
 const o2=[C('topup_n','Number of rescue boluses',0,{ordinal:1}),C('topup_dose_total','Total rescue dose (unit as entered)',1)];const o2c=[K('any_rescue','Needed any rescue analgesia',YES)];
 const o3d=[C('dur_t0_tfd','T0 to full cervical dilatation (min)',0),C('dur_stage2','Second stage: TFD to TAD (min)',0),C('dur_t0_tad','T0 to delivery (min)',0)];
 const o3=[K('delivery_mode','Mode of delivery',BYK.delivery_mode.o),K('instrumental','Assisted (instrumental) delivery',YES),K('caesarean','Operative delivery (caesarean section)',YES)];
 const o4s=[K('satisfaction','Maternal satisfaction (7-point Likert)',BYK.satisfaction.o),K('satisfied','Satisfied (score 5–7)',YES)];const o4k=[C('satisfaction','Satisfaction score (1–7)',0,{ordinal:1})];
 const se=yesOnly([['se_hypotension','Hypotension'],['se_bradycardia','Bradycardia'],['se_nausea','Nausea'],['se_vomiting','Vomiting'],['se_pruritus','Pruritus'],['se_sedation','Sedation'],['motor_block','Motor block (Bromage grade I–IV at any time)'],['se_resp_dep','Respiratory depression'],['se_headache','Headache'],['se_shivering','Shivering'],['se_backache','Backache'],['se_voiding','Difficulty voiding']].map(([k,l])=>K(k,l,YES)));
 const o4o=[C('ramsay','Ramsay sedation score',0,{ordinal:1}),C('pruritus_score','Pruritus score (0–2)',0,{ordinal:1}),C('ponv_score','Nausea and vomiting score (0–3)',0,{ordinal:1}),C('brom_worst','Worst (lowest) Bromage grade',0,{ordinal:1})];
 const o5=[C('apgar1_total','APGAR at 1 min',0,{ordinal:1}),C('apgar5_total','APGAR at 5 min',0,{ordinal:1}),C('apgar10_total','APGAR at 10 min',0,{ordinal:1}),C('cord_ph','Umbilical artery pH',2)];
 const o5c=[K('apgar1_low','APGAR < 7 at 1 min',YES),K('apgar5_low','APGAR < 7 at 5 min',YES),K('ph_low','Umbilical artery pH < 7.20 (acidaemia)',YES)];
 const hm=HT.flatMap(t=>[C('map_'+t,`MAP at ${t} min (mmHg)`,0),C('hr_'+t,`Heart rate at ${t} min (bpm)`,0)]).filter(r=>r.n.some(x=>x));
 /* conclusion */
 const hourly=o1b.filter(r=>r.hourly&&isFinite(r.p)),sigH=hourly.filter(r=>sig(r.p));
 const allSig=[...o1a,...o1b,...o2,...o2c,...o3,...o4s,...o4k,...se,...o4o,...o5,...o5c].filter(r=>sig(r.p)).map(r=>r.label);
 const verdict=!hourly.length?`<p>There are not yet enough NRS scores to test the primary outcome.</p>`:sigH.length?`<p><b>Reject the null hypothesis.</b> Hourly pain scores (the primary outcome) differed significantly between the three groups at ${sigH.map(r=>esc(r.label.replace(' (hourly)',''))).join(', ')} (p &lt; 0.05). See the post hoc table under objective 1 for which pairs differ.</p>`:`<p><b>Fail to reject the null hypothesis.</b> Hourly pain scores (the primary outcome) did not differ significantly between the three groups at any hourly time point tested (all p ≥ 0.05).</p>`;
 return `${anaDemo?'<div class="banner"><b>Demo data.</b> These results come from 90 simulated patients, not from your records. Switch demo data off to analyse your own entries.</div>':''}
 <section class="obj"><h3>Study population</h3><p>${tot} patients analysed: ${GRP.map((g,i)=>`${esc(g[1])} n = ${N[i]}`).join(', ')}.${!anaDemo&&recs.length>tot?` ${recs.length-tot} record(s) without a study group were left out.`:''}</p>
 <div class="kpis">${GRP.map((g,i)=>`<div><span style="background:${GCOL[i]}"></span><b>${N[i]}</b>${esc(g[1])}</div>`).join('')}</div>
 ${contTable(base,'Table 1. Baseline characteristics')}${catTable(baseC,'Table 1b. Baseline categorical characteristics')}</section>
 <section class="obj"><h3>Objective 1. Onset of analgesia and pain scores (NRS)</h3>${contTable(o1a,'Table 2. Onset of analgesia','Onset by NRS is the first recorded time point with NRS below 4.')}
 ${lineChart(D,t=>'nrs_'+t,NT,'Figure 1. Median pain score (NRS 0–10) over time',10,'Primary outcome: hourly pain scores (rows marked hourly in Table 3).')}${contTable(o1b,'Table 3. Pain scores (NRS) at each time point','NRS is an ordinal 0–10 score, so groups are compared with the Kruskal-Wallis test. Hourly time points (primary outcome) are shaded.')}</section>
 <section class="obj"><h3>Objective 2. Rescue analgesic consumption</h3>${contTable(o2,'Table 4. Rescue boluses and total rescue dose','The total dose is the sum of the numbers typed in the top-up dose column.')}${catTable(o2c,'Table 4b. Need for rescue analgesia')}</section>
 <section class="obj"><h3>Objective 3. Operative (caesarean) and assisted (instrumental) delivery</h3>${catTable(o3,'Table 5. Mode of delivery')}${contTable(o3d,'Table 5b. Duration of labour after epidural activation','Durations come from T0, TFD and TAD clock times.')}</section>
 <section class="obj"><h3>Objective 4. Maternal satisfaction and side effects</h3>${catTable(o4s,'Table 6. Maternal satisfaction')}${contTable(o4k,'Table 6b. Satisfaction score compared as an ordinal scale')}
 ${barChart(se,'Figure 2. Incidence of maternal side effects')}${catTable(se,'Table 7. Side effect profile (patients with the event)')}${contTable(o4o,'Table 8. Sedation, pruritus, nausea/vomiting and motor block scores')}</section>
 <section class="obj"><h3>Objective 5. Foetal outcome: APGAR score and umbilical artery pH</h3>${contTable(o5,'Table 9. APGAR scores and umbilical artery pH')}${catTable(o5c,'Table 10. Low APGAR and acidaemia')}</section>
 ${hm.length?`<section class="obj"><h3>Additional: haemodynamics</h3>${lineChart(D,t=>'map_'+t,HT,'Figure 3. Median MAP (mmHg) over time',0,'MAP = (SBP + 2 × DBP) / 3.')}<details><summary>Table 11. MAP and heart rate at each time point</summary>${contTable(hm,'')}</details></section>`:''}
 <section class="obj concl"><h3>Hypothesis test</h3><p class="note">H₀: there is no significant difference in the efficacy of bupivacaine with fentanyl, bupivacaine with tramadol, or bupivacaine alone for epidural labour analgesia.</p>${verdict}
 <p>${allSig.length?`Outcomes with a significant difference between groups (p &lt; 0.05): ${allSig.map(esc).join('; ')}.`:'No outcome showed a significant difference between groups at p &lt; 0.05.'}</p>
 <p class="fn">Methods: normality by Shapiro-Wilk; continuous variables as mean ± SD or median (IQR); one-way ANOVA with Bonferroni post hoc, or Kruskal-Wallis with Dunn's post hoc (Bonferroni-adjusted); categorical variables as n (%) with Pearson χ² or Fisher's exact test. All tests two-tailed, 95% confidence intervals, significance p &lt; 0.05. Post hoc tests are shown only when the overall test is significant. Results are exploratory until checked in IBM SPSS.</p></section>`}
const ANA_CSS=`.ana{--g1:light-dark(#257de0,#338ced);--g2:light-dark(#f47230,#e76624);--g3:light-dark(#00b894,#00a888)}
.ana .obj{background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:clamp(14px,3vw,24px);margin-bottom:16px}
.ana h3{font-size:19px;margin:0 0 10px;color:var(--ink)}.ana h4{font-size:15px;margin:18px 0 6px;color:var(--acc)}
table.ta{border-collapse:collapse;width:100%;font-size:14px;font-variant-numeric:tabular-nums}table.ta th,table.ta td{border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}
table.ta th{font-size:12.5px;color:var(--mute);font-weight:600;background:var(--calc)}table.ta td.num{text-align:right;white-space:nowrap}table.ta td.s{font-weight:700;color:var(--acc)}
table.ta tr.hr td{background:color-mix(in srgb,var(--acc) 6%,transparent)}table.ta tr.sub td{border-top:0}.lv{display:block;color:var(--mute);font-size:13px}.nn{font-size:11.5px;color:var(--mute)}
.fn{font-size:12.5px;color:var(--mute);margin:6px 0 4px}details{margin:8px 0}summary{cursor:pointer;font-weight:600;font-size:14px;color:var(--acc);padding:6px 0}
figure{margin:14px 0}figcaption{font-weight:650;margin-bottom:6px}.chart{width:100%;height:auto;max-width:760px;display:block}.chart .grid{stroke:var(--line)}.chart .ax{font-size:12px;fill:var(--mute)}.chart .lb{font-size:12.5px;fill:var(--ink)}
.lg{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13px;margin-bottom:6px}.lg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}
.bars{display:grid;gap:10px;max-width:760px}.bg{display:grid;grid-template-columns:minmax(110px,32%) 1fr;gap:10px;align-items:center}.bl{font-size:13.5px}.br{display:flex;align-items:center;gap:6px;height:14px;margin:2px 0}.br span{display:block;height:10px;border-radius:0 4px 4px 0;min-width:2px}.br em{font-style:normal;font-size:11.5px;color:var(--mute)}
.kpis{display:flex;flex-wrap:wrap;gap:10px;margin:6px 0 10px}.kpis div{border:1px solid var(--line);border-radius:10px;padding:8px 14px;display:flex;align-items:center;gap:8px;font-size:14px}.kpis b{font-size:22px}.kpis span{width:10px;height:28px;border-radius:3px}
.concl{border-color:var(--acc)!important}
@media print{.stick,.pager,#anaBar,.toast{display:none!important}details{display:block}details>summary{display:none}.ana .obj{break-inside:avoid-page;border:0}}`;
function renderAnalysis(){view='analysis';$('#chips').classList.add('hide');
 main.innerHTML=`<style>${ANA_CSS}</style><div class="card" id="anaBar"><h2>Statistical analysis</h2><p class="sub">Runs the analysis plan of the proposal on the records saved on this device, by specific objective. Everything is calculated here, offline.</p>
 <div class="bar"><label class="opts"><button type="button" id="bDemo" class="${anaDemo?'on':''}" aria-pressed="${anaDemo}">${anaDemo?'Demo data: on':'Use demo data'}</button></label><button class="btn p" id="bRep">Download report (.html)</button><button class="btn" id="bRerun">Re-run</button></div></div>
 <div class="ana" id="anaOut"><div class="empty">Calculating…</div></div>`;
 $('#bDemo').onclick=()=>{anaDemo=!anaDemo;renderAnalysis()};$('#bRerun').onclick=renderAnalysis;$('#bRep').onclick=downloadReport;
 setTimeout(()=>{try{anaHTML=analysisHTML()}catch(e){anaHTML=`<div class="banner">Analysis error: ${esc(e.message)}</div>`}$('#anaOut').innerHTML=anaHTML},20)}
async function downloadReport(){if(!anaHTML)return;const css=document.querySelector('style').textContent;
 const doc=`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Epidural RCT analysis report</title><style>${css}\n${ANA_CSS}\nbody{padding:20px}</style></head><body><main><h2>Epidural labour analgesia RCT: analysis report</h2><p class="sub">Bupivacaine + Fentanyl vs Bupivacaine + Tramadol vs Bupivacaine only. Generated ${esc(new Date().toLocaleString())}.</p><div class="ana">${anaHTML}</div></main></body></html>`;
 await deliver([['EpiduralRCT_analysis_'+stamp()+(anaDemo?'_DEMO':'')+'.html',doc]],'report.zip')}
/* simulated demo dataset (seeded, never saved) */
function demoData(){let s=12345;const r=()=>{s=(s*16807)%2147483647;return s/2147483647},n=()=>Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r()),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),out=[];
 for(const g of [1,2,3])for(let i=0;i<30;i++){const v={group:g,serial_no:`D${g}${String(i+1).padStart(2,'0')}`,age:Math.round(28+5*n()),weight:+(75+10*n()).toFixed(1),height:+(1.62+0.06*n()).toFixed(2),parity:Math.floor(r()*4),ga_weeks:+(39+1.2*n()).toFixed(1),cerv_dil_t0:Math.round(cl(5+1*n(),4,8)),asa:r()<0.8?2:1,marital:r()<0.95?2:1,
  pre_sbp:Math.round(120+10*n()),pre_dbp:Math.round(75+8*n()),pre_hr:Math.round(88+10*n()),pre_spo2:Math.round(cl(98+1*n(),94,100)),hb:+(11.5+1*n()).toFixed(1),pcv:+(34+3*n()).toFixed(1)};
  v.t10_min=+Math.exp(Math.log([9,11,15][g-1])+0.3*n()).toFixed(1);v.tmax_min=+(v.t10_min*1.8+2*r()).toFixed(1);v.max_level30=Math.round(cl(8+(g===3?1:0)+1.2*n(),4,12));
  const base=[1.8,2.4,3.2][g-1];NT.forEach((t,j)=>{if(t>360&&r()<0.4)return;v['nrs_'+t]=j===0?Math.round(cl(8+1*n(),6,10)):Math.round(cl(base+0.003*t+1.2*n(),0,10))});
  BT.forEach(t=>v['brom_'+t]=Math.round(cl(5.6-(g!==3?0.3:0)+0.6*n(),3,6)));
  HT.forEach(t=>{if(t>180&&r()<0.4)return;v['hr_'+t]=Math.round(85+8*n()-(g===1?3:0));v['sbp_'+t]=Math.round(115+10*n()-(g===1?4:0));v['dbp_'+t]=Math.round(70+7*n());v['spo2_'+t]=Math.round(cl(98+n(),94,100));v['rr_'+t]=Math.round(16+2*n())});
  const k=Math.max(0,Math.round([0.4,0.8,1.6][g-1]+0.9*n()));for(let j=1;j<=k;j++){v[`topup${j}_drug`]='Bupivacaine 0.125%';v[`topup${j}_dose`]=String(10)}
  {const t0=Math.round(480+600*r()),a=Math.round(Math.max(60,240+[0,10,20][g-1]+80*n())),b=Math.round(Math.max(10,40+[0,5,15][g-1]+20*n())),hm=m=>`${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;v.t0_time=hm(t0);v.tfd_time=hm(t0+a);v.tad_time=hm(t0+a+b)}
  const u=r();v.delivery_mode=u<[0.08,0.1,0.12][g-1]?3:u<[0.2,0.2,0.18][g-1]?2:1;
  v.se_pruritus=r()<[0.3,0.05,0.03][g-1]?1:0;v.se_nausea=r()<[0.1,0.3,0.08][g-1]?1:0;v.se_vomiting=r()<[0.05,0.2,0.05][g-1]?1:0;v.se_hypotension=r()<0.12?1:0;v.se_bradycardia=r()<0.05?1:0;v.se_sedation=r()<[0.1,0.2,0.05][g-1]?1:0;v.se_resp_dep=0;v.se_headache=r()<0.05?1:0;v.se_shivering=r()<0.15?1:0;v.se_backache=r()<0.1?1:0;v.se_voiding=r()<0.08?1:0;
  v.ramsay=v.se_sedation?3:2;v.pruritus_score=v.se_pruritus?(r()<0.8?1:2):0;v.ponv_score=v.se_vomiting?2:v.se_nausea?1:0;
  for(const m of APT)for(const [c] of APG)v[`apgar${m}_${c}`]=m===1?(r()<0.25?1:2):(r()<0.06?1:2);
  v.cord_ph=+(7.28+0.05*n()).toFixed(2);v.satisfaction=Math.round(cl([6.2,5.6,4.8][g-1]+1*n(),1,7));out.push(v)}
 return out}
