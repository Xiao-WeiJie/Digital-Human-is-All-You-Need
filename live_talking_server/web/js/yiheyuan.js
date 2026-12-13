/*PAGE ROUTING*/
const CHART_PAGES = new Set();
const COMPANION_CHAT_SERVER_PATH = '/batch_video.html?v=20260415-home-entry';
let hardwareAlertTimer = null;

function openCompanionChat() {
  window.location.assign(COMPANION_CHAT_SERVER_PATH);
}

function showPage(name) {
  document.querySelectorAll('.page').forEach(p => {
    p.classList.remove('active');
    p.scrollTop = 0;
  });
  
  // 动态更新导航栏
  updateNavbar(name);

  const page = document.getElementById('page-' + name);
  if (page) {
    page.classList.add('active');
  }

  // 每次切换到图表页面时都重新初始化，因为页面内容可能被重建
  if (name === 'report') { requestAnimationFrame(initReportCharts); }
  if (name === 'profile') { requestAnimationFrame(initRadar); }

  if (name === 'hardware') {
    requestAnimationFrame(scheduleHardwareAlert);
  } else {
    clearHardwareAlertTimer();
  }

  if (name === 'chat') {
    selectDigitalHuman('female');
  }
}

function openHardwareAlertModal(message) {
  const modal = document.getElementById('hardwareAlertModal');
  const button = document.getElementById('fall-alert-button');
  const cameraStatus = document.querySelector('#page-hardware .cam-status-text');
  if (cameraStatus) {
    cameraStatus.innerHTML = '<span class="cam-ok-dot"></span>⚠️ 检测到用户在走廊摔倒';
  }
  if (button) button.classList.add('pulse');
  if (!modal) {
    alert(message);
    return;
  }
  modal.querySelector('.modal-title').textContent = message;
  modal.classList.add('open');
}

function closeHardwareAlertModal() {
  const button = document.getElementById('fall-alert-button');
  if (button) button.classList.remove('pulse');
  const cameraStatus = document.querySelector('#page-hardware .cam-status-text');
  if (cameraStatus) {
    cameraStatus.innerHTML = '<span class="cam-ok-dot"></span>AI 检测已就绪 · 当前未发现异常';
  }
  const modal = document.getElementById('hardwareAlertModal');
  if (!modal) return;
  modal.classList.remove('open');
}

function scheduleHardwareAlert() {
  clearHardwareAlertTimer();
  const button = document.getElementById('fall-alert-button');
  if (!button) return;
  button.classList.remove('pulse');
  hardwareAlertTimer = setTimeout(() => {
    openHardwareAlertModal('检测到用户在走廊摔倒');
  }, 2000);
}

function clearHardwareAlertTimer() {
  if (hardwareAlertTimer) {
    clearTimeout(hardwareAlertTimer);
    hardwareAlertTimer = null;
  }
}

function updateNavbar(currentPage) {
  const navLinks = document.querySelector('.nav-links');
  
  // 清除现有导航按钮
  navLinks.innerHTML = '';
  
  const appendNavButton = (id, text, onClick) => {
    const button = document.createElement('button');
    button.id = id;
    button.onclick = onClick;
    button.textContent = text;
    navLinks.appendChild(button);
    return button;
  };

  // 非首页时额外显示“首页”，登录入口始终保留在右上角
  if (currentPage !== 'home') {
    appendNavButton('nav-home', '首页', () => showPage('home'));
  }
  
  // 添加简介按钮
  appendNavButton('nav-brief', '📰 简讯', scrollToBrief);
  
  // 非首页时添加额外按钮
  if (currentPage !== 'home') {
    // 添加数字人按钮
    const dhButton = document.createElement('button');
    dhButton.onclick = openCompanionChat;
    dhButton.innerHTML = '🤖 数字人';
    navLinks.appendChild(dhButton);

    const messageButton = document.createElement('button');
    messageButton.onclick = () => showPage('message');
    messageButton.id = 'nav-message';
    messageButton.innerHTML = '📝 留言';
    if (currentPage === 'message') {
      messageButton.classList.add('active');
    }
    navLinks.appendChild(messageButton);
    
    // 添加健康守护按钮
    const healthButton = document.createElement('button');
    healthButton.onclick = () => showPage('hardware');
    healthButton.id = 'nav-hardware';
    healthButton.innerHTML = '🏥 健康守护';
    if (currentPage === 'hardware') {
      healthButton.classList.add('active');
    }
    navLinks.appendChild(healthButton);
    
    // 添加情绪报告按钮
    const reportButton = document.createElement('button');
    reportButton.onclick = () => showPage('report');
    reportButton.id = 'nav-report';
    reportButton.innerHTML = '📊 情绪报告';
    if (currentPage === 'report') {
      reportButton.classList.add('active');
    }
    navLinks.appendChild(reportButton);
    
    // 添加个人中心按钮
    const profileButton = document.createElement('button');
    profileButton.onclick = () => showPage('profile');
    profileButton.id = 'nav-profile';
    profileButton.innerHTML = '👤 个人中心';
    if (currentPage === 'profile') {
      profileButton.classList.add('active');
    }
    navLinks.appendChild(profileButton);
  }

  appendNavButton('nav-login', '登录', openLoginModal);
}

/*CHAT*/
const aiReplies = [
  '我理解你的感受，可以继续告诉我更多。',
  '辛苦了，我们一步一步来，我会陪着你。',
  '你已经做得很好了，先别着急。',
  '如果你愿意，我可以帮你把事情梳理清楚。',
  '先深呼吸一下，我们慢慢来。'
];
let aiIdx = 0;

function sendMsg() {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return;
  appendMsg('user', text);
  input.value = '';
  showTyping();
  setTimeout(() => {
    removeTyping();
    appendMsg('ai', aiReplies[aiIdx++ % aiReplies.length]);
  }, 1200);
}

function sendChip(el) {
  appendMsg('user', el.textContent.trim());
  showTyping();
  setTimeout(() => {
    removeTyping();
    appendMsg('ai', aiReplies[aiIdx++ % aiReplies.length]);
  }, 1200);
}

function appendMsg(role, text) {
  const msgs = document.getElementById('chatMsgs');
  const div = document.createElement('div');
  div.className = 'msg ' + role;
  div.innerHTML = role === 'ai'
    ? `<div class="msg-avatar ai">馃</div><div class="msg-bubble">${text}</div>`
    : `<div class="msg-avatar user-av">馃懁</div><div class="msg-bubble">${text}</div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function showTyping() {
  const msgs = document.getElementById('chatMsgs');
  const div = document.createElement('div');
  div.className = 'msg ai'; div.id = 'typingRow';
  div.innerHTML = `<div class="msg-avatar ai">馃</div><div class="msg-bubble typing-indicator"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}
function removeTyping() {
  const t = document.getElementById('typingRow');
  if (t) t.remove();
}

let micOn = false;
function toggleMic() {
  micOn = !micOn;
  document.getElementById('micBtn').classList.toggle('recording', micOn);
  document.getElementById('micStatus').textContent = micOn ? '录音中…' : '待机中';
}

function addHistory() {
  const list = document.getElementById('historyList');
  const div = document.createElement('div');
  div.className = 'hist-item';
  div.onclick = function(){ selectHist(this); };
  div.innerHTML = `<div class="hist-name">新的对话</div><div class="hist-meta"><span class="hist-time">刚刚</span><span class="hist-emo" style="background:rgba(122,158,135,.12);color:var(--sage)">开始</span></div>`;
  list.prepend(div);
  selectHist(div);
}

function selectHist(el) {
  document.querySelectorAll('.hist-item').forEach(i => i.classList.remove('active'));
  el.classList.add('active');
}

