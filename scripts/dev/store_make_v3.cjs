// 스토어 그림 v3 (2026-12-18 A안 「떠오른 카드」): node scripts/dev/store_make_v3.cjs <raw 폴더가 든 작업폴더> <출력폴더>
const fs=require('fs'),path=require('path'),{execFile}=require('child_process');const sharp=require(path.resolve('node_modules/sharp'));
const SP=process.argv[2],EDGE="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const u=p=>'file:///'+path.resolve(p).replace(/\\/g,'/');const M=n=>u(`src/assets/mascot/${n}.webp`),R=n=>u(`${SP}/raw/${n}.png`);
const base=`*{margin:0;padding:0;box-sizing:border-box}body{overflow:hidden;position:relative;font-family:Pretendard,'Malgun Gothic',sans-serif;letter-spacing:-.035em;word-break:keep-all}.s{position:absolute;top:0;width:1080px;height:1920px;overflow:hidden}.ph{position:absolute;border-radius:76px;background:#1B1D24;padding:16px;box-shadow:0 50px 100px rgba(20,35,90,.32)}.ph img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:60px;display:block}.m{position:absolute;object-fit:contain;filter:drop-shadow(0 22px 26px rgba(20,30,80,.28))}.pop{position:absolute;overflow:hidden;border-radius:60px;box-shadow:0 30px 70px rgba(20,35,90,.36);background-repeat:no-repeat}h1{font-weight:900;line-height:1.16}.note{position:absolute;font-size:25px;font-weight:600}`;
// 실제 화면의 일부를 그대로 확대
const pop=(r,x,y,w,h,W,css)=>{const k=W/w;return `<div class="pop" style="width:${W}px;height:${h*k}px;background-image:url('${R(r)}');background-size:${1080*k}px auto;background-position:${-x*k}px ${-y*k}px;${css}"></div>`};
const ph=(r,x,y,w,extra='')=>`<div class="ph" style="left:${x}px;top:${y}px;width:${w}px;height:${w*2.16}px;${extra}"><img src="${R(r)}"></div>`;
const NOTE='정부 공식 앱이 아닌 민간 정보 서비스예요';
const P={card:['02_list',54,1488,975,276],res:['09_diag_result',52,264,977,510],fund:['09_diag_result',52,1572,977,370],sch:['04_schedule',54,546,975,266]};
const sec=(i,bg,b)=>`<div class="s" style="left:${i*1080}px;background:${bg}">${b}</div>`;
const t=(b,h,c)=>`<div style="position:absolute;top:104px;width:100%;text-align:center;color:#16204A"><div style="font-size:44px;font-weight:800;color:${c}">${b}</div><h1 style="font-size:116px;margin-top:18px">${h}</h1></div>`;
const em=(s,c)=>`<span style="color:${c}">${s}</span>`;
const g={b:'linear-gradient(#EAF1FF,#C9DBFF)',y:'linear-gradient(#FFF6DC,#FFE09A)',g:'linear-gradient(#E6F8EE,#BDE9D1)',v:'linear-gradient(#F3EEFF,#DCD0FF)',s:'linear-gradient(#E6F6FF,#BFE4FB)',p:'linear-gradient(#FFF0F5,#FFCFE0)'};
// [배경, 작은 글, 제목, 글자색, 화면, 확대할 부분 [x,y,w,h], 확대 위치, 덧붙임]
const S=[
 [g.b,'흩어진 공고를 한곳에','소상공인 지원금<br>'+em('정책자금','#3D63DD')+' 한눈에','#3D63DD','a1_loan',[54,1183,975,275],1372,`<div class="note" style="bottom:0;width:100%;padding:20px;text-align:center;color:#2B3A6B;background:#DCE8FF">${NOTE}</div>`],
 [g.y,'질문 7개, 1분 진단',em('우리 가게','#D96B00')+'에<br>맞는 지원금만','#B86200','09_diag_result',[54,1573,973,368],1542,'',650],
 [g.g,'지원금 마감 · 세금 신고일','놓치기 전에<br>'+em('미리 알림','#1F8F5C'),'#1F8F5C','a6_alert',[54,547,975,628],930,''],
 [g.v,'어려운 공고도 쉽게','대상·금액 보고<br>'+em('신청 페이지로','#7A46D6'),'#7A46D6','a4_detail',[54,532,975,406],925,''],
 [g.s,'마진 · 부가세 · 4대보험 · 퇴직금','사장님 필수<br>'+em('계산기 9가지','#1F78C8'),'#1F78C8','a5_calc',null,0,`<img class="m" src="${M('phone')}" style="width:420px;height:420px;right:150px;top:1690px">`],
 [g.g,'세금 · 월급날 · 임대료','가게 일정도<br>'+em('한 화면에','#1F8F5C'),'#1F8F5C','04_schedule',[54,547,975,264],920,''],
 [g.p,'생일 · 기념일 · 음력 제사','가족 행사까지<br>'+em('챙겨드려요','#C9357D'),'#C9357D','a8_family',[54,1722,975,394],1516,''],
 [g.b,'전화 · 지도 바로 연결','가까운 '+em('지역센터','#3D63DD')+'<br>바로 찾기','#3D63DD','a7_center',[54,1378,975,604],1240,''],
];
const shot=(i,k)=>{const [bg,b,h,c,r,p,y,x,top=540]=S[i];return sec(k,bg,t(b,h,c)+ph(r,130,top,820)+(p?pop(r,...p,1000,`left:40px;top:${y}px`):'')+x)};
const feature=`<div style="position:absolute;inset:0;background:linear-gradient(120deg,#EAF1FF,#C3D7FF)"></div><div style="position:absolute;left:56px;top:92px;color:#16204A"><div style="display:flex;align-items:center;gap:14px;font-size:34px;font-weight:900"><img src="${M('logo')}" style="width:60px;height:60px;object-fit:contain">받아<span style="color:#F07A12;margin-left:-14px">가게</span></div><h1 style="font-size:66px;margin-top:22px">소상공인 지원금<br>${em('정책자금','#3D63DD')} 한눈에</h1><div style="font-size:26px;font-weight:700;color:#3A4670;margin-top:20px">맞춤 진단부터 마감 알림까지</div></div><div class="ph" style="right:90px;top:40px;width:300px;height:650px;border-radius:38px;padding:8px"><img style="border-radius:30px" src="${R('a1_loan')}"></div>`+pop('a1_loan',54,1183,975,275,440,'right:20px;top:330px;border-radius:26px');
const OUT=process.argv[3];fs.mkdirSync(OUT,{recursive:true});
const go=(n,w,h,body)=>new Promise((ok,no)=>{const f=`${SP}/v3_${n}.html`,png=`${SP}/v3_${n}.png`;fs.rmSync(png,{force:true});fs.writeFileSync(f,`<!doctype html><meta charset=utf-8><link rel=stylesheet href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"><style>${base}body{width:${w}px;height:${h}px}</style>${body}`);
execFile(EDGE,['--headless=new','--disable-gpu','--hide-scrollbars','--allow-file-access-from-files',`--user-data-dir=${path.resolve(SP,'edge_v3_'+n)}`,`--window-size=${w},${h}`,'--virtual-time-budget=8000',`--screenshot=${path.resolve(png)}`,u(f)],{timeout:50000},e=>fs.existsSync(png)?ok(png):no(e||Error('그림 없음')))});
(async()=>{const q=k=>[0,1,2,3].map(j=>shot(k*4+j,j)).join('');
const [a,b,f]=await Promise.all([go('1',4320,1920,q(0)),go('2',4320,1920,q(1)),go('f',1024,500,feature)]);
const sheet=[];for(let i=0;i<8;i++){const o=path.join(OUT,`스크린샷_${i+1}.png`);await sharp(i<4?a:b).extract({left:(i%4)*1080,top:0,width:1080,height:1920}).flatten({background:'#fff'}).toFile(o);sheet.push({input:await sharp(o).resize(400).toBuffer(),left:16+(i%4)*416,top:16+(i>>2)*727})}
const fo=path.join(OUT,'대표그래픽_1024x500.png');await sharp(f).flatten({background:'#fff'}).toFile(fo);sheet.push({input:fo,left:328,top:1474});
await sharp({create:{width:1680,height:1990,channels:3,background:'#f2f2f2'}}).composite(sheet).png().toFile(path.join(OUT,'모아보기(업로드X).png'))})();
