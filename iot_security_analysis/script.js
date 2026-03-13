// script.js
(async function(){
  const statusText = document.getElementById('statusText');
  const messageBox = document.getElementById('messageBox');
  const rawDataPre = document.getElementById('rawData');
  const avgDevicesEl = document.getElementById('avgDevices');
  const avgAttacksEl = document.getElementById('avgAttacks');
  const corrValEl = document.getElementById('corrVal');

  function showMessage(text, isError = false){
    messageBox.classList.remove('hidden');
    messageBox.textContent = text;
    if(isError) messageBox.style.background = '#3b1f1f';
    console.warn('USER MESSAGE:', text);
  }

  // fallback dataset in case fetch fails
  const fallback = [
    {"year":2023,"devices":20,"attacks":8},
    {"year":2024,"devices":21,"attacks":10},
    {"year":2025,"devices":22,"attacks":29}
  ];

  //fetch data.json
  let data;
  try {
    const resp = await fetch('data.json', {cache: "no-store"});
    if(!resp.ok) throw new Error(`HTTP ${resp.status} ${resp.statusText}`);
    data = await resp.json();
  } catch (err) {
    console.error('Failed to load data.json (fetch). Using fallback data. Error:', err);
    showMessage(`Could not load data.json from server (error: ${err.message}). Using fallback example data.`, true);
    statusText.textContent = 'Loaded fallback dataset (data.json fetch failed).';
    data = fallback;
  }

  rawDataPre.textContent = JSON.stringify(data, null, 2);

  // Basic validation
  if(!Array.isArray(data) || data.length === 0) {
    showMessage('Data is empty or not an array. Cannot draw chart.', true);
    console.error('Data validation failed:', data);
    return;
  }

  // compute simple stats
  const devices = data.map(d => Number(d.devices));
  const attacks = data.map(d => Number(d.attacks));
  const avg = arr => (arr.reduce((s,x)=>s+(isNaN(x)?0:x),0)/arr.length).toFixed(2);

  avgDevicesEl.textContent = avg(devices);
  avgAttacksEl.textContent = avg(attacks);

  // Pearson correlation function
  function pearson(x, y){
    const n = x.length;
    const mx = x.reduce((a,b)=>a+b,0)/n;
    const my = y.reduce((a,b)=>a+b,0)/n;
    let num = 0, denx = 0, deny = 0;
    for(let i=0;i<n;i++){
      const dx = x[i]-mx, dy = y[i]-my;
      num += dx*dy; denx += dx*dx; deny += dy*dy;
    }
    const denom = Math.sqrt(denx*deny);
    if(denom === 0) return 0;
    return (num/denom);
  }

  const r = pearson(devices, attacks);
  corrValEl.textContent = isNaN(r) ? '—' : r.toFixed(2);

  // Check Chart.js availability
  if(typeof Chart === 'undefined'){
    const msg = 'Chart.js is not loaded (Chart is undefined). The page expects Chart.js via CDN. ' +
                'Open the console to see if the CDN request failed. I can provide a local chart bundle if your host blocks CDNs.';
    showMessage(msg, true);
    console.error(msg);
    return;
  }

  //chart
  try {
    const ctx = document.getElementById('iotChart').getContext('2d');
    const labels = data.map(d => d.year);
    const datasetDevices = data.map(d => Number(d.devices));
    const datasetAttacks = data.map(d => Number(d.attacks));

    function resizeCanvas() {
      const canvas = document.getElementById('iotChart');
      canvas.width = Math.min(1200, Math.max(600, document.querySelector('.chart-container').clientWidth));
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Avg connected devices',
            data: datasetDevices,
            yAxisID: 'y-devices',
            tension: 0.25,
            borderWidth: 3,
            backgroundColor: 'rgba(79,70,229,0.06)',
            borderColor: 'rgba(79,70,229,0.95)',
            pointRadius: 5,
          },
          {
            label: 'Avg attacks / day',
            data: datasetAttacks,
            yAxisID: 'y-attacks',
            tension: 0.25,
            borderWidth: 3,
            backgroundColor: 'rgba(220,38,38,0.06)',
            borderColor: 'rgba(220,38,38,0.95)',
            pointRadius: 5,
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { color: '#dbeafe' } },
          tooltip: { mode: 'index', intersect: false }
        },
        scales: {
          'y-devices': {
            type: 'linear',
            position: 'left',
            beginAtZero: true,
            ticks: { color: '#dbeafe' },
            title: { display: true, text: 'Connected devices', color: '#dbeafe' }
          },
          'y-attacks': {
            type: 'linear',
            position: 'right',
            beginAtZero: true,
            grid: { drawOnChartArea: false },
            ticks: { color: '#ffd6d6' },
            title: { display: true, text: 'Attacks / day', color: '#ffd6d6' }
          },
          x: {
            ticks: { color: '#cfe8ff' }
          }
        }
      }
    });

    messageBox.classList.add('hidden');
  } catch (err){
    console.error('Error creating chart:', err);
    showMessage(`Error drawing the chart: ${err.message}`, true);
  }
})();