/*EMOTION MODAL*/
let modalRadarInst;
function openModal() {
  if (typeof Chart === 'undefined') {
    alert('当前未加载 Chart.js，情绪图表暂不可用。请联网后刷新页面再试。');
    return;
  }
  document.getElementById('emoModal').classList.add('open');
  if (!modalRadarInst) {
    const ctx = document.getElementById('modalRadar').getContext('2d');
    modalRadarInst = new Chart(ctx, {
      type: 'radar',
      data: {
        labels: ['愉悦','平静','活力','专注','安全','满足','放松'],
        datasets: [{
          data: [72,58,44,65,80,55,68],
          backgroundColor: 'rgba(196,113,74,.15)',
          borderColor: '#c4714a',
          pointBackgroundColor: '#c4714a',
          borderWidth: 2,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: true,
        scales: { r: { suggestedMin: 0, suggestedMax: 100, grid:{ color:'rgba(0,0,0,.06)' }, ticks:{ display:false }, pointLabels:{ font:{ size:11 }, color:'#6b5b52' } } },
        plugins: { legend:{ display:false } }
      }
    });
  }
}
function closeModal() {
  document.getElementById('emoModal').classList.remove('open');
}

/*AGENT*/
const AGENT_API_BASE = 'http://localhost:3010';
const AGENT_DEMO_PROMPT = '请帮我订 2026-05-01 10:00 从北京到上海的高铁二等座';
const AGENT_STATUS_LABELS = {
  draft: '草稿',
  parsing_intent: '解析意图中',
  awaiting_slot_clarification: '待补充信息',
  awaiting_intent_confirmation: '待确认意图',
  queued: '排队中',
  searching: '查票中',
  search_results_ready: '候选车次就绪',
  awaiting_candidate_confirmation: '待确认车次',
  login_required: '需要登录',
  awaiting_human_verification: '待扫码/验证',
  selecting_train: '选座中',
  awaiting_final_submit_confirmation: '待最终提交',
  submitting_order: '提交订单中',
  awaiting_payment: '待支付',
  completed: '已完成',
  failed: '失败',
  cancelled: '已取消',
  expired: '已过期'
};
const AGENT_TERMINAL_STATUSES = new Set(['completed', 'failed', 'cancelled', 'expired']);
const AGENT_ACTIONABLE_STATUSES = new Set([
  'awaiting_slot_clarification',
  'awaiting_intent_confirmation',
  'search_results_ready',
  'awaiting_candidate_confirmation',
  'awaiting_human_verification',
  'awaiting_final_submit_confirmation',
  'awaiting_payment'
]);

let activeAgentSession = null;
let activeAgentHistoryTaskId = 'weather-commute';

const AGENT_HISTORY_TASKS = [
  {
    id: 'weather-commute',
    title: '查询明天天气并提醒出行',
    time: '今天 14:20',
    statusText: '进行中',
    statusClass: 'status-run',
    icon: '🌤'
  },
  {
    id: 'takeout-tonight',
    title: '帮我订今晚的外卖',
    time: '今天 12:05',
    statusText: '已完成',
    statusClass: 'status-done',
    icon: '🍱'
  },
  {
    id: 'clinic-friday',
    title: '预约周五的社区医院',
    time: '昨天',
    statusText: '已完成',
    statusClass: 'status-done',
    icon: '🏥',
    summary: '已预约周五上午 10:00 社区医院全科门诊，并同步写入就诊提醒。'
  },
  {
    id: 'holiday-message',
    title: '发送节日问候给家人',
    time: '3 天前',
    statusText: '已完成',
    statusClass: 'status-done',
    icon: '💌',
    summary: '已通过家庭群发送节日问候与合照，家人已回复“收到，节日快乐”。'
  },
  {
    id: 'bank-bill',
    title: '查看银行账单',
    time: '4 天前',
    statusText: '已完成',
    statusClass: 'status-done',
    icon: '💳',
    summary: '已打开银行 App 并生成本月账单摘要，提醒本周餐饮支出偏高。'
  }
];

function getAgentTaskMeta(taskId) {
  return AGENT_HISTORY_TASKS.find(task => task.id === taskId) || AGENT_HISTORY_TASKS[0];
}

function getAgentTaskListMarkup() {
  return AGENT_HISTORY_TASKS.map(task => `
      <div class="task-item ${task.id === activeAgentHistoryTaskId ? 'active' : ''}" onclick="openAgentHistoryTask('${task.id}')">
        <div class="task-name">${escapeHtml(task.title)}</div>
        <div class="task-meta"><span class="task-time">${escapeHtml(task.time)}</span><span class="task-status ${escapeHtml(task.statusClass)}">${escapeHtml(task.statusText)}</span></div>
      </div>
    `).join('');
}

function getAgentWeatherHistoryMarkup() {
  return `
      <div class="exec-card">
        <div class="exec-card-head">
          <span class="exec-task-name">🌤 查询明天天气并提醒出行</span>
          <span class="exec-badge status-run">进行中</span>
        </div>
        <div class="exec-steps">
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">解析任务意图</div>
              <div class="step-desc">识别为“天气查询 + 出行提醒”，并定位天气与日历相关能力。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">打开天气服务</div>
              <div class="step-desc">已获取明日天气：小雨，14℃ ~ 20℃，适合提前准备雨具。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-run">…</div>
            <div class="step-body">
              <div class="step-name">生成出行建议</div>
              <div class="step-desc">正在整理穿衣建议与日程提醒内容。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-pending">4</div>
            <div class="step-body">
              <div class="step-name">写入提醒事项</div>
              <div class="step-desc">完成建议生成后，将自动为你创建出行提醒。</div>
            </div>
          </div>
        </div>
        <div class="log-area">
          <div class="log-line"><span class="log-time">14:20:06</span><span class="log-badge log-run">[RUN]</span><span class="log-text">正在生成出行建议…</span></div>
        </div>
      </div>
      <div class="exec-card" style="opacity:.72;cursor:pointer" onclick="openAgentHistoryTask('takeout-tonight')">
        <div class="exec-card-head">
          <span class="exec-task-name">✅ 帮我订今晚的外卖</span>
          <span class="exec-badge status-done">已完成</span>
        </div>
        <div style="padding:14px 18px;font-size:12.5px;color:var(--ink3)">已成功下单：番茄鸡蛋盖饭 × 1，预计 18:40 送达。点击查看完整订单摘要。</div>
      </div>
      <div class="exec-card" style="opacity:.72;cursor:pointer" onclick="openAgentHistoryTask('clinic-friday')">
        <div class="exec-card-head">
          <span class="exec-task-name">✅ 预约周五的社区医院</span>
          <span class="exec-badge status-done">已完成</span>
        </div>
        <div style="padding:14px 18px;font-size:12.5px;color:var(--ink3)">已预约周五上午 10:00 社区医院全科门诊。点击查看完整就诊摘要。</div>
      </div>
      <div class="exec-card" style="opacity:.72;cursor:pointer" onclick="openAgentHistoryTask('bank-bill')">
        <div class="exec-card-head">
          <span class="exec-task-name">✅ 查看银行账单</span>
          <span class="exec-badge status-done">已完成</span>
        </div>
        <div style="padding:14px 18px;font-size:12.5px;color:var(--ink3)">已生成本月账单分析，提醒餐饮与打车支出较上周上升。</div>
      </div>
    `;
}

function getAgentTakeoutHistoryMarkup() {
  return `
      <div class="exec-card exec-card-success">
        <div class="exec-card-head">
          <span class="exec-task-name">🍱 帮我订今晚的外卖</span>
          <span class="exec-badge status-ticket-success">✅ 已完成</span>
        </div>
        <div class="exec-steps">
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">理解晚餐需求</div>
              <div class="step-desc">解析“今晚的外卖”为即时配送任务，并提取晚餐、热食、清淡口味等偏好。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">筛选外卖候选商家</div>
              <div class="step-desc">在附近商家中按照评分、距离、预计送达时间与人均价格进行综合排序。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">自动确认菜品与备注</div>
              <div class="step-desc">选择番茄鸡蛋盖饭与热汤套餐，并写入“少油少盐，不要香菜”的备注。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">核对地址与优惠</div>
              <div class="step-desc">校验默认收货地址，叠加满减券与配送券，确认总价落在预算范围内。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">提交订单并返回结果</div>
              <div class="step-desc">订单已支付成功，当前状态为“商家已接单，骑手待取餐”。</div>
            </div>
          </div>
        </div>
        <div class="log-area">
          <div class="log-line"><span class="log-time">12:05:02</span><span class="log-badge log-run">[RUN]</span><span class="log-text">已识别任务类型：外卖即时下单。</span></div>
          <div class="log-line"><span class="log-time">12:05:05</span><span class="log-badge log-dom">[DOM]</span><span class="log-text">打开美团外卖首页，自动定位默认配送地址。</span></div>
          <div class="log-line"><span class="log-time">12:05:10</span><span class="log-badge log-data">[DATA]</span><span class="log-text">候选商家 Top 3：谷田稻香、禾味简餐、米小满轻食。</span></div>
          <div class="log-line"><span class="log-time">12:05:16</span><span class="log-badge log-hit">[HIT]</span><span class="log-text">命中最优商家“谷田稻香 · 轻食简餐”，预计 35 分钟送达。</span></div>
          <div class="log-line"><span class="log-time">12:05:22</span><span class="log-badge log-ok">[OK]</span><span class="log-text">订单已提交成功，支付金额 ￥26.8，预计 18:40 送达。</span></div>
        </div>
        <div class="exec-receipt">
          <div class="exec-receipt-head">
            <div>
              <div class="exec-receipt-title">🍜 外卖订单 / 配送摘要</div>
              <div class="exec-receipt-subtitle">已根据“今晚晚餐、热食优先、30 分钟内送达”的历史偏好完成自动下单。</div>
            </div>
            <div class="exec-receipt-price">￥26.8</div>
          </div>
          <div class="exec-receipt-route">
            <div class="exec-receipt-station">
              <strong>谷田稻香 · 轻食简餐</strong>
              <span>商家评分 4.9 · 月售 1800+ · 距离 1.2 km</span>
            </div>
            <div class="exec-receipt-arrow">🛵</div>
            <div class="exec-receipt-station" style="text-align:right">
              <strong>预计 18:40 送达</strong>
              <span>配送地址 · 星河苑 2 栋 1002 室</span>
            </div>
          </div>
          <div class="exec-receipt-grid">
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">主餐</div>
              <div class="exec-receipt-value">番茄鸡蛋盖饭 × 1</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">加购</div>
              <div class="exec-receipt-value">海带排骨汤 × 1</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">口味备注</div>
              <div class="exec-receipt-value">少油少盐，不要香菜</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">支付方式</div>
              <div class="exec-receipt-value">美团支付 · 已完成</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">优惠信息</div>
              <div class="exec-receipt-value">满减 ￥8 + 配送券 ￥3</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">骑手信息</div>
              <div class="exec-receipt-value">王师傅 · 尾号 3817</div>
            </div>
          </div>
          <div class="exec-receipt-foot">
            <div class="exec-receipt-note">订单已由智能助手完成筛选、备注填写与支付确认，目前处于配送中，可直接等待送达。</div>
            <div class="exec-receipt-order">订单号：MT2026040512053817</div>
          </div>
        </div>
      </div>
    `;
}

function getAgentClinicHistoryMarkup() {
  return `
      <div class="exec-card exec-card-success">
        <div class="exec-card-head">
          <span class="exec-task-name">🏥 预约周五的社区医院</span>
          <span class="exec-badge status-ticket-success">✅ 已完成</span>
        </div>
        <div class="exec-steps">
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">理解挂号需求</div>
              <div class="step-desc">将任务识别为“周五就诊预约”，提取时间约束、社区医院、全科门诊等核心条件。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">筛选可预约医院与号源</div>
              <div class="step-desc">在附近社区医院中对比距离、科室空余号源、上午时段可预约情况。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">匹配最优就诊时段</div>
              <div class="step-desc">命中周五上午 10:00 全科门诊号源，并保留前后 30 分钟备选时间段。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">核验就诊人与联系方式</div>
              <div class="step-desc">自动读取常用就诊人信息，确认手机号与医保状态可正常预约。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">提交预约并生成提醒</div>
              <div class="step-desc">挂号成功，已同步创建就诊前提醒与携带医保卡提示。</div>
            </div>
          </div>
        </div>
        <div class="log-area">
          <div class="log-line"><span class="log-time">09:12:08</span><span class="log-badge log-run">[RUN]</span><span class="log-text">已识别任务类型：社区医院预约挂号。</span></div>
          <div class="log-line"><span class="log-time">09:12:12</span><span class="log-badge log-dom">[DOM]</span><span class="log-text">打开“健康南山”预约入口，进入社区医院挂号页面。</span></div>
          <div class="log-line"><span class="log-time">09:12:18</span><span class="log-badge log-data">[DATA]</span><span class="log-text">检索到可用号源 6 个，最早可约时间为周五 09:30。</span></div>
          <div class="log-line"><span class="log-time">09:12:24</span><span class="log-badge log-hit">[HIT]</span><span class="log-text">命中“星河街道社区医院 · 全科门诊 10:00”最优号源。</span></div>
          <div class="log-line"><span class="log-time">09:12:31</span><span class="log-badge log-ok">[OK]</span><span class="log-text">预约已确认，挂号费 ￥18.0，就诊提醒已写入日历。</span></div>
        </div>
        <div class="exec-receipt">
          <div class="exec-receipt-head">
            <div>
              <div class="exec-receipt-title">🩺 挂号预约 / 就诊摘要</div>
              <div class="exec-receipt-subtitle">已完成门诊预约与提醒同步，当前无需额外操作，按时到院即可。</div>
            </div>
            <div class="exec-receipt-price">￥18.0</div>
          </div>
          <div class="exec-receipt-route">
            <div class="exec-receipt-station">
              <strong>星河街道社区医院</strong>
              <span>全科门诊 · 3 号诊室 · 步行约 12 分钟</span>
            </div>
            <div class="exec-receipt-arrow">🩺</div>
            <div class="exec-receipt-station" style="text-align:right">
              <strong>周五 10:00 就诊</strong>
              <span>已签到提醒 · 提前 30 分钟到院</span>
            </div>
          </div>
          <div class="exec-receipt-grid">
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">就诊人</div>
              <div class="exec-receipt-value">李阿姨</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">科室</div>
              <div class="exec-receipt-value">全科门诊</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">预约时间</div>
              <div class="exec-receipt-value">2026-04-10 10:00</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">挂号方式</div>
              <div class="exec-receipt-value">线上实名预约</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">提醒事项</div>
              <div class="exec-receipt-value">医保卡、身份证、既往病历</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">联系人</div>
              <div class="exec-receipt-value">138****6208</div>
            </div>
          </div>
          <div class="exec-receipt-foot">
            <div class="exec-receipt-note">已同步添加“提前 1 天”和“出门前 30 分钟”两条提醒，避免错过挂号时段。</div>
            <div class="exec-receipt-order">预约号：HOSP202604040912</div>
          </div>
        </div>
      </div>
    `;
}

function getAgentHolidayMessageHistoryMarkup() {
  return `
      <div class="exec-card exec-card-success">
        <div class="exec-card-head">
          <span class="exec-task-name">💌 发送节日问候给家人</span>
          <span class="exec-badge status-ticket-success">✅ 已完成</span>
        </div>
        <div class="exec-steps">
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">识别消息发送任务</div>
              <div class="step-desc">将需求解析为“节日祝福 + 家庭成员群发 + 温暖语气”的沟通任务。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">生成个性化祝福文案</div>
              <div class="step-desc">基于家庭场景生成简洁温暖的节日祝福，并附上近期家庭合照。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">核对发送对象</div>
              <div class="step-desc">自动识别“相亲相爱一家人”家庭群，并确认发送对象覆盖父母与子女。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">发送消息并回收反馈</div>
              <div class="step-desc">消息发送成功，已收到家人“收到，节日快乐”的即时回复。</div>
            </div>
          </div>
        </div>
        <div class="log-area">
          <div class="log-line"><span class="log-time">18:32:01</span><span class="log-badge log-run">[RUN]</span><span class="log-text">正在生成适合家庭群发送的节日祝福语。</span></div>
          <div class="log-line"><span class="log-time">18:32:06</span><span class="log-badge log-data">[DATA]</span><span class="log-text">已匹配发送对象：爸爸、妈妈、儿子、家庭群。</span></div>
          <div class="log-line"><span class="log-time">18:32:12</span><span class="log-badge log-dom">[DOM]</span><span class="log-text">打开微信家庭群会话，插入祝福文本与图片。</span></div>
          <div class="log-line"><span class="log-time">18:32:17</span><span class="log-badge log-ok">[OK]</span><span class="log-text">消息发送成功，首条回复来自妈妈：“收到啦，节日快乐。”</span></div>
        </div>
        <div class="exec-receipt">
          <div class="exec-receipt-head">
            <div>
              <div class="exec-receipt-title">💬 家庭消息 / 发送摘要</div>
              <div class="exec-receipt-subtitle">已完成节日问候发送，并保留文案与回执摘要，便于复用。</div>
            </div>
            <div class="exec-receipt-price">已送达</div>
          </div>
          <div class="exec-receipt-route">
            <div class="exec-receipt-station">
              <strong>微信家庭群</strong>
              <span>相亲相爱一家人 · 共 6 位成员</span>
            </div>
            <div class="exec-receipt-arrow">💬</div>
            <div class="exec-receipt-station" style="text-align:right">
              <strong>18:32 发出</strong>
              <span>18:33 收到首条回复</span>
            </div>
          </div>
          <div class="exec-receipt-grid">
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">发送对象</div>
              <div class="exec-receipt-value">家庭群 + 父母置顶联系人</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">文案风格</div>
              <div class="exec-receipt-value">温暖、简洁、节日祝福</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">附加内容</div>
              <div class="exec-receipt-value">家庭合照 1 张</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">已读状态</div>
              <div class="exec-receipt-value">4 人已读</div>
            </div>
          </div>
          <div class="exec-receipt-foot">
            <div class="exec-receipt-note">示例文案：祝大家节日快乐，身体健康，平安喜乐，我们周末见～</div>
            <div class="exec-receipt-order">消息回执：MSG202604021832</div>
          </div>
        </div>
      </div>
    `;
}

function getAgentBankBillHistoryMarkup() {
  return `
      <div class="exec-card exec-card-success">
        <div class="exec-card-head">
          <span class="exec-task-name">💳 查看银行账单</span>
          <span class="exec-badge status-ticket-success">✅ 已完成</span>
        </div>
        <div class="exec-steps">
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">识别账单分析任务</div>
              <div class="step-desc">任务被解析为“进入银行 App → 读取本月账单 → 输出收支摘要与异常提醒”。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">进入账单中心</div>
              <div class="step-desc">自动登录常用银行卡账户，打开“本月账单”与分类统计页面。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">汇总收支结构</div>
              <div class="step-desc">按餐饮、打车、医疗、日用品等类别计算支出占比，识别大额支出记录。</div>
            </div>
          </div>
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">生成智能提醒</div>
              <div class="step-desc">输出“餐饮支出偏高、医保报销尚未到账”的账单洞察与风险提示。</div>
            </div>
          </div>
        </div>
        <div class="log-area">
          <div class="log-line"><span class="log-time">20:14:03</span><span class="log-badge log-run">[RUN]</span><span class="log-text">开始读取招商银行卡本月账单。</span></div>
          <div class="log-line"><span class="log-time">20:14:07</span><span class="log-badge log-dom">[DOM]</span><span class="log-text">进入“收支明细”页面，切换至 2026 年 4 月视图。</span></div>
          <div class="log-line"><span class="log-time">20:14:13</span><span class="log-badge log-data">[DATA]</span><span class="log-text">本月支出 ￥4,286.2，收入 ￥6,800.0，净结余 ￥2,513.8。</span></div>
          <div class="log-line"><span class="log-time">20:14:19</span><span class="log-badge log-hit">[HIT]</span><span class="log-text">发现餐饮支出环比上涨 18%，打车支出上涨 12%。</span></div>
          <div class="log-line"><span class="log-time">20:14:23</span><span class="log-badge log-ok">[OK]</span><span class="log-text">账单摘要已生成，可用于后续预算控制与家庭护理开支评估。</span></div>
        </div>
        <div class="exec-receipt">
          <div class="exec-receipt-head">
            <div>
              <div class="exec-receipt-title">📊 账单汇总 / 分析摘要</div>
              <div class="exec-receipt-subtitle">已读取本月主要账户流水，并生成重点消费分类与趋势提醒。</div>
            </div>
            <div class="exec-receipt-price">结余 ￥2513.8</div>
          </div>
          <div class="exec-receipt-route">
            <div class="exec-receipt-station">
              <strong>招商银行储蓄卡</strong>
              <span>统计周期 · 2026-04-01 至 2026-04-30</span>
            </div>
            <div class="exec-receipt-arrow">💳</div>
            <div class="exec-receipt-station" style="text-align:right">
              <strong>账单已汇总</strong>
              <span>最近更新 · 今天 20:14</span>
            </div>
          </div>
          <div class="exec-receipt-grid">
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">本月收入</div>
              <div class="exec-receipt-value">￥6,800.0</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">本月支出</div>
              <div class="exec-receipt-value">￥4,286.2</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">最高支出类别</div>
              <div class="exec-receipt-value">餐饮 ￥1,126.0</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">次高支出类别</div>
              <div class="exec-receipt-value">打车 ￥632.0</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">大额提醒</div>
              <div class="exec-receipt-value">医疗缴费 ￥480.0</div>
            </div>
            <div class="exec-receipt-item">
              <div class="exec-receipt-label">智能建议</div>
              <div class="exec-receipt-value">下周餐饮预算控制在 ￥250 内</div>
            </div>
          </div>
          <div class="exec-receipt-foot">
            <div class="exec-receipt-note">系统已将“餐饮支出偏高”标记为关注项，后续可联动提醒减少高频外卖消费。</div>
            <div class="exec-receipt-order">账单编号：BILL202604032014</div>
          </div>
        </div>
      </div>
    `;
}

function getAgentGenericHistoryMarkup(taskId) {
  const task = getAgentTaskMeta(taskId);
  return `
      <div class="exec-card">
        <div class="exec-card-head">
          <span class="exec-task-name">${escapeHtml(task.icon || '📌')} ${escapeHtml(task.title)}</span>
          <span class="exec-badge ${escapeHtml(task.statusClass)}">${escapeHtml(task.statusText)}</span>
        </div>
        <div class="exec-steps">
          <div class="step-row">
            <div class="step-num step-done">✓</div>
            <div class="step-body">
              <div class="step-name">历史任务摘要</div>
              <div class="step-desc">${escapeHtml(task.summary || '该任务已完成，当前保留摘要信息用于演示。')}</div>
            </div>
          </div>
        </div>
      </div>
    `;
}

function getAgentHistoryMarkup(taskId) {
  switch (taskId) {
    case 'weather-commute':
      return getAgentWeatherHistoryMarkup();
    case 'takeout-tonight':
      return getAgentTakeoutHistoryMarkup();
    case 'clinic-friday':
      return getAgentClinicHistoryMarkup();
    case 'holiday-message':
      return getAgentHolidayMessageHistoryMarkup();
    case 'bank-bill':
      return getAgentBankBillHistoryMarkup();
    default:
      return getAgentGenericHistoryMarkup(taskId);
  }
}

function renderAgentHistoryTask(taskId, options = {}) {
  const task = getAgentTaskMeta(taskId);
  if (!task) return;

  if (!options.preserveSession) {
    closeActiveAgentSession();
  }

  activeAgentHistoryTaskId = task.id;

  const taskList = document.querySelector('#page-agent .task-list');
  if (taskList) {
    taskList.innerHTML = getAgentTaskListMarkup();
  }

  if (activeAgentSession) return;

  const agentBody = document.getElementById('agentBody');
  if (agentBody) {
    agentBody.innerHTML = getAgentHistoryMarkup(task.id);
  }
}

function openAgentHistoryTask(taskId) {
  renderAgentHistoryTask(taskId);
}

function generateIdempotencyKey(prefix) {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return `${prefix}-${window.crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function normalizeAgentPrompt(rawText) {
  const text = rawText.trim();
  if (!text) return text;

  const isBookingShortcut = /订高铁票|订火车票|买高铁票|买火车票/.test(text);
  const hasRouteAndDate = /从.+到.+/.test(text) && /\d{4}-\d{2}-\d{2}/.test(text);

  if (isBookingShortcut && !hasRouteAndDate) {
    return AGENT_DEMO_PROMPT;
  }

  return text;
}

function getStatusLabel(status) {
  return AGENT_STATUS_LABELS[status] || status;
}

function getStepVisual(status) {
  if (AGENT_TERMINAL_STATUSES.has(status)) {
    return { className: 'step-done', text: '✓' };
  }

  if (
    AGENT_ACTIONABLE_STATUSES.has(status) ||
    ['queued', 'searching', 'login_required', 'selecting_train', 'submitting_order'].includes(status)
  ) {
    return { className: 'step-run', text: '…' };
  }

  return { className: 'step-done', text: '✓' };
}

function updateAgentBadge(session, status) {
  if (!session || !session.badgeEl) return;

  session.badgeEl.textContent = status === 'completed' ? '✅ 订票成功' : getStatusLabel(status);
  session.badgeEl.className = 'exec-badge';
  session.badgeEl.style.background = '';
  session.badgeEl.style.color = '';
  session.card.classList.toggle('exec-card-success', status === 'completed');

  if (status === 'completed') {
    session.badgeEl.classList.add('status-ticket-success');
    return;
  }

  if (status === 'failed' || status === 'cancelled' || status === 'expired') {
    session.badgeEl.style.background = 'rgba(196,113,74,.15)';
    session.badgeEl.style.color = '#c4714a';
    return;
  }

  session.badgeEl.classList.add('status-run');
}

function closeActiveAgentSession() {
  if (!activeAgentSession) return;

  if (activeAgentSession.eventSource) {
    activeAgentSession.eventSource.close();
  }

  if (activeAgentSession.refreshTimer) {
    clearTimeout(activeAgentSession.refreshTimer);
  }

  activeAgentSession = null;
}

function createAgentTaskCard(displayText, submittedText) {
  const agentBody = document.getElementById('agentBody');
  agentBody.innerHTML = '';

  const card = document.createElement('div');
  card.className = 'exec-card';

  const head = document.createElement('div');
  head.className = 'exec-card-head';

  const taskNameEl = document.createElement('span');
  taskNameEl.className = 'exec-task-name';
  taskNameEl.textContent = `🎫 ${displayText}`;

  const badgeEl = document.createElement('span');
  badgeEl.className = 'exec-badge status-run';
  badgeEl.textContent = '准备中';

  head.appendChild(taskNameEl);
  head.appendChild(badgeEl);

  const stepsEl = document.createElement('div');
  stepsEl.className = 'exec-steps';

  const logEl = document.createElement('div');
  logEl.className = 'log-area';

  card.appendChild(head);
  card.appendChild(stepsEl);
  card.appendChild(logEl);
  agentBody.appendChild(card);

  const session = {
    taskId: null,
    card,
    taskNameEl,
    badgeEl,
    stepsEl,
    logEl,
    summaryEl: null,
    eventSource: null,
    refreshTimer: null,
    renderedSequences: new Set(),
    latestStepDot: null,
    snapshot: null,
    displayText,
    submittedText
  };

  appendAgentLog(session, 'RUN', '正在创建任务并连接 12306 订票助手后端…');
  if (displayText !== submittedText) {
    appendAgentLog(session, 'RUN', `检测到快捷口令，已自动补全为演示订票指令：${submittedText}`);
  }

  return session;
}

function formatAgentLogTimestamp(timestamp) {
  const date = timestamp ? new Date(timestamp) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toLocaleTimeString('zh-CN', { hour12: false });
  }
  return date.toLocaleTimeString('zh-CN', { hour12: false });
}

function resolveAgentLogClass(level) {
  switch (String(level || '').toUpperCase()) {
    case 'OK':
      return 'log-ok';
    case 'TRACE':
      return 'log-trace';
    case 'URL':
      return 'log-url';
    case 'DOM':
      return 'log-dom';
    case 'DATA':
      return 'log-data';
    case 'HIT':
      return 'log-hit';
    case 'WARN':
      return 'log-warn';
    default:
      return 'log-run';
  }
}

function appendAgentLog(session, level, text, options = {}) {
  if (!session || !session.logEl) return;

  const line = document.createElement('div');
  line.className = 'log-line';

  const timeEl = document.createElement('span');
  timeEl.className = 'log-time';
  timeEl.textContent = formatAgentLogTimestamp(options.timestamp);

  const levelEl = document.createElement('span');
  levelEl.className = `log-badge ${resolveAgentLogClass(level)}`;
  levelEl.textContent = `[${String(level || 'RUN').toUpperCase()}]`;

  const textEl = document.createElement('span');
  textEl.className = 'log-text';
  textEl.textContent = text;

  line.appendChild(timeEl);
  line.appendChild(levelEl);
  line.appendChild(textEl);
  session.logEl.appendChild(line);
  session.logEl.scrollTop = session.logEl.scrollHeight;
}

function markPreviousStepDone(session) {
  if (!session || !session.latestStepDot) return;
  session.latestStepDot.className = 'step-num step-done';
  session.latestStepDot.textContent = '✓';
  session.latestStepDot = null;
}

function appendAgentStep(session, eventData) {
  if (!session || !eventData) return;

  markPreviousStepDone(session);

  const visual = getStepVisual(eventData.status);
  const row = document.createElement('div');
  row.className = 'step-row';
  row.dataset.sequenceId = String(eventData.sequenceId);
  row.dataset.status = eventData.status;

  const dot = document.createElement('div');
  dot.className = `step-num ${visual.className}`;
  dot.textContent = visual.text;

  const body = document.createElement('div');
  body.className = 'step-body';

  const title = document.createElement('div');
  title.className = 'step-name';
  title.textContent = eventData.message || getStatusLabel(eventData.status);

  const desc = document.createElement('div');
  desc.className = 'step-desc';
  const checkpointText = eventData.checkpointId ? ` · 检查点：${eventData.checkpointId}` : '';
  desc.textContent = `状态：${getStatusLabel(eventData.status)} · 事件：${eventData.type}${checkpointText}`;

  body.appendChild(title);
  body.appendChild(desc);
  row.appendChild(dot);
  row.appendChild(body);
  session.stepsEl.appendChild(row);

  if (!AGENT_TERMINAL_STATUSES.has(eventData.status)) {
    session.latestStepDot = dot;
  }

  updateAgentBadge(session, eventData.status);
  appendAgentLog(
    session,
    eventData.requiresAck || AGENT_ACTIONABLE_STATUSES.has(eventData.status) ? 'RUN' : 'OK',
    `${getStatusLabel(eventData.status)}：${eventData.message || eventData.type}`
  );
}

function appendAgentTelemetryLog(session, eventData) {
  const payload = eventData?.payload || {};
  const level = String(payload.logLevel || 'TRACE').toUpperCase();
  appendAgentLog(session, level, eventData.message || '浏览器执行细节', {
    timestamp: eventData.createdAt || eventData.timestamp
  });
}

function renderAgentEvent(session, eventData) {
  if (!session || !eventData || session.renderedSequences.has(eventData.sequenceId)) return;

  session.renderedSequences.add(eventData.sequenceId);

  if (eventData.type === 'browser_progress') {
    appendAgentTelemetryLog(session, eventData);
    return;
  }

  appendAgentStep(session, eventData);
}

async function requestAgentApi(path, body) {
  let rawText = '';
  try {
    const res = await fetch(`${AGENT_API_BASE}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
    rawText = await res.text();
    if (!rawText || typeof rawText !== 'string') {
      throw new Error('响应体为空');
    }
    const trimmed = rawText.trim();
    if (!trimmed.startsWith('{')) {
      throw new Error(`响应格式异常: ${trimmed.slice(0, 80)}`);
    }
    const payload = JSON.parse(trimmed);
    if (!res.ok || !payload || !payload.success) {
      throw new Error(payload?.error?.message || `请求失败：${res.status}`);
    }
    return payload.data;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`响应 JSON 解析失败: ${error.message}, 原始数据: ${rawText.slice(0, 100)}`);
    }
    throw error;
  }
}

