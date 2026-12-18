// 검색어별 우리 앱 순위 + 상위 앱. 잴 때마다 docs/검색순위.csv에 한 줄씩 쌓음: node scripts/dev/aso-rank.mjs
import fs from "fs";
// 한 번에 5개씩만 조회 (너무 몰리면 구글이 막을 수 있음), 순서는 그대로
const pool=async(a,fn)=>{const o=[];let i=0;await Promise.all(Array.from({length:5},async()=>{while(i<a.length){const k=i++;o[k]=await fn(a[k])}}));return o};
const OUR="com.goldenarchivew.sosanggongin";
const H={"Accept-Language":"ko-KR"};
const dec=s=>s.replace(/&amp;/g,"&").replace(/&#39;/g,"'").replace(/&quot;/g,'"');
async function sug(q){const f=JSON.stringify([[["IJ4APc",JSON.stringify([[null,[q],[10],[2],4]])]]]);
 try{const t=await(await fetch("https://play.google.com/_/PlayStoreUi/data/batchexecute?rpcids=IJ4APc&hl=ko&gl=KR",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"},body:"f.req="+encodeURIComponent(f)})).text();
 const d=JSON.parse(JSON.parse(t.split("\n").find(x=>x.includes("wrb.fr")))[0][2]);return(d[0][0]||[]).map(x=>x[0])}catch(e){return["실패"]}}
const cnt={};
async function search(q){const res=await fetch(`https://play.google.com/store/search?q=${encodeURIComponent(q)}&c=apps&hl=ko&gl=KR`,{headers:H});if(!res.ok)return{txt:"조회실패"+res.status,ids:[]};const t=await res.text();
 const ids=[];for(const m of t.matchAll(/details\?id=([\w.]+)/g))if(!ids.includes(m[1]))ids.push(m[1]);
 const r=ids.indexOf(OUR);return{txt:ids.length?`${r<0?"없음":r+1}/${ids.length}`:"결과없음",ids}}
const seeds=["받아가게","받아가게 소상공인","소상공인","소상공인 지원금","소상공인 정책자금","소상공인 대출","소상공인24","정부지원금","지원금","지원금 알림","정책자금","사장님","자영업자","사업자 지원금","보조금24","소상공인 정부지원금","창업 지원금","사장님 계산기","세금 신고 알림"];
const out=await pool(seeds,async q=>{const[a,b]=await Promise.all([search(q),sug(q)]);return{q,...a,b}});
for(const o of out){o.ids.slice(0,8).forEach((i,k)=>cnt[i]=(cnt[i]||0)+8-k);console.log(o.q,"| 우리",o.txt,"| 자동완성:",o.b.join(", "))}
const LOG="docs/검색순위.csv";
if(!fs.existsSync(LOG))fs.writeFileSync(LOG,"\uFEFF날짜,"+seeds.join(",")+"\n");
fs.appendFileSync(LOG,new Date().toLocaleDateString("sv")+","+out.map(o=>o.txt).join(",")+"\n");
console.log("--- 상위 앱");
for(const line of await pool([...Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,18),[OUR]],async([id])=>{
 const t=await(await fetch(`https://play.google.com/store/apps/details?id=${id}&hl=ko&gl=KR`,{headers:H})).text();
 const g=r=>dec((t.match(r)||[])[1]||"-");
 return [id,g(/<title[^>]*>([^<]*)</).replace(" - Google Play 앱",""),"평점"+g(/itemprop="starRating"[^>]*>\s*<div[^>]*aria-label="별표 5개 만점에 ([\d.]+)개/),"리뷰"+g(/리뷰 ([\d.,]+[만천]?)개/),"설치"+g(/>([\d,.]+[만천억]?회? ?이상)</)+g(/class="ClM7O">([^<]*)<\/div><div class="g1rdde">다운로드/),"갱신"+g(/class="xg1aie">([^<]*)</)].join(" | ")}))console.log(line);
