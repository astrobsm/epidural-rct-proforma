/* ===== Statistics engine (offline, no libraries). Methods follow IBM SPSS defaults where they exist. ===== */
var Stats=(function(){
'use strict';
const LN_SQRT_2PI=0.9189385332046728;
function lgamma(x){const c=[676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
 if(x<0.5)return Math.log(Math.PI/Math.abs(Math.sin(Math.PI*x)))-lgamma(1-x);x-=1;let a=0.99999999999980993;const t=x+7.5;for(let i=0;i<8;i++)a+=c[i]/(x+i+1);return 0.5*Math.log(2*Math.PI)+(x+0.5)*Math.log(t)-t+Math.log(a)}
function lchoose(n,k){return lgamma(n+1)-lgamma(k+1)-lgamma(n-k+1)}
/* regularized lower incomplete gamma P(a,x) */
function gammp(a,x){if(x<=0)return 0;if(x<a+1){let ap=a,sum=1/a,del=sum;for(let n=0;n<1000;n++){ap++;del*=x/ap;sum+=del;if(Math.abs(del)<Math.abs(sum)*1e-15)break}return sum*Math.exp(-x+a*Math.log(x)-lgamma(a))}
 let b=x+1-a,c=1/1e-300,d=1/b,h=d;for(let i=1;i<1000;i++){const an=-i*(i-a);b+=2;d=an*d+b;if(Math.abs(d)<1e-300)d=1e-300;c=b+an/c;if(Math.abs(c)<1e-300)c=1e-300;d=1/d;const del=d*c;h*=del;if(Math.abs(del-1)<1e-15)break}return 1-Math.exp(-x+a*Math.log(x)-lgamma(a))*h}
/* regularized incomplete beta I_x(a,b) */
function betacf(a,b,x){let qab=a+b,qap=a+1,qam=a-1,c=1,d=1-qab*x/qap;if(Math.abs(d)<1e-300)d=1e-300;d=1/d;let h=d;
 for(let m=1;m<=3000;m++){const m2=2*m;let aa=m*(b-m)*x/((qam+m2)*(a+m2));d=1+aa*d;if(Math.abs(d)<1e-300)d=1e-300;c=1+aa/c;if(Math.abs(c)<1e-300)c=1e-300;d=1/d;h*=d*c;
  aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));d=1+aa*d;if(Math.abs(d)<1e-300)d=1e-300;c=1+aa/c;if(Math.abs(c)<1e-300)c=1e-300;d=1/d;const del=d*c;h*=del;if(Math.abs(del-1)<1e-15)break}return h}
function ibeta(x,a,b){if(x<=0)return 0;if(x>=1)return 1;const bt=Math.exp(lgamma(a+b)-lgamma(a)-lgamma(b)+a*Math.log(x)+b*Math.log(1-x));
 return x<(a+1)/(a+b+2)?bt*betacf(a,b,x)/a:1-bt*betacf(b,a,1-x)/b}
function pnorm(z){/* upper-tail safe normal CDF (W. J. Cody erfc) */return 0.5*erfc(-z/Math.SQRT2)}
function erfc(x){const z=Math.abs(x),t=1/(1+0.5*z);const r=t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277)))))))));
 /* refine with series/continued fraction for higher precision */
 return x>=0?erfcPrecise(z,r):2-erfcPrecise(z,r)}