async function fetchTaskSnapshot(taskId) {
  let rawText = '';
  try {
    const res = await fetch(`${AGENT_API_BASE}/api/tasks/${taskId}`);
    rawText = await res.text();
    if (!rawText || typeof rawText !== 'string') {
      throw new Error('响应体为空');
    }
    const trimmed = rawText.trim();
    if (!trimmed.startsWith('{')) {
      throw new Error(`响应格式异常: ${trimmed.slice(0, 80)}`);
    }
    const payload = JSON.parse(trimmed);
    if (!res.ok || !payload || !payload.success) {
      throw new Error(payload?.error?.message || `查询任务失败：${res.status}`);
    }
    return payload.data;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`响应 JSON 解析失败: ${error.message}, 原始数据: ${rawText.slice(0, 100)}`);
    }
    throw error;
  }
}

function getActionHost(session, status) {
  const rows = [...session.stepsEl.querySelectorAll('.step-row')];
  for (let i = rows.length - 1; i >= 0; i--) {
    if (rows[i].dataset.status === status) {
      return rows[i].querySelector('.step-body');
    }
  }
  const lastRow = rows[rows.length - 1];
  return lastRow ? lastRow.querySelector('.step-body') : session.stepsEl;
}

function clearAgentActions(session) {
  if (!session) return;
  session.card.querySelectorAll('.agent-action-wrap').forEach(node => node.remove());
}

