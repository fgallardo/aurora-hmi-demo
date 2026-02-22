// AURORA mock HMI — purely static demo data (no backend)
const TM = [
  ["TC_LINK_STATE", "ENA", "-", "G", "00:00:03"],
  ["TM_FLOW_RATE", "9.8", "kbps", "G", "00:00:02"],
  ["RF_UPLINK_PWR", "18.2", "dBm", "G", "00:00:01"],
  ["RF_DOWNLINK_EbN0", "9.6", "dB", "G", "00:00:02"],
  ["S/C_BUS_VOLT", "27.8", "V", "G", "00:00:01"],
  ["S/C_BUS_CURR", "1.62", "A", "G", "00:00:01"],
  ["SOLAR_ARRAY_PWR", "142.0", "W", "G", "00:00:02"],
  ["PAYLOAD_PWR", "46.5", "W", "G", "00:00:02"],
  ["BAT_SOC", "76", "%", "G", "00:00:01"],
  ["BAT_VOLT", "7.3", "V", "G", "00:00:01"],
  ["BAT_TEMP", "28.2", "°C", "G", "00:00:03"],
  ["ANT_AZ", "231.4", "deg", "G", "00:00:01"],
  ["ANT_EL", "44.2", "deg", "G", "00:00:01"],
];

const PID = [
  ["AC0B0001", "Perform Connection Test", "ASAP", "IMMEDIATE", "ESOC‑GS", "ANT‑GOTO A", "GO"],
  ["AC0B0002", "Enable Monitoring Service", "T+00:05", "00:00:30", "ESOC‑GS", "ANT‑TRACK", "GO"],
  ["AD0C5007", "Set NM Parameters", "T+00:10", "00:01:10", "ESOC‑GS", "ANT‑GOTO B", "ARMED"],
  ["YS0C0001", "EnA Monitoring Service", "T+00:12", "00:00:45", "Sval", "ANT‑TRACK", "GO"],
  ["AD0C5009", "Copy Memory Addr", "T+00:15", "00:00:20", "Sval", "N/A", "SUSP"],
];

function q(tag){ return document.querySelector(tag); }
function el(tag, cls){ const e=document.createElement(tag); if(cls) e.className=cls; return e; }

(function renderTables(){
  const tmBody = q("#tmRows");
  TM.forEach(([m,v,u,qual,upd])=>{
    const tr = el("tr");
    tr.innerHTML = `
      <td>${m}</td>
      <td>${v}</td>
      <td>${u}</td>
      <td><span class="${qual==='G'?'ok':(qual==='Y'?'warn':'bad')}">${qual}</span></td>
      <td>${upd}</td>`;
    tmBody.appendChild(tr);
  });

  const pidBody = q("#pidRows");
  PID.forEach(([pid,name,rel,exe,stn,goto,st])=>{
    const cls = st==="GO" ? "ok" : (st==="ARMED" ? "warn" : "bad");
    const tr = el("tr");
    tr.innerHTML = `
      <td>${pid}</td>
      <td>${name}</td>
      <td>${rel}</td>
      <td>${exe}</td>
      <td>${stn}</td>
      <td>${goto}</td>
      <td><span class="${cls}">${st}</span></td>`;
    pidBody.appendChild(tr);
  });
})();