function erfcPrecise(z,approx){/* use incomplete gamma: erfc(z)=Q(0.5,z^2) */if(z===0)return 1;const q=1-gammp(0.5,z*z);return isFinite(q)&&q>=0?q:approx}
function qnorm(p){/* Wichura AS241 */if(p<=0)return -Infinity;if(p>=1)return Infinity;const q=p-0.5;let r,val;
 if(Math.abs(q)<=0.425){r=0.180625-q*q;val=q*(((((((r*2509.0809287301226727+33430.575583588128105)*r+67265.770927008700853)*r+45921.953931549871457)*r+13731.693765509461125)*r+1971.5909503065514427)*r+133.14166789178437745)*r+3.387132872796366608)/(((((((r*5226.495278852545925+28729.085735721942674)*r+39307.89580009271061)*r+21213.794301586595867)*r+5394.1960214247511077)*r+687.1870074920579083)*r+42.313330701600911252)*r+1);return val}
 r=q<0?p:1-p;r=Math.sqrt(-Math.log(r));
 if(r<=5){r-=1.6;val=(((((((r*7.7454501427834140764e-4+0.0227238449892691845833)*r+0.24178072517745061177)*r+1.27045825245236838258)*r+3.64784832476320460504)*r+5.7694972214606914055)*r+4.6303378461565452959)*r+1.42343711074968357734)/(((((((r*1.05075007164441684324e-9+5.475938084995344946e-4)*r+0.0151986665636164571966)*r+0.14810397642748007459)*r+0.68976733498510000455)*r+1.6763848301838038494)*r+2.05319162663775882187)*r+1)}
 else{r-=5;val=(((((((r*2.01033439929228813265e-7+2.71155556874348757815e-5)*r+0.0012426609473880784386)*r+0.026532189526576123093)*r+0.29656057182850489123)*r+1.7848265399172913358)*r+5.4637849111641143699)*r+6.6579046435011037772)/(((((((r*2.04426310338993978564e-15+1.4215117583164458887e-7)*r+1.8463183175100546818e-5)*r+7.868691311456132591e-4)*r+0.0148753612908506148525)*r+0.13692988092273580531)*r+0.59983220655588793769)*r+1)}
 return q<0?-val:val}
const pchisqUpper=(x,df)=>x<=0?1:1-gammp(df/2,x/2);
const pfUpper=(f,d1,d2)=>f<=0?1:ibeta(d2/(d2+d1*f),d2/2,d1/2);
const ptTwo=(t,df)=>ibeta(df/(df+t*t),df/2,0.5);
function qt(p,df){/* quantile of t for p in (0.5,1) */let lo=0,hi=1000;for(let i=0;i<200;i++){const mid=(lo+hi)/2;(1-ptTwo(mid,df)/2)<p?lo=mid:hi=mid}return (lo+hi)/2}
/* descriptives */
const sum=a=>a.reduce((s,x)=>s+x,0);
const mean=a=>sum(a)/a.length;
function sd(a){if(a.length<2)return NaN;const m=mean(a);return Math.sqrt(sum(a.map(x=>(x-m)**2))/(a.length-1))}
function pct(a,p){/* SPSS HAVERAGE: position (n+1)p */const s=[...a].sort((x,y)=>x-y),n=s.length;if(!n)return NaN;const w=(n+1)*p,k=Math.floor(w),f=w-k;if(k<1)return s[0];if(k>=n)return s[n-1];return s[k-1]+f*(s[k]-s[k-1])}
/* Shapiro-Wilk W (Royston 1995, AS R94), n 3..5000 */
function poly(c,x){let r=0;for(let i=c.length-1;i>=0;i--)r=r*x+c[i];return r}
function shapiro(arr){const x=[...arr].sort((a,b)=>a-b),n=x.length;if(n<3)return{W:NaN,p:NaN,n};
 const range=x[n-1]-x[0];if(range<1e-19)return{W:NaN,p:NaN,n,constant:true};
 const nn2=Math.floor(n/2),a=new Array(nn2+1);
 if(n===3)a[1]=Math.SQRT1_2;else{const an25=n+0.25,m=new Array(nn2+1);let summ2=0;for(let i=1;i<=nn2;i++){m[i]=qnorm((i-0.375)/an25);summ2+=m[i]*m[i]}summ2*=2;const ssumm2=Math.sqrt(summ2),rsn=1/Math.sqrt(n);
  const a1=poly([0,0.221157,-0.147981,-2.07119,4.434685,-2.706056],rsn)-m[1]/ssumm2;let i1,fac;
  if(n>5){i1=3;const a2=-m[2]/ssumm2+poly([0,0.042981,-0.293762,-1.752461,5.682633,-3.582633],rsn);fac=Math.sqrt((summ2-2*m[1]*m[1]-2*m[2]*m[2])/(1-2*a1*a1-2*a2*a2));a[2]=a2}
  else{i1=2;fac=Math.sqrt((summ2-2*m[1]*m[1])/(1-2*a1*a1))}a[1]=a1;for(let i=i1;i<=nn2;i++)a[i]=-m[i]/fac}
 const mu=mean(x);let ss=0;for(const v of x)ss+=(v-mu)**2;let b=0;for(let i=1;i<=nn2;i++)b+=a[i]*(x[n-i]-x[i-1]);
 let W=Math.min(1,b*b/ss);const w1=1-W;let p;
 if(n===3){p=Math.max(0,1.90985931710274*(Math.asin(Math.sqrt(W))-1.04719755119660));return{W,p:Math.min(1,p),n}}
 const y0=Math.log(w1),xx=Math.log(n);let m,s,y=y0;
 if(n<=11){const gamma=poly([-2.273,0.459],n);if(y>=gamma)return{W,p:1e-99,n};y=-Math.log(gamma-y);m=poly([0.544,-0.39978,0.025054,-6.714e-4],n);s=Math.exp(poly([1.3822,-0.77857,0.062767,-0.0020322],n))}
 else{m=poly([-1.5861,-0.31082,-0.083751,0.0038915],xx);s=Math.exp(poly([-0.4803,-0.082676,0.0030302],xx))}
 p=1-pnorm((y-m)/s);return{W,p:Math.min(1,Math.max(0,p)),n}}
