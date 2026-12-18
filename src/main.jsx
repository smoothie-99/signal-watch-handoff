import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {signal} from './config/signal.js';
import {replay,resetReplay} from './core/replay.js';
import {compareRows} from './core/validate.js';
import {evaluateFreshness} from './core/freshness.js';
import './style.css';
const files=import.meta.glob('../fixtures/aleph-t04/fixtures/*.json',{eager:true,import:'default'});
const fixtures=Object.fromEntries(Object.values(files).map(f=>[f.fixture_id,f]));
const failures=[['TIMEOUT','응답 지연'],['AUTH-401','외부 원천 401'],['RATE-429','호출 제한 429'],['OFFLINE','오프라인'],['SCHEMA-BREAK','응답 형식 변경']];
const labels={none:['정상 수집','저장된 정상 응답입니다.'],timeout:['응답 시간 초과','외부 응답이 늦습니다. 다시 시도하세요.'],auth:['외부 원천 접근 거부','외부 원천의 인증 설정을 점검하세요. 앱 로그인 오류가 아닙니다.'],rate_limit:['호출 제한','Retry-After 이후 재시도하세요.'],offline:['연결 실패','네트워크 연결을 점검하고 다시 시도하세요.'],schema_error:['응답 형식 변경','원천 스키마와 정규화 규칙을 점검하세요.']};
const freshnessInfo={
  FRESH:{label:'신선 (FRESH)',desc:'24시간(86,400초) 이내 유효 데이터',tone:'good'},
  STALE:{label:'오래됨 (STALE)',desc:'24시간(86,400초) 초과 · 마지막 정상값 유지',tone:'warning'},
  ERROR:{label:'오류 (ERROR)',desc:'수집 실패 또는 유효하지 않은 데이터/시각',tone:'warning'},
  NO_DATA:{label:'데이터 없음 (NO_DATA)',desc:'수집 기록 및 데이터 없음',tone:'neutral'}
};
const fmt=v=>{
  if(!v)return '출처 시각 없음 (null)';
  const d=new Date(v);
  if(Number.isNaN(d.getTime()))return '유효하지 않은 시각 ('+String(v)+')';
  return new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'medium',timeStyle:'medium'}).format(d)+' KST';
};
const fmtAge=sec=>typeof sec==='number'&&Number.isFinite(sec)&&sec>=0?sec+'초 경과':'—';
const signed=c=>c.state==='comparable'?(c.signed>0?'+':'')+c.signed+' '+c.unit:'—';
function useNow(intervalMs=1000){
  const [now,setNow]=useState(()=>Date.now());
  useEffect(()=>{
    const id=setInterval(()=>setNow(Date.now()),intervalMs);
    return ()=>clearInterval(id);
  },[intervalMs]);
  return now;
}
function Status({status,error,retryAfter}){
 const code=status?.error_code;
 return <div className={'notice '+(error||status?.freshness==='stale'?'warning':status?'good':'neutral')} role="status"><span className="dot"/><div><strong>{error?'서버 연결 실패':code?labels[code][0]:'수집 전'}</strong><p>{error|| (code?labels[code][1]:'저장된 정상 기록이 아직 없습니다.')}{retryAfter!=null?' 권장 대기: '+retryAfter+'초.':''}</p></div><code>{error?'unavailable':status?status.freshness+' / '+code:'미조회'}</code></div>;
}
function Trend({rows}){
 const values=rows.map(r=>Number(r.normalized_value)),min=Math.min(...values),max=Math.max(...values),pad=Math.max((max-min)*.2,.5),lo=min-pad,hi=max+pad;
 const x=i=>rows.length===1?380:70+i*620/(rows.length-1),y=v=>180-(v-lo)*140/(hi-lo);
 return <div className="trend"><div className="trendlabel">일별 추이 <span>{rows[0].unit} · 저장된 기록만 표시</span></div><svg viewBox="0 0 760 225" role="img" aria-label="일별 저장값 추이 그래프">{[0,1,2,3,4].map(i=>{const v=lo+(hi-lo)*i/4;return <g key={i}><line x1="65" x2="710" y1={y(v)} y2={y(v)} stroke="#294454" strokeDasharray="4 5"/><text x="55" y={y(v)+4} textAnchor="end" fill="#a6bdca" fontSize="11">{Number(v.toFixed(2))}</text></g>})}{rows.length>1&&<polyline points={values.map((v,i)=>x(i)+','+y(v)).join(' ')} fill="none" stroke="#5bcce5" strokeWidth="3"/>}{rows.map((r,i)=><g key={r.id??r.record_id}><circle cx={x(i)} cy={y(values[i])} r="5" fill="#5bcce5" stroke="#0c1e2b" strokeWidth="2"/><text x={x(i)} y={y(values[i])-12} textAnchor="middle" fill="#e6f5ff" fontSize="13">{r.normalized_value}</text><text x={x(i)} y="208" textAnchor="middle" fill="#a6bdca" fontSize="12">{r.record_date}</text></g>)}</svg></div>;
}
function DataPanel({reading,status,rows,comparison,synthetic=false,error,raw,action,virtualNow=null}){
 const nowMs=useNow(1000);
 const effectiveNow=virtualNow??nowMs;
 const effectiveStatus=error&&reading?{freshness:'stale',error_code:status?.error_code&&status.error_code!=='none'?status.error_code:'offline'}:status;
 const freshness=evaluateFreshness({status:effectiveStatus,reading,now:effectiveNow});
 const meta=freshnessInfo[freshness.state]??freshnessInfo.NO_DATA;
 const stale=!!error||status?.freshness==='stale'||freshness.state==='STALE'||freshness.state==='ERROR';
 const displayValue=freshness.value??reading?.normalized_value??'—';
 return <><div className="metrics"><article className="panel primary"><div className="eyebrow">{synthetic?'SYNTHETIC SIGNAL':'DAEGU · TEMPERATURE'}</div><h2>{synthetic?'합성 지표':'대구 현재 기온'}</h2><div className="value">{displayValue} <small>{reading?.unit??(synthetic?'pt':'°C')}</small></div><p className={stale?'stale':'muted'}>{stale?'마지막 정상값 · 오래된 값 (stale)':reading?'마지막 성공 조회값':'데이터 미조회'}</p><div className="freshness-row"><span>신뢰 상태: <strong className={'freshness-badge '+meta.tone}>{meta.label}</strong></span><span>경과 시간: <strong>{fmtAge(freshness.ageSeconds)}</strong></span></div><p className="muted">{meta.desc}</p>{action}</article><article className="panel"><div className="eyebrow">DAY OVER DAY</div><h2>직전 기록 대비</h2><div className="delta">{signed(comparison)}</div><p className="muted">{comparison.state==='comparable'?'저장된 일별 값의 차이 (오늘 − 이전)':comparison.state==='unit_mismatch'?'단위 불일치':'비교할 기록 없음'}</p></article><article className="panel"><div className="eyebrow">DAILY RECORDS</div><h2>일별 기록</h2><div className="value">{rows.length}<small> 건</small></div><p className="muted">{synthetic?'합성 저장소':'Supabase 영구 저장'}</p></article></div>
 <div className="panel meta"><h2>데이터 출처 및 시각</h2><dl><div><dt>출처</dt><dd>{reading?.source_name??(synthetic?'ALEPH 결정론 replay':signal.source)}</dd></div><div><dt>기준 시간대</dt><dd>Asia/Seoul</dd></div><div><dt>출처 시각</dt><dd>{reading?fmt(reading.source_time):'—'}</dd></div><div><dt>조회 시각</dt><dd>{reading?fmt(reading.fetched_at):'—'}</dd></div><div><dt>데이터 신뢰 상태</dt><dd>{freshness.state}</dd></div><div><dt>경과 시간 (초)</dt><dd>{freshness.ageSeconds!=null?freshness.ageSeconds+'s':'—'}</dd></div><div className="wide"><dt>출처 URL</dt><dd>{reading?(synthetic?<code>{reading.source_url}</code>:<a href={reading.source_url} target="_blank" rel="noreferrer">{reading.source_url}</a>):'—'}</dd></div></dl></div>
 <article className="panel history"><h2>일별 기록 및 변화량</h2>{rows.length>0?<><Trend rows={rows}/><div className="tablewrap"><table><thead><tr><th>기록 날짜</th><th>저장값</th><th>출처 시각</th><th>조회 시각</th><th>Record ID</th></tr></thead><tbody>{rows.map(r=><tr key={r.id??r.record_id}><td>{r.record_date}</td><td><strong>{r.normalized_value} {r.unit}</strong></td><td>{fmt((r.reading??r).source_time)}</td><td>{fmt((r.reading??r).fetched_at)}</td><td><code>{r.id??r.record_id}</code></td></tr>)}</tbody></table></div></>:<p className="empty">저장된 기록이 없습니다.</p>}
 {reading&&<details><summary>원본 응답 · 저장값 확인</summary><div className="evidence"><div><h3>원본 응답</h3><pre>{JSON.stringify(raw,null,2)}</pre></div><div><h3>저장값</h3><pre>{JSON.stringify(reading,null,2)}</pre></div></div></details>}</article></>;
}
function Live(){
 const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function refresh(){setBusy(true);setError('');try{const response=await fetch('/api/readings',{cache:'no-store'});const result=await response.json();if(!response.ok||result.error)throw new Error();setData(result);}catch{setError('저장소 또는 서버 연결 실패. 마지막 화면값은 최신 상태가 아닐 수 있습니다.');}finally{setBusy(false);}}
 useEffect(()=>{refresh();},[]);
 return <><div className="sectionhead"><div><div className="eyebrow">LIVE MONITORING</div><h1>실제 데이터 모니터링</h1><p>Open-Meteo 기상 모델 기반 기온 · 관측소 직접 측정값 아님</p></div><button className="secondary" disabled={busy} onClick={refresh}>{busy?'조회 중…':'저장값 새로고침'}</button></div><Status status={data?.status} error={error}/><DataPanel reading={data?.reading} status={data?.status} rows={data?.history??[]} comparison={compareRows(data?.history??[])} error={error} raw={data?.raw_response}/><p className="footnote">실제 수집은 보호된 서버 경로에서 실행됩니다. 공개 화면은 저장값을 읽기만 하며 기록을 변경하지 않습니다.</p></>;
}
function Replay(){
 const [state,setState]=useState(resetReplay),[lastFixture,setLastFixture]=useState(null),[logs,setLogs]=useState([]),[results,setResults]=useState([]);
 function reset(){setState(resetReplay());setLastFixture(null);setLogs([]);setResults([]);}
 function run(key,baseline=false){const f=fixtures['T04-'+key];const before=baseline?replay(replay(resetReplay(),fixtures['T04-NORMAL-D1-A']),fixtures['T04-NORMAL-D1-B']):state;const next=replay(before,f);setState(next);setLastFixture(f);setLogs(old=>[...(baseline?['T04-NORMAL-D1-A','T04-NORMAL-D1-B']:old),f.fixture_id]);}
 function runSuite(){
 const outcomes=failures.map(([key,label])=>{
 const a=replay(resetReplay(),fixtures['T04-NORMAL-D1-A']),b=replay(a,fixtures['T04-NORMAL-D1-B']),f=fixtures['T04-'+key],failed=replay(b,f),recovered=replay(failed,fixtures['T04-RECOVER-D2']);
 const pass=a.daily_readings[0].record_id===b.daily_readings[0].record_id&&failed.status.freshness==='stale'&&failed.status.error_code===f.expected.error_code&&JSON.stringify(failed.daily_readings)===JSON.stringify(b.daily_readings)&&JSON.stringify(failed.current_reading)===JSON.stringify(b.current_reading)&&recovered.status.freshness==='fresh'&&recovered.status.error_code==='none'&&recovered.daily_readings.length===2&&recovered.daily_readings[1].record_date==='2026-08-25'&&recovered.current_reading.normalized_value===120&&recovered.last_delta===15;
 return {label,code:failed.status.error_code,value:failed.current_reading.normalized_value,count:failed.daily_readings.length,recovered:recovered.current_reading.normalized_value,recoveredCount:recovered.daily_readings.length,delta:recovered.last_delta,pass};
 });setResults(outcomes);
 }
 const code=state.status?.error_code;
 const baseline=state.daily_readings.length===1&&state.current_reading?.normalized_value===105;
 const last=state.current_reading;
 return <><div className="sectionhead"><div><div className="eyebrow">DETERMINISTIC REPLAY</div><h1>장애 대응 테스트</h1><p>공식 합성 fixture 9종 · 실제 API 및 DB에 영향을 주지 않습니다.</p></div><button className="secondary" onClick={reset}>합성 상태 초기화</button></div>
 <div className="sandbox">SYNTHETIC ONLY · 2026-08-24 / 25는 실제 관찰 날짜가 아닙니다.</div>
 <article className="panel suite"><div className="panelhead"><div><h2>장애 대응 검증 매트릭스</h2><p className="muted">각 장애를 독립적으로 실행하고 복구 조건을 실제 계산 결과와 비교합니다.</p></div><button onClick={runSuite}>전체 장애 검증</button></div><div className="tablewrap"><table><thead><tr><th>장애 유형</th><th>오류 코드</th><th>보존값 / 행</th><th>복구값 / 행</th><th>변화량</th><th>판정</th></tr></thead><tbody>{failures.map(([key,label],i)=>{const r=results[i];return <tr key={key}><td>{label}</td><td><code>{r?.code??"—"}</code></td><td>{r?r.value+" pt / "+r.count:"—"}</td><td>{r?r.recovered+" pt / "+r.recoveredCount:"—"}</td><td>{r?r.delta+" pt":"—"}</td><td><span className={r?(r.pass?"pass":"fail"):"muted"}>{r?(r.pass?"PASS":"FAIL"):"미실행"}</span></td></tr>})}</tbody></table></div></article><article className="panel controls"><h2>01 정상 데이터 및 일별 저장</h2><div className="buttons"><button onClick={()=>run('NORMAL-D1-A')}>D1-A · 100 pt</button><button onClick={()=>run('NORMAL-D1-B')}>D1-B · 105 pt</button><button onClick={()=>run('NORMAL-D2')}>D2 · 120 pt</button></div><h2>02 실패 유형 재현</h2><p className="muted">각 버튼은 초기화 → D1-A → D1-B → 해당 장애를 독립적으로 재생합니다.</p><div className="buttons">{failures.map(([key,label])=><button className="secondary" key={key} onClick={()=>run(key,true)}>{label}</button>)}</div><h2>03 장애 복구</h2><button disabled={!baseline||state.status?.freshness!=='stale'} onClick={()=>run('RECOVER-D2')}>다시 시도 · RECOVER-D2</button><p className="muted">실패 후 105 pt / 1건 → 정상 복구 후 120 pt / 2건 / +15 pt</p></article>
 <Status status={state.status} retryAfter={state.last_run?.retry_after_seconds}/>
 <DataPanel synthetic reading={last} status={state.status} rows={state.daily_readings} comparison={state.last_comparison} raw={last?last:null} virtualNow={state.last_run?.virtual_now??null}/>
 <article className="panel"><h2>재생 증적</h2><p>실행 순서: {logs.join(' → ')||'미실행'}</p><p>합성 시계: {state.last_run?fmt(state.last_run.virtual_now):'—'}</p>{lastFixture&&<details><summary>실행한 fixture 원본과 계산된 상태</summary><div className="evidence"><pre>{JSON.stringify(lastFixture,null,2)}</pre><pre>{JSON.stringify(state,null,2)}</pre></div></details>}</article></>;
}
function App(){const [mode,setMode]=useState('live');return <div className="shell"><aside className="sidebar"><div className="brand"><span className="mark" aria-hidden="true">∿</span><div><strong>SignalWatch</strong><small>WEATHER MONITOR</small></div></div><div className="navlabel">MONITORING</div><nav aria-label="모니터링 모드"><button aria-pressed={mode==='live'} onClick={()=>setMode('live')}><span aria-hidden="true">◉</span><div>실제 모니터링<small>Live data overview</small></div></button><button aria-pressed={mode==='replay'} onClick={()=>setMode('replay')}><span aria-hidden="true">◇</span><div>장애 재현 테스트<small>Failure & recovery</small></div></button></nav><div className="sideinfo"><span className="dot"/> 공개 심사 환경<br/><small>Asia/Seoul · ALEPH T04</small></div></aside><div className="workspace"><header className="top"><div className="crumb">Monitoring <span>›</span> <strong>{mode==='live'?'Data overview':'Reliability lab'}</strong></div><span className="public">PUBLIC DASHBOARD · KST</span></header><main><div hidden={mode!=='live'}><Live/></div><div hidden={mode!=='replay'}><Replay/></div><footer>SignalWatch <span>·</span> ALEPH T04 <span>·</span> Asia/Seoul <span>·</span> <a href="/report.html">T05 공개 비교 보고서</a></footer></main></div></div>}
createRoot(document.getElementById('root')).render(<App/>);