function createAgentActionButton(text, variant) {
  const btn = document.createElement('button');
  btn.className = variant === 'outline' ? 'btn btn-outline' : 'btn btn-primary';
  btn.textContent = text;
  btn.style.padding = '8px 16px';
  btn.style.fontSize = '12px';
  btn.style.borderRadius = '999px';
  return btn;
}

function disableActionButton(btn, text) {
  btn.disabled = true;
  btn.textContent = text;
  btn.style.opacity = '.6';
  btn.style.cursor = 'not-allowed';
}

function getAgentOrderSummary(snapshot) {
  const task = snapshot?.task || {};
  const intent = task.intent || {};
  const candidates = Array.isArray(snapshot?.candidates) ? snapshot.candidates : [];
  const selectedCandidate =
    candidates.find(candidate => candidate.trainNo === task.selectedCandidateId) ||
    candidates.find(candidate => candidate.isRecommended) ||
    candidates[0] ||
    null;

  const trainNo = selectedCandidate?.trainNo || task.selectedCandidateId || 'G101';
  const seatType =
    selectedCandidate?.seatInventory?.[0]?.seatType ||
    intent?.seatPreferences?.[0] ||
    '二等座';
  const departureTime = selectedCandidate?.departureTime || intent?.departureTimeLowerBound || '--:--';
  const arrivalTime = selectedCandidate?.arrivalTime || '--:--';
  const origin = intent?.origin || selectedCandidate?.originStation || '北京';
  const destination = intent?.destination || selectedCandidate?.destinationStation || '上海';
  const travelDate = intent?.travelDate || '2026-05-01';
  const orderNo = `OC${String(task.id || '').replaceAll(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase() || '12306'}`;

  return {
    origin,
    destination,
    travelDate,
    trainNo,
    seatType,
    departureTime,
    arrivalTime,
    amount: '￥553.0',
    orderNo
  };
}

function renderAgentCompletionSummary(session, snapshot) {
  if (!session || !session.card) return;

  if (snapshot?.task?.status !== 'completed') {
    if (session.summaryEl) {
      session.summaryEl.remove();
      session.summaryEl = null;
    }
    session.card.classList.remove('exec-card-success');
    return;
  }

  const summary = getAgentOrderSummary(snapshot);

  if (!session.summaryEl) {
    const summaryEl = document.createElement('div');
    summaryEl.className = 'exec-receipt';
    session.summaryEl = summaryEl;
    session.card.appendChild(summaryEl);
  }

  session.summaryEl.innerHTML = `
    <div class="exec-receipt-head">
      <div>
        <div class="exec-receipt-title">🎟️ 行程单 / 订单摘要</div>
        <div class="exec-receipt-subtitle">支付已完成，以下为本次订票任务的模拟出票凭证。</div>
      </div>
      <div class="exec-receipt-price">${escapeHtml(summary.amount)}</div>
    </div>
    <div class="exec-receipt-route">
      <div class="exec-receipt-station">
        <strong>${escapeHtml(summary.origin)}</strong>
        <span>出发地 · ${escapeHtml(summary.departureTime)}</span>
      </div>
      <div class="exec-receipt-arrow">→</div>
      <div class="exec-receipt-station" style="text-align:right">
        <strong>${escapeHtml(summary.destination)}</strong>
        <span>目的地 · ${escapeHtml(summary.arrivalTime)}</span>
      </div>
    </div>
    <div class="exec-receipt-grid">
      <div class="exec-receipt-item">
        <div class="exec-receipt-label">出发日期</div>
        <div class="exec-receipt-value">${escapeHtml(summary.travelDate)}</div>
      </div>
      <div class="exec-receipt-item">
        <div class="exec-receipt-label">车次</div>
        <div class="exec-receipt-value">${escapeHtml(summary.trainNo)}</div>
      </div>
      <div class="exec-receipt-item">
        <div class="exec-receipt-label">席别</div>
        <div class="exec-receipt-value">${escapeHtml(summary.seatType)}</div>
      </div>
      <div class="exec-receipt-item">
        <div class="exec-receipt-label">票价</div>
        <div class="exec-receipt-value">${escapeHtml(summary.amount)}</div>
      </div>
    </div>
    <div class="exec-receipt-foot">
      <div class="exec-receipt-note">祝您旅途愉快，愿这趟行程平安顺利、一路有光。</div>
      <div class="exec-receipt-order">订单号：${escapeHtml(summary.orderNo)}</div>
    </div>
  `;
}

async function refreshAgentSnapshot(session, hydrateEvents) {
  if (!session || !session.taskId || activeAgentSession !== session) return;

  const snapshot = await fetchTaskSnapshot(session.taskId);
  if (activeAgentSession !== session) return;

  session.snapshot = snapshot;
  if (hydrateEvents) {
    snapshot.recentEvents.forEach(eventData => renderAgentEvent(session, eventData));
  }
  updateAgentBadge(session, snapshot.task.status);
  renderAgentHumanActions(session, snapshot);
  renderAgentCompletionSummary(session, snapshot);
}

function scheduleAgentSnapshotRefresh(session, delayMs = 200) {
  if (!session || activeAgentSession !== session) return;

  if (session.refreshTimer) {
    clearTimeout(session.refreshTimer);
  }

  session.refreshTimer = setTimeout(() => {
    refreshAgentSnapshot(session, false).catch(error => appendAgentLog(session, 'RUN', error.message));
  }, delayMs);
}

function renderAgentHumanActions(session, snapshot) {
  if (!session || !snapshot || !snapshot.task) return;

  clearAgentActions(session);

  const status = snapshot.task.status;
  if (!AGENT_ACTIONABLE_STATUSES.has(status)) return;

  const host = getActionHost(session, status);
  const wrap = document.createElement('div');
  wrap.className = 'agent-action-wrap';
  wrap.style.display = 'flex';
  wrap.style.flexWrap = 'wrap';
  wrap.style.gap = '8px';
  wrap.style.marginTop = '10px';

  const tip = document.createElement('div');
  tip.style.width = '100%';
  tip.style.fontSize = '11.5px';
  tip.style.color = 'var(--ink3)';

  if (status === 'awaiting_slot_clarification') {
    tip.textContent = '当前后端 MVP 暂未实现补充槽位接口，点击下方按钮可直接切换为演示订票指令继续跑通闭环。';
    const retryBtn = createAgentActionButton('使用演示样例继续', 'outline');
    retryBtn.onclick = () => {
      disableActionButton(retryBtn, '正在重启任务…');
      document.getElementById('agentInput').value = AGENT_DEMO_PROMPT;
      runAgent();
    };
    wrap.appendChild(tip);
    wrap.appendChild(retryBtn);
    host.appendChild(wrap);
    return;
  }

  if (status === 'awaiting_intent_confirmation') {
    tip.textContent = '订票意图已解析完成，请确认后进入查票队列。';
    const confirmBtn = createAgentActionButton('确认意图');
    confirmBtn.onclick = async () => {
      disableActionButton(confirmBtn, '已发送确认…');
      try {
        await requestAgentApi(`/api/tasks/${session.taskId}/confirm-intent`, {
          idempotencyKey: generateIdempotencyKey('confirm-intent'),
          confirmed: true
        });
        appendAgentLog(session, 'RUN', '已提交“确认意图”指令，等待浏览器查票。');
        clearAgentActions(session);
        scheduleAgentSnapshotRefresh(session, 100);
      } catch (error) {
        appendAgentLog(session, 'RUN', `确认意图失败：${error.message}`);
      }
    };
    wrap.appendChild(tip);
    wrap.appendChild(confirmBtn);
    host.appendChild(wrap);
    return;
  }

  if (status === 'search_results_ready' || status === 'awaiting_candidate_confirmation') {
    const candidates = Array.isArray(snapshot.candidates) ? snapshot.candidates : [];
    const chosen = candidates.find(candidate => candidate.isRecommended) || candidates[0];
    const autoSelectedTrainNo = snapshot.task?.selectedCandidateId;

    if (autoSelectedTrainNo) {
      tip.textContent = `系统已自动确认最佳候选 ${autoSelectedTrainNo}，浏览器正在尝试点击“预订”…`;
      wrap.appendChild(tip);
      host.appendChild(wrap);
      return;
    }

    if (!chosen) {
      tip.textContent = '候选车次正在整理中，请稍等实时流继续推送。';
      wrap.appendChild(tip);
      host.appendChild(wrap);
      return;
    }

    const seatType = chosen.seatInventory?.[0]?.seatType || snapshot.task.intent?.seatPreferences?.[0] || '二等座';
    const trainSummary = candidates
      .slice(0, 3)
      .map(candidate => `${candidate.trainNo} ${candidate.originStation}→${candidate.destinationStation} ${candidate.departureTime}`)
      .join(' ｜ ');
    tip.textContent = `候选车次：${trainSummary}`;

    const candidateBtn = createAgentActionButton(`确认车次（选 ${chosen.trainNo}）`);
    candidateBtn.onclick = async () => {
      disableActionButton(candidateBtn, '正在确认车次…');
      try {
        await requestAgentApi(`/api/tasks/${session.taskId}/confirm-candidate`, {
          idempotencyKey: generateIdempotencyKey('confirm-candidate'),
          candidateTrainNo: chosen.trainNo,
          seatType,
          allowWaitlist: true
        });
        appendAgentLog(session, 'RUN', `已确认候选车次 ${chosen.trainNo}，等待浏览器继续选座。`);
        clearAgentActions(session);
        scheduleAgentSnapshotRefresh(session, 100);
      } catch (error) {
        appendAgentLog(session, 'RUN', `确认车次失败：${error.message}`);
      }
    };

    wrap.appendChild(tip);
    wrap.appendChild(candidateBtn);
    host.appendChild(wrap);
    return;
  }

  if (status === 'awaiting_human_verification') {
    const checkpointId = snapshot.pendingHumanAction?.checkpointId || `cp_${session.taskId}_human_verification`;
    tip.textContent = snapshot.pendingHumanAction?.prompt || '请在弹出的 12306 浏览器页面里完成扫码登录或验证码验证。';

    const humanBtn = createAgentActionButton('已扫码 / 已完成验证');
    humanBtn.onclick = async () => {
      disableActionButton(humanBtn, '正在通知后端…');
      try {
        await requestAgentApi(`/api/tasks/${session.taskId}/human-step-done`, {
          idempotencyKey: generateIdempotencyKey('human-step-done'),
          checkpointId,
          actionType: snapshot.pendingHumanAction?.type || 'complete_qr_login'
        });
        appendAgentLog(session, 'RUN', '已通知后端“人工验证完成”，等待浏览器恢复执行。');
        clearAgentActions(session);
        scheduleAgentSnapshotRefresh(session, 100);
      } catch (error) {
        appendAgentLog(session, 'RUN', `提交人工验证结果失败：${error.message}`);
      }
    };

    wrap.appendChild(tip);
    wrap.appendChild(humanBtn);
    host.appendChild(wrap);
    return;
  }

  if (status === 'awaiting_final_submit_confirmation') {
    const autoSubmitPending = Array.isArray(snapshot.recentEvents)
      && snapshot.recentEvents.some(event =>
        event.status === 'awaiting_final_submit_confirmation'
        && event.payload
        && event.payload.autoSubmit
      );
    const checkpointId = snapshot.pendingHumanAction?.checkpointId || `cp_${session.taskId}_final_submit`;
    if (autoSubmitPending) {
      tip.textContent = '车次与席位已就绪，系统正在自动提交订单并跳转支付页…';
      wrap.appendChild(tip);
      host.appendChild(wrap);
      return;
    }

    tip.textContent = snapshot.pendingHumanAction?.prompt || '车次与席位已就绪，请确认是否最终提交订单。';

    const submitBtn = createAgentActionButton('确认提交');
    submitBtn.onclick = async () => {
      disableActionButton(submitBtn, '正在提交订单…');
      try {
        await requestAgentApi(`/api/tasks/${session.taskId}/confirm-submit`, {
          idempotencyKey: generateIdempotencyKey('confirm-submit'),
          checkpointId,
          confirmed: true
        });
        appendAgentLog(session, 'RUN', '已确认最终提交，等待 12306 返回待支付状态。');
        clearAgentActions(session);
        scheduleAgentSnapshotRefresh(session, 100);
      } catch (error) {
        appendAgentLog(session, 'RUN', `确认提交失败：${error.message}`);
      }
    };

    wrap.appendChild(tip);
    wrap.appendChild(submitBtn);
    host.appendChild(wrap);
    return;
  }

  if (status === 'awaiting_payment') {
    const checkpointId = snapshot.pendingHumanAction?.checkpointId || `cp_${session.taskId}_payment`;
    tip.textContent = snapshot.pendingHumanAction?.prompt || '订单已提交，请模拟完成支付以结束本次任务。';

    const payBtn = createAgentActionButton('模拟支付');
    payBtn.onclick = async () => {
      disableActionButton(payBtn, '正在确认支付…');
      try {
        await requestAgentApi(`/api/tasks/${session.taskId}/complete-payment`, {
          idempotencyKey: generateIdempotencyKey('complete-payment'),
          checkpointId
        });
        appendAgentLog(session, 'RUN', '已提交“模拟支付”指令，等待任务圆满完成。');
        clearAgentActions(session);
        scheduleAgentSnapshotRefresh(session, 100);
      } catch (error) {
        appendAgentLog(session, 'RUN', `模拟支付失败：${error.message}`);
      }
    };

    wrap.appendChild(tip);
    wrap.appendChild(payBtn);
    host.appendChild(wrap);
  }
}