/* Levene (mean-centred, as SPSS) */
function levene(groups){const z=groups.map(g=>{const m=mean(g);return g.map(x=>Math.abs(x-m))});const r=anova(z);return{F:r.F,df1:r.df1,df2:r.df2,p:r.p}}
/* one-way ANOVA with Bonferroni post hoc */
function anova(groups){const all=groups.flat(),N=all.length,k=groups.length,gm=mean(all);let ssb=0,ssw=0;
 groups.forEach(g=>{const m=mean(g);ssb+=g.length*(m-gm)**2;g.forEach(x=>ssw+=(x-m)**2)});
 const df1=k-1,df2=N-k,msb=ssb/df1,msw=ssw/df2,F=msb/msw;return{F,df1,df2,p:msw>0?pfUpper(F,df1,df2):NaN,ssb,ssw,msw,eta2:ssb/(ssb+ssw)}}
function bonferroni(groups,labels){const a=anova(groups),pairs=[],m=groups.length*(groups.length-1)/2,tc=qt(1-0.05/(2*m),a.df2);
 for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++){const d=mean(groups[i])-mean(groups[j]),se=Math.sqrt(a.msw*(1/groups[i].length+1/groups[j].length)),t=d/se;
  pairs.push({a:labels[i],b:labels[j],diff:d,se,t,p:Math.min(1,ptTwo(Math.abs(t),a.df2)*m),lo:d-tc*se,hi:d+tc*se})}return pairs}
/* ranks with ties */
function rank(all){const idx=all.map((v,i)=>[v,i]).sort((a,b)=>a[0]-b[0]),r=new Array(all.length),ties=[];let i=0;
 while(i<idx.length){let j=i;while(j+1<idx.length&&idx[j+1][0]===idx[i][0])j++;const rr=(i+j+2)/2;for(let k=i;k<=j;k++)r[idx[k][1]]=rr;if(j>i)ties.push(j-i+1);i=j+1}return{r,ties}}
function kruskal(groups){const all=groups.flat(),N=all.length,{r,ties}=rank(all);let o=0;const R=groups.map(g=>{let s=0;for(let i=0;i<g.length;i++)s+=r[o+i];o+=g.length;return s});
 let H=12/(N*(N+1))*groups.reduce((s,g,i)=>s+R[i]*R[i]/g.length,0)-3*(N+1);const T=ties.reduce((s,t)=>s+t**3-t,0),C=1-T/(N**3-N);if(C>0)H/=C;
 const df=groups.length-1;return{H,df,p:pchisqUpper(H,df),meanRanks:R.map((s,i)=>s/groups[i].length),N,T,eps2:H/((N*N-1)/(N+1))}}
function dunn(groups,labels){const k=kruskal(groups),N=k.N,m=groups.length*(groups.length-1)/2,pairs=[];
 for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++){const se=Math.sqrt((N*(N+1)/12-k.T/(12*(N-1)))*(1/groups[i].length+1/groups[j].length)),z=(k.meanRanks[i]-k.meanRanks[j])/se,p=2*(1-pnorm(Math.abs(z)));
  pairs.push({a:labels[i],b:labels[j],diff:k.meanRanks[i]-k.meanRanks[j],z,p0:p,p:Math.min(1,p*m)})}return pairs}