function drawAxes(ctx, W, H){
  ctx.strokeStyle = "rgba(36,50,68,.9)";
  ctx.lineWidth = 1;
  for(let i=0;i<=5;i++){
    const y = 14 + i*(H-28)/5;
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(W-10, y);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(40, 10);
  ctx.lineTo(40, H-14);
  ctx.stroke();
}

function sparkSeries(n, base, amp, drift=0.0){
  let v=base;
  const a=[];
  for(let i=0;i<n;i++){
    v += (Math.random()-0.5)*amp + drift;
    a.push(v);
  }
  return a;
}

function drawLineChart(canvasId, seriesList, labels){
  const c = q(canvasId);
  const ctx = c.getContext("2d");
  const W = c.width, H = c.height;

  // Clear
  ctx.clearRect(0,0,W,H);

  // Background
  const grad = ctx.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,"rgba(18,24,33,.9)");
  grad.addColorStop(1,"rgba(8,12,18,.9)");
  ctx.fillStyle = grad;
  ctx.fillRect(0,0,W,H);

  drawAxes(ctx, W, H);

  // Compute min/max
  let min=Infinity, max=-Infinity;
  seriesList.forEach(s=>{
    s.data.forEach(v=>{ min=Math.min(min,v); max=Math.max(max,v); });
  });
  const pad = (max-min)*0.12 || 1;
  min -= pad; max += pad;

  function xy(i, v){
    const x = 40 + i*(W-55)/(labels.length-1);
    const y = (H-14) - (v-min)*(H-28)/(max-min);
    return [x,y];
  }

  // Draw each series (distinct alpha only — no hard-coded colors)
  seriesList.forEach((s, idx)=>{
    const alpha = 0.85 - idx*0.18;
    ctx.strokeStyle = `rgba(250,250,250,${alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    s.data.forEach((v,i)=>{
      const [x,y]=xy(i,v);
      if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    });
    ctx.stroke();

    // Fill under first series to look Grafana-ish
    if(idx===0){
      ctx.lineTo(W-10, H-14);
      ctx.lineTo(40, H-14);
      ctx.closePath();
      ctx.fillStyle = "rgba(255,255,255,.08)";
      ctx.fill();
    }
  });

  // Labels
  ctx.fillStyle = "rgba(215,221,230,.8)";
  ctx.font = "12px ui-monospace, Menlo, Consolas, monospace";
  ctx.fillText(seriesList[0].name, 52, 22);
  if(seriesList[1]) ctx.fillText(seriesList[1].name, 52, 40);

  // X tick labels (sparse)
  ctx.fillStyle = "rgba(139,155,179,.9)";
  const step = Math.max(1, Math.floor(labels.length/6));
  for(let i=0;i<labels.length;i+=step){
    const x = 40 + i*(W-55)/(labels.length-1);
    ctx.fillText(labels[i], x-10, H-6);
  }
}

(function renderCharts(){
  const n = 96; // 24h at 15-min
  const labels = Array.from({length:n}, (_,i)=>{
    const hh = Math.floor(i/4).toString().padStart(2,'0');
    const mm = ((i%4)*15).toString().padStart(2,'0');
    return `${hh}:${mm}`;
  });

  // Power consumption (W)
  const bus = sparkSeries(n, 120, 4, 0.02);
  const payload = sparkSeries(n, 45, 3, 0.01);
  // add a step event
  for(let i=40;i<55;i++) payload[i] += 10;
  drawLineChart("#pwrChart", [
    {name:"BUS_PWR_W", data:bus},
    {name:"PAYLOAD_PWR_W", data:payload},
  ], labels);

  // Battery levels (SOC, Temp)
  const soc = sparkSeries(n, 78, 0.6, -0.01);
  const temp = sparkSeries(n, 27.5, 0.25, 0.001);
  drawLineChart("#batChart", [
    {name:"BAT_SOC_%", data:soc},
    {name:"BAT_TEMP_C", data:temp},
  ], labels);

  // Forecast (SOC worst-case)
  const n2 = 48; // 24h at 30-min
  const labels2 = Array.from({length:n2}, (_,i)=>{
    const hh = Math.floor(i/2).toString().padStart(2,'0');
    const mm = ((i%2)*30).toString().padStart(2,'0');
    return `${hh}:${mm}`;
  });
  let fc = sparkSeries(n2, 68, 0.9, -0.25);
  // make it smoother downward
  for(let i=1;i<n2;i++) fc[i] = 0.7*fc[i] + 0.3*fc[i-1];
  drawLineChart("#fcChart", [
    {name:"BAT_SOC_WORST_%", data:fc},
  ], labels2);
})();