function connectAgentStream(session) {
  if (!session || !session.taskId) return;

  if (session.eventSource) {
    session.eventSource.close();
  }

  const source = new EventSource(`${AGENT_API_BASE}/api/tasks/${session.taskId}/stream`);
  session.eventSource = source;

  source.onopen = () => {
    appendAgentLog(session, 'OK', 'SSE 实时连接已建立。');
  };

  source.addEventListener('task_event', event => {
    if (activeAgentSession !== session) return;
    try {
      const raw = event.data;
      if (!raw || typeof raw !== 'string') return;
      const trimmed = raw.trim();
      if (!trimmed.startsWith('{')) {
        appendAgentLog(session, 'RUN', `SSE 事件数据格式异常，已跳过`);
        return;
      }
      const eventData = JSON.parse(trimmed);
      renderAgentEvent(session, eventData);
      scheduleAgentSnapshotRefresh(session, 120);
    } catch (error) {
      appendAgentLog(session, 'RUN', `实时事件解析失败：${error.message}`);
    }
  });

  source.onerror = () => {
    if (activeAgentSession === session) {
      appendAgentLog(session, 'RUN', 'SSE 连接发生波动，浏览器会自动尝试重连。');
    }
  };
}

async function runAgent() {
  const inputEl = document.getElementById('agentInput');
  const displayText = inputEl.value.trim();
  if (!displayText) return;

  const submittedText = normalizeAgentPrompt(displayText);

  closeActiveAgentSession();
  activeAgentSession = createAgentTaskCard(displayText, submittedText);
  const session = activeAgentSession;

  try {
    const data = await requestAgentApi('/api/assistant/tasks', {
      taskType: 'book_train_ticket',
      rawText: submittedText,
      idempotencyKey: generateIdempotencyKey('create-task')
    });

    if (activeAgentSession !== session) return;

    session.taskId = data.taskId;
    appendAgentLog(session, 'OK', `任务创建成功：${data.taskId}`);
    await refreshAgentSnapshot(session, true);
    connectAgentStream(session);
  } catch (error) {
    updateAgentBadge(session, 'failed');
    appendAgentLog(session, 'RUN', `任务启动失败：${error.message}`);
    alert(`任务启动失败：${error.message}`);
  }
}

function fillAgent(el) {
  const buttons = [...document.querySelectorAll('.shortcut-tags .stag')];
  const index = buttons.indexOf(el);
  const samples = [
    '帮我订一份附近评分最高的外卖。',
    '帮我预约最近的社区医院全科门诊。',
    '查询明天的天气，如果下雨提醒我带伞。',
    '帮我给儿子发一条消息，说我今天很好。',
    '查看我这周有哪些安排。',
    '帮我在网上买一盒菊花茶。'
  ];

  document.getElementById('agentInput').value = samples[index] || el.textContent.trim();
}

function bindAgentInput() {
  const input = document.getElementById('agentInput');
  if (!input || input.dataset.boundRunAgent === 'true') return;

  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      runAgent();
    }
  });
  input.dataset.boundRunAgent = 'true';
}

function selectDigitalHuman(gender) {
  const femaleVideo = document.getElementById('female-video');
  const maleVideo = document.getElementById('male-video');
  const placeholder = document.getElementById('dh-placeholder');
  const placeholderText = placeholder ? placeholder.querySelector('p') : null;
  const showPlaceholder = message => {
    femaleVideo.style.display = 'none';
    maleVideo.style.display = 'none';
    placeholder.style.display = 'flex';
    if (placeholderText) {
      placeholderText.innerHTML = `${message}<br><span style="font-size:9px;opacity:.6">当前未接入数字人实时视频流，可先体验智能助手与 12306 任务链路。</span>`;
    }
  };

  // 鍋滄骞堕噸缃墍鏈夎棰?  femaleVideo.pause();
  maleVideo.pause();
  femaleVideo.currentTime = 0;
  maleVideo.currentTime = 0;

  // 闅愯棌鎵€鏈夎棰戝拰鍗犱綅绗?  femaleVideo.style.display = 'none';
  maleVideo.style.display = 'none';
  placeholder.style.display = 'none';

  // 鏄剧ず閫変腑鐨勮棰戝苟灏濊瘯鎾斁
  const selectedVideo = gender === 'female' ? femaleVideo : maleVideo;
  const label = gender === 'female' ? '女数字人画面暂未接入' : '男数字人画面暂未接入';
  const source = selectedVideo.getAttribute('src');

  if (!source) {
    showPlaceholder(label);
    return;
  }

  selectedVideo.style.display = 'block';
  selectedVideo.muted = false;
  selectedVideo.play().catch(() => {
    selectedVideo.muted = true;
    selectedVideo.play().catch(() => {
      showPlaceholder(`${label}，已切换为占位预览`);
    });
  });
}

function initReportCharts() {
  console.log('开始初始化图表...');

  if (typeof Chart === 'undefined') {
    console.error('Chart.js 未加载');
    alert('当前未加载 Chart.js，情绪报告图表暂不可用。请联网后刷新页面再试。');
    return;
  } else {
    console.log('Chart.js 加载成功');
  }

  // 检查必要元素是否存在
  const trendCanvas = document.getElementById('trendChart');
  const donutCanvas = document.getElementById('donutChart');
  const donutLegend = document.getElementById('donutLegend');

  console.log('图表元素检查:', {
    trendCanvas: !!trendCanvas,
    donutCanvas: !!donutCanvas,
    donutLegend: !!donutLegend
  });

  if (!trendCanvas || !donutCanvas || !donutLegend) {
    console.warn('图表元素未找到，可能页面结构尚未稳定');
    // 延迟重试
    setTimeout(initReportCharts, 100);
    return;
  }

  // 确保元素在DOM中
  if (!document.body.contains(trendCanvas) || !document.body.contains(donutCanvas)) {
    console.warn('图表元素不在DOM中，可能被移动');
    // 延迟重试
    setTimeout(initReportCharts, 100);
    return;
  }

  console.log('图表元素准备就绪，开始创建图表');

  // 清除可能存在的旧图表实例
  const existingTrend = Chart.getChart('trendChart');
  if (existingTrend) {
    console.log('清除旧的趋势图实例');
    existingTrend.destroy();
  }
  const existingDonut = Chart.getChart('donutChart');
  if (existingDonut) {
    console.log('清除旧的环形图实例');
    existingDonut.destroy();
  }

  // Trend
  const tCtx = trendCanvas.getContext('2d');
  new Chart(tCtx, {
    type: 'line',
    data: {
      labels: ['周一','周二','周三','周四','周五','周六','周日'],
      datasets: [
        { label:'愉悦值', data:[65,70,55,72,80,78,82], borderColor:'#c4714a', backgroundColor:'rgba(196,113,74,.1)', tension:.4, pointRadius:3, borderWidth:2, fill:true },
        { label:'平静值', data:[58,60,50,65,68,70,66], borderColor:'#7a9e87', backgroundColor:'rgba(122,158,135,.1)', tension:.4, pointRadius:3, borderWidth:2, fill:true },
        { label:'焦虑值', data:[42,38,55,30,28,25,20], borderColor:'#9b8bb4', backgroundColor:'rgba(133,101,188,.1)', tension:.4, pointRadius:3, borderWidth:2, fill:true },
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend:{ labels:{ font:{ size:11 }, boxWidth:12, padding:14 } } },
      scales: {
        x: { grid:{ display:false }, ticks:{ font:{ size:11 } } },
        y: { min:0, max:100, grid:{ color:'rgba(0,0,0,.05)' }, ticks:{ font:{ size:11 }, stepSize:25 } }
      }
    }
  });

  // Donut
  const dCtx = donutCanvas.getContext('2d');
  const dColors = ['#c4714a','#7a9e87','#9b8bb4','#e8a07a','#a8c4b0'];
  const dLabels = ['愉悦','平静','激活','焦虑','其他'];
  const dData = [38,25,18,12,7];
  new Chart(dCtx, {
    type: 'doughnut',
    data: { labels: dLabels, datasets: [{ data: dData, backgroundColor: dColors, borderWidth: 0, hoverOffset: 6 }] },
    options: {
      responsive: true, maintainAspectRatio: true, cutout: '68%',
      plugins: { legend:{ display:false } }
    }
  });

  // Legend
  donutLegend.innerHTML = '';
  dLabels.forEach((l,i) => {
    const r = document.createElement('div');
    r.className = 'legend-row';
    r.innerHTML = `<span class="legend-dot" style="background:${dColors[i]}"></span><span class="legend-name">${l}</span><span class="legend-pct">${dData[i]}%</span>`;
    donutLegend.appendChild(r);
  });

  console.log('图表初始化完成');
}

function toggleInsightDetails(element) {
  const details = element.nextElementSibling;
  if (details && details.classList.contains('insight-details')) {
    if (details.style.display === 'block') {
      details.style.display = 'none';
    } else {
      details.style.display = 'block';
    }
  }
}



