const OUR="com.goldenarchivew.sosanggongin";
const H={"Accept-Language":"ko-KR"};
const dec=s=>s.replace(/&amp;/g,"&").replace(/&#39;/g,"'").replace(/&quot;/g,'"');
async function sug(q){const f=JSON.stringify([[["IJ4APc",JSON.stringify([[null,[q],[10],[2],4]])]]]);
 try{const t=await(await fetch("https://play.google.com/_/PlayStoreUi/data/batchexecute?rpcids=IJ4APc&hl=ko&gl=KR",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"},body:"f.req="+encodeURIComponent(f)})).text();
 const d=JSON.parse(JSON.parse(t.split("\n").find(x=>x.includes("wrb.fr")))[0][2]);return(d[0][0]||[]).map(x=>x[0])}catch(e){return["실패"]}}
const cnt={};
async function search(q){const t=await(await fetch(`https://play.google.com/store/search?q=${encodeURIComponent(q)}&c=apps&hl=ko&gl=KR`,{headers:H})).text();
 const ids=[];for(const m of t.matchAll(/details\?id=([\w.]+)/g))if(!ids.includes(m[1]))ids.push(m[1]);
 ids.slice(0,8).forEach((i,k)=>cnt[i]=(cnt[i]||0)+8-k);
 const r=ids.indexOf(OUR);return `${r<0?"없음":r+1}/${ids.length}`}
const seeds=["받아가게","받아가게 소상공인","소상공인","소상공인 지원금","소상공인 정책자금","소상공인 대출","소상공인24","정부지원금","지원금","지원금 알림","정책자금","사장님","자영업자","사업자 지원금","보조금24","소상공인 정부지원금","창업 지원금","사장님 계산기","세금 신고 알림"];
for(const s of seeds)console.log(s,"| 우리",await search(s),"| 자동완성:",(await sug(s)).join(", "));
console.log("--- 상위 앱");
for(const [id] of [...Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,18),[OUR]]){
 const t=await(await fetch(`https://play.google.com/store/apps/details?id=${id}&hl=ko&gl=KR`,{headers:H})).text();
 const g=r=>dec((t.match(r)||[])[1]||"-");
 console.log([id,g(/<title[^>]*>([^<]*)</).replace(" - Google Play 앱",""),"평점"+g(/aria-label="별표 5개 만점에 ([\d.]+)개/),"리뷰"+g(/리뷰 ([\d.,]+[만천]?)개/),"설치"+g(/>([\d,.]+[만천억]?회? ?이상)</)+g(/class="ClM7O">([^<]*)<\/div><div class="g1rdde">다운로드/),"갱신"+g(/class="xg1aie">([^<]*)</)].join(" | "));}
