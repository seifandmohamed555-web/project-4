// ========== SUPABASE CONFIG ==========
const SUPABASE_URL = 'https://mlemxfzxmjqiktgfksch.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1sZW14Znp4bWpxaWt0Z2Zrc2NoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc4ODQwMzAsImV4cCI6MjA5MzQ2MDAzMH0.6FOI5Yi5lKf0ZzvRe4pXSJOFhxxppIoKEFoZbR4nHYQ';
let supabaseClient = null;

if (SUPABASE_URL && SUPABASE_URL !== 'YOUR_SUPABASE_URL') {
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
}

// ========== HELPERS ==========
function vibrate(ms = 50) {
  if (navigator.vibrate) navigator.vibrate(ms);
}

// ========== PARTICLES ==========
(function createParticles() {
  const container = document.getElementById('bgParticles');
  if (!container) return;
  const colors = ['#00ff88', '#a855f7', '#3b82f6', '#f59e0b'];
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 6 + 2;
    p.style.cssText = `width:${size}px; height:${size}px; left:${Math.random()*100}%; background:${colors[Math.floor(Math.random()*colors.length)]}; animation-duration:${Math.random()*15+8}s; animation-delay:${Math.random()*10}s;`;
    container.appendChild(p);
  }
})();

// ========== MODAL HELPERS ==========
function openModal(id) {
  const m = document.getElementById(id);
  if (m) { m.classList.add('active'); document.body.style.overflow = 'hidden'; }
}
function closeModal(id) {
  const m = document.getElementById(id);
  if (m) { m.classList.remove('active'); document.body.style.overflow = ''; }
}

document.querySelectorAll('.modal-overlay').forEach(ov => {
  ov.addEventListener('click', e => {
    if (e.target === ov && ov.id !== 'nameModal') {
      closeModal(ov.id);
      if (ov.id === 'snakeModal' && window.stopSnake) window.stopSnake();
    }
  });
});

// ========== BUTTONS ==========
document.getElementById('openSnake').onclick = () => openModal('snakeModal');
document.getElementById('closeSnake').onclick = () => { if (window.stopSnake) window.stopSnake(); closeModal('snakeModal'); };
document.getElementById('openXO').onclick = () => openModal('xoModal');
document.getElementById('closeXO').onclick = () => closeModal('xoModal');

// ========== LEADERBOARD ==========
async function getLeaderboard() {
  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient.from('leaderboard').select('*').order('score', { ascending: false }).limit(10);
      if (!error) return data || [];
    } catch (e) {}
  }
  return JSON.parse(localStorage.getItem('gz_leaderboard') || '[]');
}

async function renderLeaderboard() {
  const data = await getLeaderboard();
  const body = document.getElementById('lbBody');
  if (!body) return;
  if (!data || data.length === 0) { body.innerHTML = '<div class="lb-empty">لا توجد نتائج.</div>'; return; }
  const medals = ['🥇', '🥈', '🥉'];
  body.innerHTML = data.slice(0, 10).map((e, i) => `<div class="lb-row"><span class="lb-rank">${medals[i] || (i + 1)}</span><span class="lb-name">${e.name}</span><span class="lb-score">${e.score}</span></div>`).join('');
  const bestVal = document.getElementById('snakeHighScore');
  if (bestVal && data[0]) bestVal.textContent = data[0].score;
}

// ========== SAVE SCORE ==========
window.showNameModal = function(score) {
  const saved = localStorage.getItem('gz_player_name');
  if (saved) { window.addToLeaderboard(saved, score, true); return; }
  const lbl = document.getElementById('nameModalScore');
  if (lbl) lbl.textContent = `نقاطك: ${score}`;
  openModal('nameModal');
};

document.getElementById('saveScoreBtn').onclick = async () => {
  const name = document.getElementById('playerNameInput').value.trim();
  const scoreText = document.getElementById('nameModalScore').textContent;
  const score = parseInt(scoreText.replace(/[^0-9]/g, '')) || 0;
  if (name.length < 2) return alert('أدخل اسماً صحيحاً');
  
  if (supabaseClient) {
    const { data: ex } = await supabaseClient.from('leaderboard').select('id,score').eq('name', name).maybeSingle();
    if (ex) {
      if (score > ex.score) await supabaseClient.from('leaderboard').update({ score }).eq('id', ex.id);
      else { alert('لديك نتيجة أفضل!'); return; }
    } else await supabaseClient.from('leaderboard').insert([{ name, score }]);
  } else {
    let d = JSON.parse(localStorage.getItem('gz_leaderboard') || '[]');
    let i = d.findIndex(x => x.name.toLowerCase() === name.toLowerCase());
    if (i !== -1) { if (score > d[i].score) d[i].score = score; else return; } else d.push({ name, score });
    d.sort((a,b) => b.score - a.score); localStorage.setItem('gz_leaderboard', JSON.stringify(d));
  }
  localStorage.setItem('gz_player_name', name);
  closeModal('nameModal');
  renderLeaderboard();
};

window.addToLeaderboard = async function(name, score, auto = false) {
  // Simple logic for auto-save from window
  let d = JSON.parse(localStorage.getItem('gz_leaderboard') || '[]'); // Fallback local
  await renderLeaderboard();
};

// ========== INIT ==========
renderLeaderboard();