/* 鈹€鈹€鈹€ RADAR (PROFILE) 鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€ */
function initRadar() {
  if (typeof Chart === 'undefined') {
    alert('当前未加载 Chart.js，个人画像图表暂不可用。请联网后刷新页面再试。');
    return;
  }

  // 检查必要元素是否存在
  const radarCanvas = document.getElementById('radarChart');

  if (!radarCanvas) {
    console.warn('雷达图元素未找到，可能页面结构尚未稳定');
    // 延迟重试
    setTimeout(initRadar, 100);
    return;
  }

  // 确保元素在DOM中
  if (!document.body.contains(radarCanvas)) {
    console.warn('雷达图元素不在DOM中，可能被移动');
    // 延迟重试
    setTimeout(initRadar, 100);
    return;
  }

  // 清除可能存在的旧图表实例
  const existingRadar = Chart.getChart('radarChart');
  if (existingRadar) existingRadar.destroy();

  const ctx = radarCanvas.getContext('2d');
  new Chart(ctx, {
    type: 'radar',
    data: {
      labels: ['社交', '情绪稳定', '自我调节', '积极性', '专注力', '共情'],
      datasets: [{
        data: [68,75,60,82,55,78],
        backgroundColor: 'rgba(196,113,74,.15)',
        borderColor: '#7a9e87',
        pointBackgroundColor: '#7a9e87',
        borderWidth: 2,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: true,
      scales: { r: { suggestedMin:0, suggestedMax:100, grid:{color:'rgba(0,0,0,.06)'}, ticks:{display:false}, pointLabels:{font:{size:10},color:'#6b5b52'} } },
      plugins: { legend:{display:false} }
    }
  });
}



/* 鈹€鈹€鈹€ PROFILE PANELS 鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€ */
function showPfPanel(id, el) {
  document.querySelectorAll('.pf-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.pf-nav-item').forEach(i => i.classList.remove('active'));
  document.getElementById('pfpanel-' + id).classList.add('active');
  el.classList.add('active');
  if (id === 'info' && !CHART_PAGES.has('radar')) { CHART_PAGES.add('radar'); initRadar(); }
}

function normalizePageStructure() {
  const nav = document.getElementById('mainNav');
  if (!nav) return;

  let pagesRoot = document.getElementById('pages-root');
  if (!pagesRoot) {
    pagesRoot = document.createElement('div');
    pagesRoot.id = 'pages-root';
    nav.insertAdjacentElement('afterend', pagesRoot);
  }

  const orderedPageIds = [
    'page-home',
    'page-chat',
    'page-agent',
    'page-message',
    'page-hardware',
    'page-report',
    'page-profile'
  ];

  orderedPageIds.forEach(pageId => {
    const pageNode = document.getElementById(pageId);
    if (pageNode && pageNode.parentElement !== pagesRoot) {
      pagesRoot.appendChild(pageNode);
    }
  });

  const modal = document.getElementById('emoModal');
  if (modal && modal.parentElement !== document.body) {
    document.body.appendChild(modal);
  }

  const agentPage = document.getElementById('page-agent');
  if (agentPage) {
    const agentSidebar = agentPage.querySelector('.agent-sidebar');
    const agentSidebarHead = agentPage.querySelector('.agent-sidebar-head');
    const taskList = agentPage.querySelector('.task-list');
    const agentMain = agentPage.querySelector('.agent-main');
    const agentHead = agentPage.querySelector('.agent-head');
    const agentInputArea = agentPage.querySelector('.agent-input-area');
    const agentBody = agentPage.querySelector('.agent-body');

    if (agentSidebar && agentSidebarHead && agentSidebarHead.parentElement !== agentSidebar) {
      agentSidebar.appendChild(agentSidebarHead);
    }
    if (agentSidebar && taskList && taskList.parentElement !== agentSidebar) {
      agentSidebar.appendChild(taskList);
    }
    if (agentMain && agentMain.parentElement !== agentPage) {
      agentPage.appendChild(agentMain);
    }
    if (agentMain && agentHead && agentHead.parentElement !== agentMain) {
      agentMain.appendChild(agentHead);
    }
    if (agentMain && agentInputArea && agentInputArea.parentElement !== agentMain) {
      agentMain.appendChild(agentInputArea);
    }
    if (agentMain && agentBody && agentBody.parentElement !== agentMain) {
      agentMain.appendChild(agentBody);
    }
  }

  const reportPage = document.getElementById('page-report');
  if (reportPage) {
    ['report-header', 'report-kpis', 'report-charts', 'report-bottom'].forEach(className => {
      const section = reportPage.querySelector(`.${className}`);
      if (section && section.parentElement !== reportPage) {
        reportPage.appendChild(section);
      }
    });

    const reportKpis = reportPage.querySelector('.report-kpis');
    if (reportKpis) {
      reportKpis.innerHTML = `
        <div class="kpi-card"><div class="kpi-icon">😊</div><div><div class="kpi-num">82</div><div class="kpi-label">平均幸福感</div><div class="kpi-delta delta-up">↑ 5.2 较上周</div></div></div>
        <div class="kpi-card"><div class="kpi-icon">💬</div><div><div class="kpi-num">24</div><div class="kpi-label">本周对话次数</div><div class="kpi-delta delta-up">↑ 3 较上周</div></div></div>
        <div class="kpi-card"><div class="kpi-icon">⏱️</div><div><div class="kpi-num">3.2h</div><div class="kpi-label">累计陪伴时长</div><div class="kpi-delta delta-up">↑ 0.8h</div></div></div>
        <div class="kpi-card"><div class="kpi-icon">🌟</div><div><div class="kpi-num">68%</div><div class="kpi-label">积极情绪占比</div><div class="kpi-delta delta-dn">↓ 2% 较上周</div></div></div>
      `;
    }
  }

  const profilePage = document.getElementById('page-profile');
  if (profilePage) {
    const profileLayout = profilePage.querySelector('.profile-layout');
    const profileSidebar = profilePage.querySelector('.profile-sidebar');
    const profileAvatarCard = profilePage.querySelector('.profile-avatar-card');
    const profileNavList = profilePage.querySelector('.profile-nav-list');
    const profileContent = profilePage.querySelector('.profile-content');

    if (profileLayout && profileSidebar && profileSidebar.parentElement !== profileLayout) {
      profileLayout.appendChild(profileSidebar);
    }
    if (profileSidebar && profileAvatarCard && profileAvatarCard.parentElement !== profileSidebar) {
      profileSidebar.appendChild(profileAvatarCard);
    }
    if (profileSidebar && profileNavList && profileNavList.parentElement !== profileSidebar) {
      profileSidebar.appendChild(profileNavList);
    }
    if (profileLayout && profileContent && profileContent.parentElement !== profileLayout) {
      profileLayout.appendChild(profileContent);
    }
  }
}

function rebuildAgentStaticSections() {
  const taskList = document.querySelector('#page-agent .task-list');
  if (taskList) {
    taskList.innerHTML = getAgentTaskListMarkup();
  }

  const agentInputArea = document.querySelector('#page-agent .agent-input-area');
  if (agentInputArea) {
    agentInputArea.innerHTML = `
      <div class="agent-input-wrap">
        <input class="agent-input" id="agentInput" placeholder="告诉我你想做什么，比如：帮我订高铁票" />
        <button class="btn btn-primary" onclick="runAgent()">执行 →</button>
      </div>
      <div class="shortcut-tags">
        <button class="stag" onclick="fillAgent(this)">🍱 点外卖</button>
        <button class="stag" onclick="fillAgent(this)">📅 预约挂号</button>
        <button class="stag" onclick="fillAgent(this)">☀️ 查询天气</button>
        <button class="stag" onclick="fillAgent(this)">💬 发送消息</button>
        <button class="stag" onclick="fillAgent(this)">🗓 查看日历</button>
        <button class="stag" onclick="fillAgent(this)">🛒 网上购物</button>
      </div>
    `;
  }

  const agentBody = document.getElementById('agentBody');
  if (agentBody && !activeAgentSession) {
    agentBody.innerHTML = getAgentHistoryMarkup(activeAgentHistoryTaskId);
  }
}

function rebuildHomeStaticSections() {
  const featuresGrid = document.querySelector('#page-home .features-grid');
  if (featuresGrid) {
    featuresGrid.innerHTML = `
      <div class="feat-card" onclick="openCompanionChat()" style="cursor: pointer;">
        <div class="feat-icon">🧠</div>
        <div class="feat-title">多模态情绪计算</div>
        <p class="feat-desc">融合语音、文本与表情等多通道情绪信号，实时理解用户状态并给出更准确的响应。</p>
      </div>
      <div class="feat-card" onclick="openCompanionChat()" style="cursor: pointer;">
        <div class="feat-icon">🎭</div>
        <div class="feat-title">数字人交互引擎</div>
        <p class="feat-desc">通过数字人驱动引擎实现自然流畅的面部表情、语音与动作协同交互。</p>
      </div>
      <div class="feat-card" onclick="showPage('agent')" style="cursor: pointer;">
        <div class="feat-icon">🤖</div>
        <div class="feat-title">GUI Agent 编排</div>
        <p class="feat-desc">依靠视觉理解与界面操作能力，自主完成复杂 GUI 任务并实时反馈进度。</p>
      </div>
      <div class="feat-card" onclick="showPage('hardware')" style="cursor: pointer;">
        <div class="feat-icon">📷</div>
        <div class="feat-title">边缘计算感知</div>
        <p class="feat-desc">将关键感知与检测能力部署在端侧，获得更快响应与更高隐私安全性。</p>
      </div>
      <div class="feat-card" onclick="showPage('hardware')" style="cursor: pointer;">
        <div class="feat-icon">👅</div>
        <div class="feat-title">AI 中医舌诊</div>
        <p class="feat-desc">基于计算机视觉分析舌象颜色与形态，为中医体质判断提供辅助建议。</p>
      </div>
      <div class="feat-card" onclick="showPage('report')" style="cursor: pointer;">
        <div class="feat-icon">🧩</div>
        <div class="feat-title">三域数据融合</div>
        <p class="feat-desc">融合情感、数字行为与健康数据，构建更完整的全息用户画像。</p>
      </div>
    `;
  }

  const footer = document.querySelector('#page-home .site-footer');
  if (footer) {
    footer.innerHTML = `
      <div class="footer-logo">银龄通</div>
      <p>基于具身智能的三维空间情感陪护系统</p>
      <div class="footer-links">
        <a href="#">关于我们</a>
        <a href="#">使用指南</a>
        <a href="#">隐私政策</a>
        <a href="#">联系我们</a>
      </div>
      <p>© 2026 银龄通 · 保留所有权利</p>
    `;
  }
}

function rebuildChatStaticSections() {
  const chatSidebar = document.querySelector('#page-chat .chat-sidebar');
  if (chatSidebar) {
    chatSidebar.innerHTML = `
      <div class="sidebar-head">
        <span class="sidebar-title">对话记录</span>
        <button class="icon-btn" onclick="addHistory()" title="新建">+</button>
      </div>
      <div class="history-list" id="historyList">
        <div class="hist-item active" onclick="selectHist(this)">
          <div class="hist-name">关于最近的压力</div>
          <div class="hist-meta"><span class="hist-time">今天 14:32</span><span class="hist-emo" style="background:rgba(122,158,135,.12);color:var(--sage)">平静</span></div>
        </div>
        <div class="hist-item" onclick="selectHist(this)">
          <div class="hist-name">家人相处问题</div>
          <div class="hist-meta"><span class="hist-time">昨天</span><span class="hist-emo" style="background:rgba(196,113,74,.10);color:var(--warm)">愉悦</span></div>
        </div>
        <div class="hist-item" onclick="selectHist(this)">
          <div class="hist-name">工作中的困惑</div>
          <div class="hist-meta"><span class="hist-time">3 天前</span><span class="hist-emo" style="background:rgba(232,160,122,.1);color:#965f2a">思虑</span></div>
        </div>
        <div class="hist-item" onclick="selectHist(this)">
          <div class="hist-name">对未来的期待</div>
          <div class="hist-meta"><span class="hist-time">上周</span><span class="hist-emo" style="background:rgba(155,139,180,.1);color:var(--mauve)">期待</span></div>
        </div>
      </div>
    `;
  }

  const chatCenter = document.querySelector('#page-chat .chat-center');
  if (chatCenter) {
    chatCenter.innerHTML = `
      <div class="dh-label"><span class="live-dot"></span>● 数字人实时画面</div>
      <div class="dh-screen">
        <video id="female-video" width="100%" height="100%" autoplay muted loop style="display: none;"></video>
        <video id="male-video" width="100%" height="100%" autoplay muted loop style="display: none;"></video>
        <div class="dh-placeholder" id="dh-placeholder">
          <div class="dh-icon">🤖</div>
          <p>数字人画面接入区<br><span style="font-size:9px;opacity:.6">后续可替换为实时数字人视频流或 WebRTC 画面。</span></p>
        </div>
        <div class="dh-corner-badge">READY</div>
      </div>
      <div class="emo-badge-row">
        <div class="emo-badge" onclick="openModal()">🎯 愉悦 · 72 <span style="font-size:10px;color:var(--ink4)">●</span></div>
        <div class="emo-badge" style="cursor:default">🎙 <span id="micStatus" style="font-size:11px;color:var(--ink3)">待机中</span></div>
      </div>
      <div style="display: flex; gap: 10px; margin-top: 16px;">
        <button class="btn btn-primary" onclick="selectDigitalHuman('female')">女数字人</button>
        <button class="btn btn-outline" onclick="selectDigitalHuman('male')">男数字人</button>
      </div>
    `;
  }

  const chatPanel = document.querySelector('#page-chat .chat-panel');
  if (chatPanel) {
    chatPanel.innerHTML = `
      <div class="chat-head">
        <div>
          <div class="chat-head-title">与银龄通对话</div>
          <div class="chat-head-sub">今天第 3 次对话 · 已持续 12 分钟</div>
        </div>
      </div>
      <div class="chat-msgs" id="chatMsgs">
        <div class="msg ai">
          <div class="msg-avatar ai">🤖</div>
          <div class="msg-bubble">你好！我是银龄通，今天有什么想聊的吗？</div>
        </div>
        <div class="msg user">
          <div class="msg-avatar user-av">👤</div>
          <div class="msg-bubble">最近工作压力有点大，睡眠也不太好。</div>
        </div>
        <div class="msg ai">
          <div class="msg-avatar ai">🤖</div>
          <div class="msg-bubble">我理解，工作压力影响睡眠很常见。能告诉我是什么让你感到特别紧张吗？</div>
        </div>
      </div>
      <div class="quick-chips">
        <button class="chip" onclick="sendChip(this)">😊 心情不好</button>
        <button class="chip" onclick="sendChip(this)">🤍 想倾诉</button>
        <button class="chip" onclick="sendChip(this)">😴 睡眠困扰</button>
        <button class="chip" onclick="sendChip(this)">🎉 分享好事</button>
      </div>
      <div class="chat-input-row">
        <button class="mic-btn" id="micBtn" onclick="toggleMic()" title="语音输入">🎙</button>
        <input class="chat-input" id="chatInput" placeholder="说点什么…" onkeydown="if(event.key==='Enter')sendMsg()" />
        <button class="send-btn" onclick="sendMsg()">→</button>
      </div>
    `;
  }
}

function rebuildHardwareStaticSections() {
  const cameraTitle = document.querySelector('#page-hardware .camera-title');
  if (cameraTitle) cameraTitle.textContent = '📷 跌倒检测 · 实时监控';

  const cameraStatus = document.querySelector('#page-hardware .cam-status-text');
  if (cameraStatus) {
    cameraStatus.innerHTML = '<span class="cam-ok-dot"></span>AI 检测已就绪 · 当前未发现异常';
  }

  const cameraMeta = document.querySelector('#page-hardware .cam-status-bar > div:last-child');
  if (cameraMeta) {
    cameraMeta.textContent = '1920×1080 · 30fps';
  }

  const alertListCard = document.querySelector('#page-hardware .alert-list-card');
  if (alertListCard) {
    alertListCard.innerHTML = `
      <div class="section-label">📋 历史告警记录</div>
      <div class="alert-items">
        <div class="alert-row">
          <div class="alert-icon">⚠️</div>
          <div class="alert-body">
            <div class="alert-name">疑似跌倒提醒</div>
            <div class="alert-time">2024-03-15 · 客厅 · 已确认安全</div>
          </div>
          <div class="alert-level level-med">中级</div>
        </div>
        <div class="alert-row">
          <div class="alert-icon">🚨</div>
          <div class="alert-body">
            <div class="alert-name">确认跌倒告警</div>
            <div class="alert-time">2024-03-08 · 卫生间 · 已通知家人</div>
          </div>
          <div class="alert-level level-high">紧急</div>
        </div>
        <div class="alert-row">
          <div class="alert-icon">ℹ️</div>
          <div class="alert-body">
            <div class="alert-name">异常姿态提示</div>
            <div class="alert-time">2024-02-27 · 卧室 · 误报</div>
          </div>
          <div class="alert-level level-low">低级</div>
        </div>
      </div>
    `;
  }

  const healthGrid = document.querySelector('#page-hardware .health-grid');
  let tongueCard = document.querySelector('#page-hardware .tongue-card');
  if (!tongueCard && healthGrid) {
    tongueCard = document.createElement('div');
    tongueCard.className = 'tongue-card';
    healthGrid.appendChild(tongueCard);
  }
  if (tongueCard) {
    tongueCard.innerHTML = `
      <div class="section-label">👅 AI 舌诊分析</div>
      <div class="tongue-video-wrap">
        <video class="tongue-video-player" src="舌苔.mp4" autoplay muted loop playsinline controls preload="metadata"></video>
      </div>
      <div class="tongue-video-tip">播放本地舌苔示例视频，便于在健康守护页面直接查看舌诊演示内容。</div>
    `;
  }
}

function rebuildReportStaticSections() {
  const reportCharts = document.querySelector('#page-report .report-charts');
  if (reportCharts) {
    reportCharts.innerHTML = `
      <div class="chart-card">
        <div class="chart-card-title">情绪趋势</div>
        <div class="trend-wrap"><canvas id="trendChart"></canvas></div>
      </div>
      <div class="chart-card">
        <div class="chart-card-title">情绪分布</div>
        <div class="donut-wrap">
          <div class="donut-canvas-wrap"><canvas id="donutChart"></canvas></div>
          <div class="donut-legend" id="donutLegend"></div>
        </div>
      </div>
    `;
  }

  const reportBottom = document.querySelector('#page-report .report-bottom');
  if (reportBottom) {
    reportBottom.innerHTML = `
      <div class="chart-card">
        <div class="chart-card-title">💡 智能洞察</div>
        <div class="insights-list">
          <div class="insight-item" onclick="toggleInsightDetails(this)">
            <div class="insight-icon">📈</div>
            <div class="insight-text">本周情绪整体向好，周三出现短暂低谷，可能与工作压力有关。</div>
          </div>
          <div class="insight-details">
            <div class="insight-details-content">
              <span>周三情绪低谷原因：</span>
              <span>• 工作任务繁重</span>
              <span>• 截止日期临近</span>
              <span>• 缺乏休息时间</span>
            </div>
          </div>
          <div class="insight-item" onclick="toggleInsightDetails(this)">
            <div class="insight-icon">🌙</div>
            <div class="insight-text">你通常在晚间 9 点到 10 点更适合进行放松对话，可安排为固定舒缓时段。</div>
          </div>
          <div class="insight-details">
            <div class="insight-details-content">
              <span>放松对话内容建议：</span>
              <span>• 温和的音乐欣赏</span>
              <span>• 冥想呼吸练习</span>
              <span>• 愉快的回忆分享</span>
            </div>
          </div>
          <div class="insight-item" onclick="toggleInsightDetails(this)">
            <div class="insight-icon">🧘</div>
            <div class="insight-text">焦虑指数较上周下降，说明持续陪伴对情绪调节已经产生明显效果。</div>
          </div>
          <div class="insight-details">
            <div class="insight-details-content">
              <span>焦虑指数变化：</span>
              <span>• 上周：65</span>
              <span>• 本周：42</span>
              <span>• 下降幅度：35%</span>
            </div>
          </div>
        </div>
      </div>
      <div class="chart-card">
        <div class="chart-card-title">📝 近期对话</div>
        <div class="conv-list">
          <div class="conv-row" onclick="openCompanionChat()"><div class="conv-emo">😊</div><div class="conv-body"><div class="conv-title">关于工作压力的对话</div><div class="conv-meta"><span>今天</span><span>18 分钟</span></div></div><div class="conv-score">88</div></div>
          <div class="conv-row" onclick="openCompanionChat()"><div class="conv-emo">😌</div><div class="conv-body"><div class="conv-title">家人相处问题</div><div class="conv-meta"><span>昨天</span><span>12 分钟</span></div></div><div class="conv-score">74</div></div>
          <div class="conv-row" onclick="openCompanionChat()"><div class="conv-emo">🤔</div><div class="conv-body"><div class="conv-title">对未来的困惑</div><div class="conv-meta"><span>3 天前</span><span>25 分钟</span></div></div><div class="conv-score">62</div></div>
          <div class="conv-row" onclick="openCompanionChat()"><div class="conv-emo">🎉</div><div class="conv-body"><div class="conv-title">分享今天的开心事</div><div class="conv-meta"><span>4 天前</span><span>8 分钟</span></div></div><div class="conv-score">95</div></div>
        </div>
      </div>
    `;
  }
}

function rebuildProfileStaticSections() {
  const avatarCard = document.querySelector('#page-profile .profile-avatar-card');
  if (avatarCard) {
    avatarCard.innerHTML = `
      <div class="pf-avatar">😊</div>
      <div class="pf-name">小李</div>
      <div class="pf-sub">加入 42 天 · 气虚体质</div>
      <div class="pf-badges">
        <span class="pf-badge" title="连续打卡">🔥</span>
        <span class="pf-badge" title="情绪达人">🎖️</span>
        <span class="pf-badge" title="健康先锋">🩺</span>
      </div>
    `;
  }

  const navList = document.querySelector('#page-profile .profile-nav-list');
  if (navList) {
    navList.innerHTML = `
      <div class="pf-nav-item active" onclick="showPfPanel('info',this)"><span class="pf-nav-icon">👤</span>个人资料</div>
      <div class="pf-nav-item" onclick="showPfPanel('hist',this)"><span class="pf-nav-icon">💬</span>对话历史</div>
      <div class="pf-nav-item" onclick="showPfPanel('ach',this)"><span class="pf-nav-icon">🏆</span>我的成就</div>
      <div class="pf-nav-item" onclick="showPfPanel('pref',this)"><span class="pf-nav-icon">⚙️</span>偏好设置</div>
      <div class="pf-nav-item" onclick="showPfPanel('dh',this)"><span class="pf-nav-icon">🤖</span>数字人配置</div>
    `;
  }

  const profileContent = document.querySelector('#page-profile .profile-content');
  if (profileContent) {
    profileContent.innerHTML = `
      <div class="pf-panel active" id="pfpanel-info">
        <div class="info-form">
          <div class="section-label" style="margin-bottom:18px">基本信息</div>
          <div class="form-grid">
            <div class="form-field"><div class="form-label">昵称</div><input class="form-input" value="小李" /></div>
            <div class="form-field"><div class="form-label">年龄</div><input class="form-input" value="67" /></div>
            <div class="form-field"><div class="form-label">联系电话</div><input class="form-input" value="138****8888" /></div>
            <div class="form-field"><div class="form-label">紧急联系人</div><input class="form-input" value="李明（儿子）" /></div>
          </div>
          <div class="section-label" style="margin-top:22px;margin-bottom:8px">情感画像</div>
          <div class="radar-wrap"><canvas id="radarChart"></canvas></div>
          <button class="btn btn-primary" style="margin-top:16px">保存修改</button>
        </div>
      </div>
      <div class="pf-panel" id="pfpanel-hist">
        <div class="card">
          <div class="section-label">全部对话记录</div>
          <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap">
            <input class="form-input" style="flex:1;min-width:160px" placeholder="搜索关键词…" />
            <select class="form-input" style="width:120px"><option>全部情绪</option><option>愉悦</option><option>平静</option><option>焦虑</option></select>
          </div>
          <div class="conv-list">
            <div class="conv-row"><div class="conv-emo">😊</div><div class="conv-body"><div class="conv-title">关于工作压力的对话</div><div class="conv-meta"><span>2024-03-18</span><span>18 分钟</span><span style="color:var(--sage)">愉悦</span></div></div><div style="display:flex;gap:6px"><button class="icon-btn" title="继续">▶</button><button class="icon-btn" title="删除">🗑</button></div></div>
            <div class="conv-row"><div class="conv-emo">😌</div><div class="conv-body"><div class="conv-title">家人相处问题</div><div class="conv-meta"><span>2024-03-17</span><span>12 分钟</span><span style="color:var(--sage)">平静</span></div></div><div style="display:flex;gap:6px"><button class="icon-btn" title="继续">▶</button><button class="icon-btn" title="删除">🗑</button></div></div>
            <div class="conv-row"><div class="conv-emo">🤔</div><div class="conv-body"><div class="conv-title">对未来的困惑</div><div class="conv-meta"><span>2024-03-15</span><span>25 分钟</span><span style="color:#965f2a">思虑</span></div></div><div style="display:flex;gap:6px"><button class="icon-btn" title="继续">▶</button><button class="icon-btn" title="删除">🗑</button></div></div>
          </div>
        </div>
      </div>
      <div class="pf-panel" id="pfpanel-ach">
        <div class="card">
          <div class="section-label">我的成就</div>
          <div class="achievement-grid">
            <div class="ach-item"><div class="ach-icon">🔥</div><div class="ach-name">7 日连续打卡</div></div>
            <div class="ach-item"><div class="ach-icon">💬</div><div class="ach-name">首次深度对话</div></div>
            <div class="ach-item"><div class="ach-icon">👅</div><div class="ach-name">舌诊初体验</div></div>
            <div class="ach-item"><div class="ach-icon">🌟</div><div class="ach-name">情绪达人</div></div>
            <div class="ach-item"><div class="ach-icon">🤖</div><div class="ach-name">AI 助手玩家</div></div>
            <div class="ach-item"><div class="ach-icon">🛡️</div><div class="ach-name">安全守护者</div></div>
            <div class="ach-item locked"><div class="ach-icon">🏅</div><div class="ach-name">月度达人</div></div>
            <div class="ach-item locked"><div class="ach-icon">✨</div><div class="ach-name">情感专家</div></div>
          </div>
        </div>
      </div>
      <div class="pf-panel" id="pfpanel-pref">
        <div class="toggle-list">
          <div class="toggle-row">
            <div class="toggle-label"><div class="toggle-name">每日情绪摘要</div><div class="toggle-desc">每天早晨推送情绪概览与调理建议</div></div>
            <label class="toggle-sw"><input type="checkbox" checked /><div class="toggle-track"></div></label>
          </div>
          <div class="toggle-row">
            <div class="toggle-label"><div class="toggle-name">告警通知</div><div class="toggle-desc">检测到跌倒或异常时立即通知紧急联系人</div></div>
            <label class="toggle-sw"><input type="checkbox" checked /><div class="toggle-track"></div></label>
          </div>
          <div class="toggle-row">
            <div class="toggle-label"><div class="toggle-name">语音交互优先</div><div class="toggle-desc">对话时优先使用语音输入和语音播报</div></div>
            <label class="toggle-sw"><input type="checkbox" /><div class="toggle-track"></div></label>
          </div>
          <div class="toggle-row">
            <div class="toggle-label"><div class="toggle-name">深色模式</div><div class="toggle-desc">夜间自动切换深色主题（开发中）</div></div>
            <label class="toggle-sw"><input type="checkbox" /><div class="toggle-track"></div></label>
          </div>
        </div>
      </div>
      <div class="pf-panel" id="pfpanel-dh">
        <div class="card">
          <div class="section-label">选择数字人形象</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px">
            <div style="border:2px solid var(--warm);border-radius:var(--r-md);padding:16px;text-align:center;cursor:pointer">
              <div style="font-size:28px;margin-bottom:6px">👩</div>
              <div style="font-size:12px;font-weight:600;color:var(--ink)">小暖</div>
              <div style="font-size:10px;color:var(--ink3)">温柔耐心型</div>
            </div>
            <div style="border:2px solid var(--cream3);border-radius:var(--r-md);padding:16px;text-align:center;cursor:pointer;opacity:.7">
              <div style="font-size:28px;margin-bottom:6px">🧑</div>
              <div style="font-size:12px;font-weight:600;color:var(--ink)">小安</div>
              <div style="font-size:10px;color:var(--ink3)">冷静理性型</div>
            </div>
            <div style="border:2px solid var(--cream3);border-radius:var(--r-md);padding:16px;text-align:center;cursor:pointer;opacity:.7">
              <div style="font-size:28px;margin-bottom:6px">✨</div>
              <div style="font-size:12px;font-weight:600;color:var(--ink)">星宝</div>
              <div style="font-size:10px;color:var(--ink3)">活泼开朗型</div>
            </div>
          </div>
          <div class="section-label">对话风格</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">
            <button class="chip" style="border:1.5px solid var(--warm);color:var(--warm)">温柔陪伴</button>
            <button class="chip">理性分析</button>
            <button class="chip">幽默有趣</button>
            <button class="chip">简洁高效</button>
          </div>
          <button class="btn btn-primary">保存配置</button>
        </div>
      </div>
    `;
  }
}

function repairVisibleText() {
  const setText = (selector, text) => {
    const node = document.querySelector(selector);
    if (node) node.textContent = text;
  };

  const setHTML = (selector, html) => {
    const node = document.querySelector(selector);
    if (node) node.innerHTML = html;
  };

  const setTexts = (selector, texts) => {
    document.querySelectorAll(selector).forEach((node, index) => {
      if (texts[index] !== undefined) {
        node.textContent = texts[index];
      }
    });
  };

  document.title = '银龄通——基于具身智能的三维空间情感陪护系统';

  setHTML('.nav-logo', '银龄通 <span>智能情感陪护系统</span>');
  setText('#nav-login', '登录');
  setText('#nav-brief', '📘 简介');
  setText('#nav-chat', '💬 陪伴对话');
  setText('#nav-agent', '🤖 智能助手');
  setText('#nav-hardware', '🛡️ 健康守护');
  setText('#nav-report', '📊 情绪报告');
  setText('#nav-profile', '👤 个人中心');

  setTexts('.hero-eyebrow .badge', ['情感陪伴', '智能助手', '健康守护']);
  setHTML('.hero-title', '<span class="accent">银龄通</span>，陪伴<span class="accent">无处不在</span>的你');
  setText('.hero-subtitle', '基于具身智能的三维空间情感陪护系统——融合数字人情感对话、GUI Agent 智能助手与硬件健康感知，构建全场景身心守护体系。');
  setText('.btn-companion', '数字人陪伴对话');
  setTexts('.hero-stat-label', ['融合维度', '全天守护', '情绪维度', '驱动引擎']);

  setText('.three-worlds .section-eyebrow', '三位一体解决方案');
  setText('.three-worlds .section-title', '陪伴 · 助手 · 守护，全域关怀');
  setText('.three-worlds .section-subtitle', '银龄通将情感陪护延伸至生活的每一个维度，让科技真正感知、理解并服务于你。');
  setTexts('.world-card .wc-title', ['情感陪伴', '智能助手', '健康守护']);
  setTexts('.world-card .wc-desc', [
    '通过多模态拟真交互，提供深度情感陪伴与心理支持，让用户感受到真实、温暖且持续的理解。',
    '利用 GUI Agent 自动化能力，帮助用户高效完成数字任务，把更多精力留给真正重要的生活。',
    '结合智能硬件与感知能力，提供实时健康守护与风险提醒，守护每一刻的安心。'
  ]);
  setTexts('.world-card .wc-btn', ['进入对话 →', '体验助手 →', '查看守护 →']);
  const worldFeatures = document.querySelectorAll('.world-card .wc-features');
  if (worldFeatures[0]) {
    worldFeatures[0].innerHTML = '<li>数字人深度情感对话</li><li>多模态情绪识别分析</li><li>专业心理支持建议</li><li>个性化情感档案追踪</li>';
  }
  if (worldFeatures[1]) {
    worldFeatures[1].innerHTML = '<li>自然语言任务下达</li><li>GUI Agent 自动化执行</li><li>跨应用流程编排</li><li>任务执行可视化回放</li>';
  }
  if (worldFeatures[2]) {
    worldFeatures[2].innerHTML = '<li>跌倒检测与紧急告警</li><li>AI 中医舌诊分析</li><li>体征数据实时监测</li><li>紧急联系人一键通知</li>';
  }

  setText('.home-features .section-eyebrow', '核心技术');
  setText('.home-features .section-title', '技术驱动，温度为先');
  setTexts('.feat-title', ['多模态情绪计算', '数字人交互引擎', 'GUI Agent 编排', '边缘计算感知', 'AI 中医舌诊', '三域数据融合']);
  setTexts('.feat-desc', [
    '融合语音、文本与表情等多通道情绪信号，实时理解用户状态并给出更准确的响应。',
    '通过数字人驱动引擎实现自然流畅的面部表情、语音与动作协同交互。',
    '依靠视觉理解与界面操作能力，自主完成复杂 GUI 任务并实时反馈进度。',
    '将关键感知与检测能力部署在端侧，获得更快响应与更高隐私安全性。',
    '基于计算机视觉分析舌象颜色与形态，为中医体质判断提供辅助建议。',
    '融合情感、数字行为与健康数据，构建更完整的全息用户画像。'
  ]);

  setText('.home-cta h2', '开启全天候智能陪护之旅');
  setText('.home-cta p', '让银龄通成为您生活中的情感伙伴、智能助手与健康守护者。');
  setTexts('.home-cta .btn', ['开始对话', '个人中心']);
  setText('.footer-logo', '银龄通');
  setTexts('.site-footer p', ['基于具身智能的三维空间情感陪护系统', '© 2024 银龄通智能 · 保留所有权利']);
  setTexts('.footer-links a', ['关于我们', '使用指南', '隐私政策', '联系我们']);

  setText('.sidebar-title', '对话记录');
  setText('.sidebar-head .icon-btn', '+');
  setText('.dh-label', '● 数字人实时画面');
  setHTML('.dh-placeholder p', '数字人画面接入区<br><span style="font-size:9px;opacity:.6">后续可替换为实时数字人视频流或 WebRTC 画面。</span>');
  setText('#micStatus', '待机中');
  setTexts('.chat-center .btn', ['女数字人', '男数字人']);
  setText('.chat-head-title', '与银龄通对话');
  setText('.chat-head-sub', '今天第 3 次对话 · 已持续 12 分钟');
  setTexts('#historyList .hist-name', ['关于最近的压力', '家人相处问题', '工作中的困惑', '对未来的期待']);
  setTexts('#historyList .hist-time', ['今天 14:32', '昨天', '3 天前', '上周']);
  setTexts('#historyList .hist-emo', ['平静', '愉悦', '思虑', '期待']);
  setTexts('.quick-chips .chip', ['😊 心情不好', '🤍 想倾诉', '😴 睡眠困扰', '🎉 分享好事']);
  const chatInput = document.getElementById('chatInput');
  if (chatInput) chatInput.placeholder = '说点什么…';
  setText('.send-btn', '→');
  setTexts('#chatMsgs .msg-bubble', [
    '你好！我是银龄通，今天有什么想聊的吗？',
    '最近工作压力有点大，睡眠也不太好。',
    '我理解，工作压力影响睡眠很常见。能告诉我是什么让你感到特别紧张吗？'
  ]);

  setText('.agent-sidebar-title', '任务历史');
  setText('.agent-sidebar-sub', '近 7 天共 12 条任务');
  setTexts('.task-name', ['查询明天天气并提醒出行', '帮我订今晚的外卖', '预约周五的社区医院', '发送节日问候给家人', '查看银行账单']);
  setTexts('.task-time', ['今天 14:20', '今天 12:05', '昨天', '3 天前', '4 天前']);
  setTexts('.task-status', ['进行中', '已完成', '已完成', '已完成', '已完成']);

  setText('.agent-head-title', '🎯 GUI Agent · 智能任务助手');
  setText('.agent-head-sub', '用自然语言描述任务，银龄通会调用后端 API 并实时展示执行过程。');
  const agentInput = document.getElementById('agentInput');
  if (agentInput) agentInput.placeholder = '告诉我你想做什么，比如：帮我订高铁票';
  setText('.agent-input-wrap .btn', '执行 →');
  setTexts('.shortcut-tags .stag', ['🍱 点外卖', '📅 预约挂号', '☀️ 查询天气', '💬 发送消息', '🗓 查看日历', '🛒 网上购物']);
  setText('.exec-task-name', '🌤 查询明天天气并提醒出行');
  setText('.exec-badge', '进行中');

  setText('#page-hardware .camera-title', '📷 跌倒检测 · 实时监控');
  setTexts('#page-hardware .mini-stat-label', ['今日告警', '本月告警']);
  setText('#page-hardware .section-label', '📋 历史告警记录');

  setText('#page-report .report-title-block h2', '情绪健康报告');
  setText('#page-report .report-title-block p', '基于对话与行为的多维分析');

  setTexts('#page-report .chart-card-title', ['情绪趋势', '情绪分布', '💡 智能洞察', '📝 近期对话']);

  setText('#page-profile .pf-name', '小李');
  setText('#page-profile .pf-sub', '加入 42 天 · 气虚体质');
  setTexts('#page-profile .pf-nav-item', ['👤 个人资料', '💬 对话历史', '🏆 我的成就', '⚙️ 偏好设置', '🤖 数字人配置']);

  rebuildHomeStaticSections();
  rebuildChatStaticSections();
  rebuildAgentStaticSections();
  rebuildHardwareStaticSections();
  rebuildReportStaticSections();
  rebuildProfileStaticSections();
  bindAgentInput();
}

function scrollToBrief() {
  // 先切换到首页
  showPage('home');
  // 然后滚动到简讯部分
  const briefSection = document.getElementById('brief-section');
  if (briefSection) {
    briefSection.scrollIntoView({ behavior: 'smooth' });
  }
}

normalizePageStructure();
repairVisibleText();

// 确保图表元素存在后再初始化
setTimeout(() => {
  // 检查URL哈希值并显示相应页面
  const hash = window.location.hash.substring(1);
  if (hash) {
    // 检查哈希值是否对应一个有效的页面
    const validPages = ['home', 'chat', 'agent', 'message', 'hardware', 'report', 'profile'];
    if (validPages.includes(hash)) {
      showPage(hash);
    } else {
      showPage('home');
    }
  } else {
    showPage('home');
  }

  // 额外延迟确保页面结构完全稳定
  setTimeout(() => {
    // 如果当前页面是 report 或 profile，重新初始化图表
    if (hash === 'report' || window.location.hash.substring(1) === 'report') {
      console.log('页面结构稳定，初始化图表');
      initReportCharts();
    } else if (hash === 'profile' || window.location.hash.substring(1) === 'profile') {
      console.log('页面结构稳定，初始化雷达图');
      initRadar();
    }
  }, 200);
}, 100);

// Login Modal Functions
function openLoginModal() {
  document.getElementById('loginModal').classList.add('open');
}

function closeLoginModal() {
  document.getElementById('loginModal').classList.remove('open');
  // 清空输入框
  document.getElementById('login-username').value = '';
  document.getElementById('login-password').value = '';
}

function openModeModal() {
  document.getElementById('modeModal').classList.add('open');
}

function closeModeModal() {
  document.getElementById('modeModal').classList.remove('open');
}

function handleLogin() {
  const username = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;
  
  // 简单验证（实际应用中应该调用后端API）
  if (!username || !password) {
    alert('请输入账号和密码');
    return;
  }
  
  // 模拟登录成功，关闭登录弹窗，打开模式选择弹窗
  closeLoginModal();
  openModeModal();
}

function openForgotPasswordModal() {
  closeLoginModal();
  document.getElementById('forgotModal').classList.add('open');
}

function closeForgotPasswordModal() {
  document.getElementById('forgotModal').classList.remove('open');
  document.getElementById('forgot-email').value = '';
}

function handleForgotPassword() {
  const account = document.getElementById('forgot-email').value;
  if (!account) {
    alert('请输入账号或手机号');
    return;
  }
  alert('已向您的账号发送重置链接，请在邮箱或短信中查收。');
  closeForgotPasswordModal();
}

function openRegisterModal() {
  closeLoginModal();
  document.getElementById('registerModal').classList.add('open');
}

function closeRegisterModal() {
  document.getElementById('registerModal').classList.remove('open');
  document.getElementById('register-username').value = '';
  document.getElementById('register-password').value = '';
}

function handleRegister() {
  const username = document.getElementById('register-username').value;
  const password = document.getElementById('register-password').value;
  if (!username || !password) {
    alert('请输入账号和密码');
    return;
  }
  alert('注册成功，请使用新账号登录。');
  closeRegisterModal();
}

function selectMode(mode) {
  closeModeModal();
  
  // 根据选择的模式执行不同的操作
  if (mode === 'family') {
    alert('已选择家属模式，即将跳转到家属管理页面');
    // 可以在这里添加跳转到家属模式页面的逻辑
    showPage('profile');
  } else if (mode === 'elder') {
    alert('已选择老年模式，正在跳转到数字人对话系统');
    window.location.href = 'batch_video.html?mode=elder';
  }
}
