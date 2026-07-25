(function(){
  const LOVE_QUESTIONS = [
    { q: "Em có nhớ anh không?", options: ["Không nhớ mấy","Có, em nhớ anh", "Em nhớ anh nhiều", "Em cực kỳ nhớ anh 🥹"] },
    { q: "Hôm nay tâm trạng em thế nào?", options: ["Chán","Vui vẻ 😊", "Bình thường 😌", "Hơi mệt một chút 🥺"] },
    { q: "Anh đáng yêu cỡ nào với em?", options: ["Thấy bình thường", "Đáng yêu", "Siêu đáng yêu", "Đáng yêu nhất thế giới 🥰"] },
    { q: "Em có muốn ôm anh ngay bây giờ không?", options: ["Không","Có chứ", "Muốn lắm luôn", "Muốn ôm ngay lập tức"] },
    { q: "Nếu gặp anh lúc này, em sẽ làm gì?", options: ["Không làm gì","Đấm (bằng môi)", "Ôm thật chặt", "Hôn một cái 😳"] },
    { q: "Hôm nay em nghĩ về anh mấy lần?", options: ["Chưa nghĩ đến","Vài lần thôi", "Rất nhiều lần", "Nghĩ cả ngày luôn 💭"] },
    { q: "Em thấy tụi mình hợp nhau không?", options: ["Không","Có", "Rất hợp", "Hợp cực kỳ luôn"] }
  ];

  const root = document.getElementById('mainArea');
  const heartsLayer = document.getElementById('heartsLayer');
  const secretPaw = document.getElementById('secretPaw');
  let pawClicks = [];
  let currentState = null;

  async function fetchState(){
    const res = await fetch('/api/state');
    return res.json();
  }

  async function postJSON(url, payload){
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  }

  function catSVG(stage, sleepy){
    const eyesOpen = stage >= 2;
    const hasBow = stage >= 2;
    const hasBlush = stage >= 3;
    const hasSparkles = stage >= 3;
    const hasCrown = stage >= 4;
    const hasAura = stage >= 4;

    let eyes;
    if(sleepy){
      eyes = `
        <path d="M85,102 Q92,108 99,102" stroke="#4A3A45" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M121,102 Q128,108 135,102" stroke="#4A3A45" stroke-width="3" fill="none" stroke-linecap="round"/>
      `;
    } else if(eyesOpen){
      eyes = `
        <circle cx="92" cy="100" r="6.5" fill="#4A3A45"/>
        <circle cx="94.3" cy="97.5" r="1.8" fill="#fff"/>
        <circle cx="128" cy="100" r="6.5" fill="#4A3A45"/>
        <circle cx="130.3" cy="97.5" r="1.8" fill="#fff"/>
      `;
    } else {
      eyes = `
        <path d="M85,100 Q92,94 99,100" stroke="#4A3A45" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M121,100 Q128,94 135,100" stroke="#4A3A45" stroke-width="3" fill="none" stroke-linecap="round"/>
      `;
    }

    if(stage === 0){
      return `
      <svg viewBox="0 0 220 220" width="190" height="190">
        <ellipse cx="110" cy="130" rx="52" ry="62" fill="#FFF1D9" stroke="#F0C36D" stroke-width="3"/>
        <path d="M78,72 L92,40 L104,74 Z" fill="#F2A76B"/>
        <path d="M142,72 L128,40 L116,74 Z" fill="#F2A76B"/>
        <path d="M83,68 L92,50 L99,70 Z" fill="#F6C9DB"/>
        <path d="M137,68 L128,50 L121,70 Z" fill="#F6C9DB"/>
        <path d="M90,120 L100,132 L88,138 L102,150" stroke="#F0C36D" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="110" y="180" font-size="13" fill="#C99A55" text-anchor="middle" font-family="Quicksand, sans-serif" font-weight="600">chờ được yêu...</text>
      </svg>`;
    }

    const scale = stage === 1 ? 0.8 : 1;

    return `
    <svg viewBox="0 0 220 220" width="200" height="200">
      ${hasAura ? `<circle cx="110" cy="115" r="88" fill="url(#auraGrad)" opacity="0.55"/>
      <defs><radialGradient id="auraGrad"><stop offset="0%" stop-color="#FBD3A6"/><stop offset="100%" stop-color="#FBD3A6" stop-opacity="0"/></radialGradient></defs>` : ''}

      ${hasSparkles ? `
        <text x="35" y="60" font-size="16">✨</text>
        <text x="175" y="80" font-size="14">✨</text>
        <text x="45" y="170" font-size="13">✨</text>
      ` : ''}

      <g transform="translate(110 118) scale(${scale}) translate(-110 -118)">
        <path d="M150,165 Q185,160 178,120" stroke="#F2A76B" stroke-width="14" fill="none" stroke-linecap="round"/>
        <ellipse cx="110" cy="170" rx="46" ry="34" fill="#F2A76B"/>
        <ellipse cx="110" cy="178" rx="26" ry="16" fill="#FFE9D2"/>
        <path d="M72,78 L58,32 L98,66 Z" fill="#F2A76B"/>
        <path d="M148,78 L162,32 L122,66 Z" fill="#F2A76B"/>
        <path d="M75,72 L65,42 L92,64 Z" fill="#F6C9DB"/>
        <path d="M145,72 L155,42 L128,64 Z" fill="#F6C9DB"/>
        <circle cx="110" cy="105" r="55" fill="#F2A76B"/>
        <ellipse cx="110" cy="122" rx="26" ry="18" fill="#FFE9D2"/>
        <path d="M60,90 Q70,86 78,90" stroke="#DD8C4B" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M160,90 Q150,86 142,90" stroke="#DD8C4B" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M96,58 L110,72 L124,58" stroke="#DD8C4B" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        ${hasBlush ? `<ellipse cx="80" cy="112" rx="8" ry="5" fill="#F7B9C6" opacity="0.8"/><ellipse cx="140" cy="112" rx="8" ry="5" fill="#F7B9C6" opacity="0.8"/>` : ''}
        ${eyes}
        <path d="M105,113 L115,113 L110,119 Z" fill="#E17FA6"/>
        <path d="M110,119 Q110,124 104,126 M110,119 Q110,124 116,126" stroke="#4A3A45" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <path d="M55,108 L80,111 M55,118 L80,116" stroke="#DD8C4B" stroke-width="2" stroke-linecap="round"/>
        <path d="M165,108 L140,111 M165,118 L140,116" stroke="#DD8C4B" stroke-width="2" stroke-linecap="round"/>
        <ellipse cx="88" cy="196" rx="12" ry="9" fill="#F2A76B"/>
        <ellipse cx="132" cy="196" rx="12" ry="9" fill="#F2A76B"/>
        ${hasBow ? `<path d="M110,150 L98,142 L98,158 Z" fill="#E17FA6"/><path d="M110,150 L122,142 L122,158 Z" fill="#E17FA6"/><circle cx="110" cy="150" r="4.5" fill="#D65C7A"/>` : ''}
        ${hasCrown ? `<path d="M90,54 L96,38 L104,50 L110,34 L116,50 L124,38 L130,54 Z" fill="#EFB94F" stroke="#D9A23B" stroke-width="1.5" stroke-linejoin="round"/>` : ''}
      </g>
    </svg>`;
  }

  function render(s){
    currentState = s;

    if(s.proposalAnswer === 'yes'){
      renderThankYouScreen();
      return;
    }

    const stage = s.stage;
    const sleepy = s.sleepy;
    const isMax = s.nextThreshold === null;
    const prevThreshold = stage === 0 ? 0 : [3,8,16,31][stage-1];
    const nextThreshold = s.nextThreshold;
    const progressPct = isMax ? 100 : Math.min(100, Math.round(((s.totalFeeds - prevThreshold) / (nextThreshold - prevThreshold)) * 100));
    const remain = isMax ? 0 : (nextThreshold - s.totalFeeds);
    const noFeedsLeft = s.remainingToday <= 0;

    root.innerHTML = `
      <div class="card">
        ${s.relationshipName ? `<div class="relationship-badge">💕 ${escapeHtml(s.relationshipName)} của Việt Anh</div>` : ''}
        <div class="stage-label">${s.stageName}</div>
        <div class="sub-label">${sleepy ? 'Đã lâu chưa được yêu thương, mèo đang thiu thiu ngủ...' : s.stageSub}</div>
        <div class="cat-stage-wrap">
          ${catSVG(stage, sleepy)}
          ${sleepy ? '<div class="sleepy-badge">💤</div>' : ''}
        </div>
        <div class="progress-wrap">
          <div class="progress-track"><div class="progress-fill" style="width:${progressPct}%"></div></div>
          <div class="progress-text">${isMax ? 'Mèo đã lớn hết cỡ, ngập tràn yêu thương 💛' : `Còn ${remain} lần yêu thương nữa để mèo lớn thêm`}</div>
        </div>
        <div class="stats-row">
          <div class="stat-pill">💗 ${s.totalFeeds} lần yêu thương</div>
          <div class="stat-pill stat-pill-alt">🍽️ Còn ${s.remainingToday}/${s.dailyLimit} lượt hôm nay</div>
        </div>
        <div class="actions">
          ${noFeedsLeft ? `
            <div class="limit-notice">Hôm nay hết lượt cho ăn rồi, mai quay lại nhé 💛</div>
          ` : `
            <button class="btn-primary" id="btnFeedLove">Cho ăn tình yêu 💗</button>
            <button class="btn-secondary" id="btnFeedMsg">Gửi lời nhắn cho anh 💌</button>
          `}
        </div>
      </div>
    `;
    if(!noFeedsLeft){
      document.getElementById('btnFeedLove').onclick = openLoveModal;
      document.getElementById('btnFeedMsg').onclick = openMsgModal;
    }

    if(s.showProposal){
      openProposalModal();
    }
  }

  function renderLoading(){
    root.innerHTML = `
      <div class="card">
        <div class="loading-wrap">
          <div class="spin"></div>
          <div>Đang đánh thức mèo...</div>
        </div>
      </div>
    `;
  }

  function escapeHtml(str){
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function openModal(innerHTML, opts){
    opts = opts || {};
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `<div class="modal-box">${innerHTML}</div>`;
    if(!opts.persistent){
      overlay.addEventListener('click', (e) => { if(e.target === overlay) overlay.remove(); });
    }
    document.body.appendChild(overlay);
    return overlay;
  }

  // Khoá tất cả nút trong modal ngay lập tức (đồng bộ, trước khi gửi request),
  // để tránh bấm 2 lần liên tiếp tạo ra 2 lượt gửi trong lúc đang chờ phản hồi.
  function lockButtons(overlay){
    overlay.querySelectorAll('button').forEach(b => {
      b.disabled = true;
      b.style.opacity = '0.55';
      b.style.pointerEvents = 'none';
    });
  }

  // ---------- Bước hỏi danh xưng lần đầu ----------
  function openRelationshipModal(){
    const overlay = openModal(`
      <div class="modal-title">Chào em 👋</div>
      <div class="modal-sub">Trước khi bắt đầu, cho anh hỏi: em là gì của Việt Anh?</div>
      <input type="text" id="relName" placeholder="VD: bạn gái, người yêu, vợ tương lai..." maxlength="60"/>
      <div class="error-text" id="relError"></div>
      <button class="btn-primary" id="saveRelName" style="width:100%">Xác nhận</button>
    `, { persistent: true });

    const submit = async () => {
      const val = overlay.querySelector('#relName').value.trim();
      const err = overlay.querySelector('#relError');
      if(!val){
        err.textContent = 'Em điền câu trả lời nhé 🥺';
        return;
      }
      lockButtons(overlay);
      const { ok, data } = await postJSON('/api/relationship-name', { name: val });
      if(!ok){
        overlay.querySelectorAll('button').forEach(b => { b.disabled = false; b.style.opacity = '1'; b.style.pointerEvents = 'auto'; });
        err.textContent = 'Có lỗi xảy ra, thử lại nhé';
        return;
      }
      overlay.remove();
      init();
    };
    overlay.querySelector('#saveRelName').onclick = submit;
    overlay.querySelector('#relName').addEventListener('keydown', (e) => { if(e.key === 'Enter') submit(); });
  }

  // ---------- Cho ăn tình yêu ----------
  function openLoveModal(){
    const pick = LOVE_QUESTIONS[Math.floor(Math.random() * LOVE_QUESTIONS.length)];
    const overlay = openModal(`
      <div class="modal-title">${pick.q}</div>
      <div class="modal-sub">Chọn 1 đáp án nè</div>
      <div class="level-options">
        ${pick.options.map((opt, i) => `<button class="level-btn" data-idx="${i}">${opt}</button>`).join('')}
      </div>
      <button class="btn-ghost" id="cancelLove">Để sau</button>
    `);
    overlay.querySelectorAll('.level-btn').forEach(btn => {
      btn.onclick = async () => {
        lockButtons(overlay);
        const prevStage = currentState ? currentState.stage : null;
        const label = pick.options[btn.dataset.idx];
        const { ok, status, data } = await postJSON('/api/feed', {
          type: 'love',
          question: pick.q,
          level: 'opt' + btn.dataset.idx,
          levelLabel: label
        });
        overlay.remove();
        if(!ok){
          if(status === 429){
            showToast(data.message || 'Hôm nay hết lượt rồi 💛');
            refresh();
          } else {
            showToast('Có lỗi xảy ra, thử lại nhé');
          }
          return;
        }
        spawnHearts();
        showToast('Đã gửi cho anh rồi nè 💌 Cảm ơn em!');
        refreshAndCelebrateIfLeveledUp(prevStage);
      };
    });
    overlay.querySelector('#cancelLove').onclick = () => overlay.remove();
  }

  function openMsgModal(){
    const overlay = openModal(`
      <div class="modal-title">Gửi lời nhắn cho anh</div>
      <div class="modal-sub">Viết vài dòng bất kỳ nhé</div>
      <textarea id="msgInput" placeholder="Hôm nay em..."></textarea>
      <div class="error-text" id="msgError"></div>
      <button class="btn-primary" id="sendMsg" style="width:100%">Gửi 💌</button>
    `);
    overlay.querySelector('#sendMsg').onclick = async () => {
      const val = overlay.querySelector('#msgInput').value.trim();
      if(!val){
        overlay.querySelector('#msgError').textContent = 'Em viết gì đó cho anh nhé 🥺';
        return;
      }
      lockButtons(overlay);
      const prevStage = currentState ? currentState.stage : null;
      const { ok, status, data } = await postJSON('/api/feed', { type: 'message', text: val });
      overlay.remove();
      if(!ok){
        if(status === 429){
          showToast(data.message || 'Hôm nay hết lượt rồi 💛');
          refresh();
        } else {
          showToast('Có lỗi xảy ra, thử lại nhé');
        }
        return;
      }
      spawnHearts();
      showToast('Lời nhắn đã đến với anh rồi 💌 Cảm ơn em!');
      refreshAndCelebrateIfLeveledUp(prevStage);
    };
  }

  // ---------- Màn tỏ tình khi đạt giai đoạn cuối ----------
  function openProposalModal(){
    if(document.querySelector('.proposal-overlay')) return;

    let thinkingClicks = 0;
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay proposal-overlay';
    overlay.innerHTML = `
      <div class="modal-box proposal-box">
        <div class="proposal-emoji">🎉😻💍</div>
        <div class="modal-title">Chúc mừng! Mèo đã lớn hết cỡ rồi</div>
        <div class="modal-sub proposal-question">Em có đồng ý làm bạn gái của anh không?</div>
        <div class="proposal-actions">
          <button class="btn-primary proposal-yes" id="proposalYes">Có 🥰</button>
          <button class="btn-secondary proposal-thinking" id="proposalThinking">Em đang suy nghĩ</button>
        </div>
      </div>
    `;
    // Không cho tắt bằng cách bấm ra ngoài — không có lựa chọn "để sau".
    document.body.appendChild(overlay);

    const yesBtn = overlay.querySelector('#proposalYes');
    const thinkingBtn = overlay.querySelector('#proposalThinking');

    thinkingBtn.onclick = () => {
      thinkingClicks++;
      const growScale = 1 + thinkingClicks * 0.22;
      const shrinkScale = Math.max(0.35, 1 - thinkingClicks * 0.22);
      yesBtn.style.transform = `scale(${growScale})`;
      thinkingBtn.style.transform = `scale(${shrinkScale})`;
      if(thinkingClicks >= 3){
        thinkingBtn.classList.add('fading-out');
        setTimeout(() => thinkingBtn.remove(), 350);
      }
    };

    yesBtn.onclick = async () => {
      if(yesBtn.dataset.locked === '1') return;
      yesBtn.dataset.locked = '1';
      thinkingBtn.disabled = true;
      thinkingBtn.style.pointerEvents = 'none';
      await postJSON('/api/proposal', { answer: 'yes' });
      overlay.remove();
      renderThankYouScreen();
    };
  }

  let ambientHeartsInterval = null;

  function renderThankYouScreen(){
    if(ambientHeartsInterval){
      clearInterval(ambientHeartsInterval);
      ambientHeartsInterval = null;
    }
    root.innerHTML = `
      <div class="card thankyou-card">
        <div class="thankyou-emoji">💖🥰💖</div>
        <div class="stage-label">Cảm ơn em đã đồng ý làm người yêu anh</div>
        <div class="sub-label thankyou-text">Anh hứa sẽ luôn yêu em đến khi em không còn cần anh nữa.</div>
      </div>
    `;
    const spawnAmbientHeart = () => {
      const emojis = ['💖','💗','💕','💛','🥰'];
      const h = document.createElement('div');
      h.className = 'ambient-heart';
      h.textContent = emojis[Math.floor(Math.random()*emojis.length)];
      h.style.left = Math.random()*100 + '%';
      h.style.animationDuration = (3 + Math.random()*2.5) + 's';
      h.style.fontSize = (16 + Math.random()*16) + 'px';
      heartsLayer.appendChild(h);
      setTimeout(() => h.remove(), 6000);
    };
    for(let i=0;i<10;i++) setTimeout(spawnAmbientHeart, i*150);
    ambientHeartsInterval = setInterval(spawnAmbientHeart, 500);
  }

  function spawnHearts(){
    const emojis = ['💗','💛','✨','💕'];
    for(let i=0;i<6;i++){
      const h = document.createElement('div');
      h.className = 'flying-heart';
      h.textContent = emojis[Math.floor(Math.random()*emojis.length)];
      h.style.left = (45 + Math.random()*20) + '%';
      h.style.bottom = '30%';
      h.style.animationDelay = (i*0.08) + 's';
      heartsLayer.appendChild(h);
      setTimeout(() => h.remove(), 2000);
    }
  }

  function showToast(msg){
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2400);
  }

  async function refresh(){
    const s = await fetchState();
    render(s);
    return s;
  }

  async function refreshAndCelebrateIfLeveledUp(prevStage){
    const s = await refresh();
    if(typeof prevStage === 'number' && s.stage > prevStage && !s.showProposal){
      celebrateLevelUp(s.stage, s.stageName);
    }
  }

  function celebrateLevelUp(stage, stageName){
    spawnConfetti();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay levelup-overlay';
    overlay.innerHTML = `
      <div class="modal-box levelup-box">
        <div class="levelup-emoji">🎉🐾🎉</div>
        <div class="modal-title">Mèo lên cấp rồi!</div>
        <div class="modal-sub levelup-name">${escapeHtml(stageName)}</div>
        <button class="btn-primary" id="closeLevelUp" style="width:100%">Tuyệt vời! 💛</button>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', (e) => { if(e.target === overlay) overlay.remove(); });
    overlay.querySelector('#closeLevelUp').onclick = () => overlay.remove();
    setTimeout(() => { if(overlay.isConnected) overlay.remove(); }, 4500);
  }

  function spawnConfetti(){
    const emojis = ['🎉','✨','🎊','💛','💗','⭐'];
    for(let i=0;i<22;i++){
      const c = document.createElement('div');
      c.className = 'confetti-piece';
      c.textContent = emojis[Math.floor(Math.random()*emojis.length)];
      c.style.left = Math.random()*100 + '%';
      c.style.animationDelay = (Math.random()*0.4) + 's';
      c.style.animationDuration = (1.6 + Math.random()*0.8) + 's';
      c.style.fontSize = (16 + Math.random()*12) + 'px';
      heartsLayer.appendChild(c);
      setTimeout(() => c.remove(), 2600);
    }
  }

  secretPaw.addEventListener('click', () => {
    const now = Date.now();
    pawClicks = pawClicks.filter(t => now - t < 2200);
    pawClicks.push(now);
    if(pawClicks.length >= 5){
      pawClicks = [];
      window.location.href = '/owner';
    }
  });

  async function init(){
    renderLoading();
    const s = await fetchState();
    if(!s.relationshipName){
      root.innerHTML = '';
      openRelationshipModal();
      return;
    }
    render(s);
  }

  // ---------- Hiệu ứng "ripple" khi bấm bất kỳ nút nào ----------
  function createRipple(btn, clientX, clientY){
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.6;
    const x = (clientX ?? (rect.left + rect.width / 2)) - rect.left - size / 2;
    const y = (clientY ?? (rect.top + rect.height / 2)) - rect.top - size / 2;
    const ripple = document.createElement('span');
    ripple.className = 'btn-ripple';
    ripple.style.width = size + 'px';
    ripple.style.height = size + 'px';
    ripple.style.left = x + 'px';
    ripple.style.top = y + 'px';
    btn.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
    setTimeout(() => { if(ripple.isConnected) ripple.remove(); }, 700);
  }

  document.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('button');
    if(!btn || btn.disabled) return;
    createRipple(btn, e.clientX, e.clientY);
  });

  init();
})();