/* contingency: table[r][c] = rows outcome levels, cols groups */
function chisq(t){const R=t.map(r=>sum(r)),C=t[0].map((_,j)=>sum(t.map(r=>r[j]))),N=sum(R);let X=0,low=0,min=Infinity,cells=0;
 const E=t.map((r,i)=>r.map((_,j)=>R[i]*C[j]/N));
 t.forEach((r,i)=>r.forEach((o,j)=>{const e=E[i][j];if(e>0)X+=(o-e)**2/e;cells++;if(e<5)low++;min=Math.min(min,e)}));
 const df=(R.filter(x=>x>0).length-1)*(C.filter(x=>x>0).length-1);return{X,df,p:df>0?pchisqUpper(X,df):NaN,E,low,cells,lowPct:100*low/cells,minE:min,N,V:df>0?Math.sqrt(X/(N*Math.min(R.filter(x=>x>0).length-1,C.filter(x=>x>0).length-1))):NaN}}
function tableLogP(t){const R=t.map(r=>sum(r)),C=t[0].map((_,j)=>sum(t.map(r=>r[j]))),N=sum(R);let lp=R.reduce((s,x)=>s+lgamma(x+1),0)+C.reduce((s,x)=>s+lgamma(x+1),0)-lgamma(N+1);t.forEach(r=>r.forEach(x=>lp-=lgamma(x+1)));return lp}
/* Fisher-Freeman-Halton exact test: exact for 2 x k (k<=4) by enumeration, Monte Carlo (seeded, 10,000 tables) otherwise */
function fisher(t){t=t.filter(r=>sum(r)>0);const C0=t[0].map((_,j)=>sum(t.map(r=>r[j])));const keep=C0.map((c,j)=>c>0?j:-1).filter(j=>j>=0);t=t.map(r=>keep.map(j=>r[j]));
 if(t.length<2||t[0].length<2)return{p:1,method:'exact'};
 if(t[0].length===2&&t.length>2)t=t[0].map((_,j)=>t.map(r=>r[j]));
 const lpo=tableLogP(t),tol=1e-7;
 if(t.length===2&&t[0].length<=4){const C=t[0].map((_,j)=>t[0][j]+t[1][j]),R1=sum(t[0]),k=C.length;let p=0;
  const rec=(j,left,cur)=>{if(j===k-1){if(left<=C[j]&&left>=0){cur.push(left);const tt=[cur,cur.map((x,i)=>C[i]-x)],lp=tableLogP(tt);if(lp<=lpo+tol)p+=Math.exp(lp);cur.pop()}return}
   for(let x=Math.max(0,left-sum(C.slice(j+1)));x<=Math.min(C[j],left);x++){cur.push(x);rec(j+1,left-x,cur);cur.pop()}};rec(0,R1,[]);return{p:Math.min(1,p),method:'exact'}}
 let seed=2000000;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 const rowLab=[],colLab=[];t.forEach((r,i)=>r.forEach((x,j)=>{for(let q=0;q<x;q++){rowLab.push(i);colLab.push(j)}}));const nS=10000;let hit=0;
 for(let s=0;s<nS;s++){for(let i=colLab.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[colLab[i],colLab[j]]=[colLab[j],colLab[i]]}
  const tt=t.map(r=>r.map(()=>0));for(let i=0;i<rowLab.length;i++)tt[rowLab[i]][colLab[i]]++;if(tableLogP(tt)<=lpo+tol)hit++}
 const p=hit/nS,se=Math.sqrt(p*(1-p)/nS);return{p,method:'Monte Carlo',lo:Math.max(0,p-1.96*se),hi:Math.min(1,p+1.96*se)}}
function ciMean(a){const n=a.length;if(n<2)return[NaN,NaN];const h=qt(0.975,n-1)*sd(a)/Math.sqrt(n),m=mean(a);return[m-h,m+h]}
return{lgamma,gammp,ibeta,pnorm,qnorm,qt,pchisqUpper,pfUpper,ptTwo,mean,sd,pct,shapiro,levene,anova,bonferroni,kruskal,dunn,chisq,fisher,ciMean,rank}
})();
