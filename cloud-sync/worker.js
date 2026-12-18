/**
 * 钱去哪了 · 喵记账 私有云端自动记账与双端同步服务 (Cloudflare Worker 单文件版)
 *
 * 零外部依赖，可直接复制整份文件粘贴到 Cloudflare Workers 网页编辑器部署！
 * 所需配置（Cloudflare Worker 设置中仅需配 2 项）：
 *   1. KV 命名空间绑定：变量名填 LEDGER_KV
 *   2. 环境变量/密钥：变量名填 SYNC_TOKEN，值填你自定义的私密口令（例如 miao2026888）
 *   3. （可选 · 多人独立分账本）：再添加 SYNC_TOKEN_2（可配到 SYNC_TOKEN_5），
 *      不同口令自动读写各自完全独立的账本，共用同一个 Worker 与域名、互不串账！
 *
 * 开放接口：
 *   GET  /              -> 服务状态页（不泄露任何账单数据）
 *   GET  /api/ping      -> 验证口令与 KV 绑定（需携带 X-Sync-Token 或 ?token=...）
 *   POST /api/ingest    -> 接收 iOS 27「通知」自动化 / 短信 / Apple Pay 自动记账推送
 *   POST /api/sync      -> iPhone PWA 与安卓 App 双向无冲突账单同步
 *   GET  /api/debug     -> 查看当前账本最近 15 条推送解析日志
 */

const KV_KEY = 'ledger:main';
const MAX_TOMBSTONES = 2000;
const CN_OFFSET_MS = 8 * 60 * 60 * 1000;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Sync-Token',
  'Access-Control-Max-Age': '86400'
};

function jsonRes(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS
    }
  });
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function fmtChinaDate(tsMs) {
  const d = new Date((Number(tsMs) || Date.now()) + CN_OFFSET_MS);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

function toNum(s) {
  const v = parseFloat(String(s || '').replace(/,/g, ''));
  return Number.isFinite(v) && v > 0 && v < 10000000 ? round2(v) : null;
}

function safeEqual(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (!sa || sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

function extractToken(request, url, bodyObj) {
  const h = request.headers.get('X-Sync-Token') || request.headers.get('x-sync-token');
  if (h) return h.trim();
  const auth = request.headers.get('Authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  const q = url.searchParams.get('token');
  if (q) return q.trim();
  if (bodyObj && typeof bodyObj.token === 'string') return bodyObj.token.trim();
  return '';
}

function resolveLedgerAuth(env, token) {
  const slots = [];
  if (env.SYNC_TOKEN) slots.push({ token: String(env.SYNC_TOKEN).trim(), book: 'main', kvKey: KV_KEY });
  for (let i = 2; i <= 5; i++) {
    const val = env[`SYNC_TOKEN_${i}`];
    if (val && String(val).trim()) {
      slots.push({ token: String(val).trim(), book: `user${i}`, kvKey: `ledger:user${i}` });
    }
  }
  if (env.SYNC_TOKENS) {
    for (const part of String(env.SYNC_TOKENS).split(',')) {
      const idx = part.indexOf(':');
      if (idx <= 0) continue;
      const tk = part.slice(0, idx).trim();
      const bk = part.slice(idx + 1).trim().replace(/[^a-zA-Z0-9_-]/g, '');
      if (tk && bk) slots.push({ token: tk, book: bk, kvKey: `ledger:${bk}` });
    }
  }
  if (!slots.length) return { configured: false, matched: null };
  for (const s of slots) {
    if (safeEqual(token, s.token)) return { configured: true, matched: s };
  }
  return { configured: true, matched: null };
}

function genTxId() {
  return 'tx_' + Date.now().toString(36) + 'c' + Math.random().toString(36).slice(2, 6);
}

/* ==================== CHINESE BANK / WALLET NOTIFICATION PARSER ==================== */

const NOISE_RE = /(?:验证码|动态密码|校验码|奖品|中奖|体验金|理财体验|理财产品|现金类理财|立减金|代金券|优惠券|满减券|消费券|免息券|加息券|抵扣券|话费券|刷卡金|返现券|卡券|红包雨|最高领|免费领|红包待使用|点击领取|立即领取|去领取|抽奖|理财推荐|七日年化|预期收益|可借额度|最高可借|授信额度|额度提升|借款|贷款|账单分期|最低还款|广告|立即查看优惠|待领取|账单已出|还款提醒|最后还款日|账单金额|本月账单|待还金额|应还金额|信用卡账单|积分即将过期|余额不足|支付失败|扣款失败|交易失败|转账失败|付款失败|权益已到账)/;
const TX_ACTION_RE = /(?:支付|付款|消费|支出|支取|扣款|扣费|刷卡|转出|汇出|转账|收款(?!码|方|人(?!民币))|收入|入账|到账|存入|汇入|转入|退款|退回|工资|薪资|发薪|代发|报销|结息|分红|交易(?:提醒|成功|完成|金额)|动账(?:提醒|通知)|(?:金额|人民币|RMB|CNY|[¥￥])\s*[+-]\s*\d)/i;
const AMOUNT_PRESENT_RE = /(?:[¥￥]\s*\d+(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:,\d{3})*(?:\.\d{1,2})?\s*元|人民币\s*[+-]?\s*\d+|金额\s*[:：]?\s*[+-]?\s*\d+)/;

const EXPENSE_RULES = [
  ['food', ['瑞幸', 'luckin', '星巴克', '幸运咖', '库迪', '蜜雪', '喜茶', '霸王茶姬', '奈雪', '古茗', '茶百道', '一点点', '沪上阿姨', '咖啡', '奶茶', '麦当劳', '肯德基', 'kfc', '汉堡', '必胜客', '美团外卖', '饿了么', '美团', '餐饮', '饭店', '餐厅', '火锅', '烧烤', '麻辣烫', '拉面', '米线', '沙县', '早餐', '午餐', '晚餐', '食堂', '面包', '蛋糕', '水果', '生鲜', '盒马', '叮咚', '朴朴', '钱大妈', '便利店', '全家', '罗森', '7-eleven', '711', '零食', '海底捞', '绝味']],
  ['transport', ['滴滴', '高德', '打车', '网约车', '出租车', '地铁', '公交', '羊城通', '一卡通', '通卡', '12306', '铁路', '高铁', '火车', '机票', '航空', '携程', '去哪儿', '飞猪', '同程', '加油', '中石化', '中石油', '壳牌', '充电桩', '特来电', '星星充电', '停车', '高速', 'etc', '哈啰', '青桔', '单车', '顺风车']],
  ['shopping', ['淘宝', '天猫', '京东', '拼多多', '唯品会', '得物', '小红书', '抖音电商', '山姆', '沃尔玛', '永辉', '大润发', '华润万家', '超市', '名创优品', '屈臣氏', '无印良品', '优衣库', 'zara', 'nike', 'adidas', '小米', '苹果', 'apple', '华为', '迪卡侬', '宜家', '美妆', '服饰', '数码', '快递', '顺丰', '菜鸟']],
  ['housing', ['房租', '租金', '自如', '链家', '贝壳', '物业', '水费', '电费', '燃气', '煤气', '暖气', '供电', '水务', '宽带', '中国移动', '中国联通', '中国电信', '话费', '充值', '通信', '手机费']],
  ['entertainment', ['猫眼', '淘票票', '电影', '影城', '影院', 'bilibili', 'b站', '爱奇艺', '腾讯视频', '优酷', '芒果tv', '网易云音乐', 'qq音乐', 'spotify', 'steam', '腾讯游戏', '网易游戏', '米哈游', '原神', '王者荣耀', 'ktv', '剧本杀', '密室', '游乐场', '景区', '门票', '酒店', '民宿', '健身', 'keep']],
  ['health', ['医院', '诊所', '门诊', '体检', '药房', '药店', '大药房', '海王星辰', '老百姓大药房', '益丰', '叮当快药', '挂号', '牙科', '口腔', '眼科', '医疗', '医保']],
  ['education', ['打印', '复印', '图文', '当当', '书店', '得到', '极客时间', '知乎', '课程', '培训', '考试', '报名', '学费', '文具', 'kindle', '微信读书', 'chatgpt', 'openai', 'claude', 'cursor', 'github']],
  ['social', ['红包', '转账', '礼金', '份子', '鲜花', '花店', '礼品', '礼物', '请客', '聚餐', '公益', '捐赠']]
];

const INCOME_RULES = [
  ['salary', ['工资', '薪资', '发薪', '奖金', '年终奖', '绩效', '补贴', '津贴', '代发']],
  ['freelance', ['兼职', '稿费', '外包', '咨询费', '劳务', '报酬', '分佣', '返佣', '提成']],
  ['invest', ['理财', '基金', '股票', '分红', '利息', '结息', '余额宝收益', '零钱通收益', '收益', '赎回']]
];

function classifyTx(type, text, customRules = []) {
  const hay = String(text || '').toLowerCase();
  if (Array.isArray(customRules)) {
    for (const r of customRules) {
      if (r && r.type === type && r.keyword && hay.includes(String(r.keyword).toLowerCase())) {
        return { categoryId: r.categoryId, confidence: 'high' };
      }
    }
  }
  const rules = type === 'income' ? INCOME_RULES : EXPENSE_RULES;
  for (const [catId, kws] of rules) {
    for (const kw of kws) {
      if (hay.includes(kw)) return { categoryId: catId, confidence: 'high' };
    }
  }
  return { categoryId: type === 'income' ? 'other_inc' : 'other_exp', confidence: 'low' };
}

function normalizeText(raw) {
  return String(raw || '')
    .replace(/\u00a0/g, ' ')
    .replace(/￥/g, '¥')
    .replace(/：/g, ':')
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/，/g, ',')
    .replace(/[−–—]/g, '-')
    .trim();
}

function extractDateChina(text, tsMs) {
  const cnNow = new Date((Number(tsMs) || Date.now()) + CN_OFFSET_MS);
  const mFull = text.match(/(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
  if (mFull) return `${mFull[1]}-${pad2(Number(mFull[2]))}-${pad2(Number(mFull[3]))}`;
  const mMD = text.match(/(\d{1,2})月(\d{1,2})[日号]/);
  if (mMD) {
    const mo = Number(mMD[1]);
    const da = Number(mMD[2]);
    if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31) {
      let yr = cnNow.getUTCFullYear();
      if (mo > cnNow.getUTCMonth() + 2) yr -= 1;
      return `${yr}-${pad2(mo)}-${pad2(da)}`;
    }
  }
  return fmtChinaDate(tsMs);
}

function extractAmount(text) {
  const cleaned = text
    .replace(/(?:您?账户|尾号|卡号后四位|末四位)\s*\d{2,6}/g, ' ')
    .replace(/\(\d{4}\)/g, ' ')
    .replace(/(?:交易单号|商户单号|订单号|订单编号|流水号|单号|参考号|卡号)\s*[:\s]*[A-Za-z0-9_-]{6,}/g, ' ')
    .replace(/\b\d{9,}\b/g, ' ')
    .replace(/\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}日?/g, ' ')
    .replace(/\d{1,2}月\d{1,2}[日号]/g, ' ')
    .replace(/\d{1,2}:\d{2}(?::\d{2})?/g, ' ')
    .replace(/\d{1,2}时\d{1,2}分(?:\d{1,2}秒)?/g, ' ')
    .replace(/(?:当前|可用|账户|卡内|交易后|活期|剩余)?(?:余额|可用额度|信用额度|总额度|额度|积分|金币|团购神券|神券|优惠券|活动优惠|商家优惠|平台优惠|店铺优惠|立减金?|已优惠|优惠|抵扣|减免|满减|原价|手续费|汇率)\s*[:为]?\s*(?:人民币|RMB|CNY|[¥$€£])?\s*[+-]?\s*[¥$€£]?\s*\d+(?:,\d{3})*(?:\.\d{1,2})?\s*元?/gi, ' ')
    .replace(/\d+(?:\.\d+)?%/g, ' ');

  let m = cleaned.match(/([+-]?)\s*[¥$€£]\s*([+-]?)\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/);
  if (m) { const a = toNum(m[3]); if (a) return { amount: a, sign: m[1] || m[2] || '' }; }

  m = cleaned.match(/(?:消费|支出|支取|付款|实付款?|快捷支付|网上支付|条码支付|支付|扣款|扣费|转账|转出|汇出|收入|入账|到账|存入|收到|收款(?!方)|退款|退回|报销|共计|合计|金额|应付|总计)[^\d¥+\-\n]{0,12}(?:人民币|RMB|CNY|[¥$€£])?\s*([+-]?)\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*元?/i);
  if (m) { const a = toNum(m[2]); if (a) return { amount: a, sign: m[1] || '' }; }

  m = cleaned.match(/(?:人民币|RMB|CNY)\s*([+-]?)\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i);
  if (m) { const a = toNum(m[2]); if (a) return { amount: a, sign: m[1] || '' }; }

  m = cleaned.match(/([+-]?)\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:元|块钱|块)/);
  if (m) { const a = toNum(m[2]); if (a) return { amount: a, sign: m[1] || '' }; }

  return null;
}

function detectType(text, sign) {
  if (sign === '+') return 'income';
  if (sign === '-') return 'expense';
  const hasExp = /(?:支付成功|付款成功|实付|快捷支付|网上支付|条码支付|扫码支付|网联消费|消费|支出|支取|扣款|扣费|转出|付款给)/.test(text);
  const hasInc = /(?:已收钱|收款成功|收款(?!方)|收入|入账|到账|存入|收到|发薪|发工资|工资|薪资|报销|退款|退回|返现|收益|分红|理赔)/.test(text);
  if (hasInc && !hasExp) return 'income';
  return 'expense';
}

function detectAccount(text, appName) {
  const hay = `${appName || ''}\n${text}`;
  if (/(?:在|通过|\(|（)\s*支付宝(?:快捷支付|条码支付|消费|支付|\)|）|-)/.test(hay) || /支付宝快捷支付/.test(hay)) return '支付宝';
  if (/(?:在|通过|\(|（)\s*(?:财付通|微信)(?:快捷支付|条码支付|消费|支付|转账|\)|）|-)/.test(hay) || /(?:财付通|微信)快捷支付/.test(hay)) return '微信支付';
  if (/花呗|花贝/.test(hay)) return '支付宝';
  if (/信用卡|贷记卡|龙卡信用卡|掌上生活/.test(hay)) return '信用卡';
  if (/储蓄卡|借记卡/.test(hay)) return '储蓄卡';
  if (/支付宝|余额宝/.test(hay)) return '支付宝';
  if (/微信|零钱通|零钱|财付通/.test(hay)) return '微信支付';
  if (/apple\s*pay/i.test(hay)) return '信用卡';
  if (/(?:招商|工商|建设|农业|中国|交通|邮储|平安|中信|光大|民生|浦发|兴业|广发|华夏|北京|上海|宁波|掌上)银行|招行|建行|农行|工行|中行/.test(hay)) {
    return '储蓄卡';
  }
  return '储蓄卡';
}

function inferChannel(appName, text) {
  const a = String(appName || '').toLowerCase();
  if (a.includes('微信') || a.includes('wechat') || a.includes('tencent.mm') || a.includes('支付宝') || a.includes('alipay')) {
    return 'wallet';
  }
  if (!a && /^(?:微信支付|支付宝)/.test(String(text || '').trim())) {
    return 'wallet';
  }
  return 'bank';
}

const BANK_ID_PATTERNS = [
  [/招商银行|招行|cmb\.pb|95555/i, 'cmb'],
  [/中国农业银行|农业银行|农行|掌上银行|android\.bankabc|95599/i, 'abc'],
  [/中国建设银行|建设银行|建行|龙卡|chinamworld\.main|95533/i, 'ccb'],
  [/中国工商银行|工商银行|工行|工银|融e联|icbc|95588/i, 'icbc'],
  [/中国银行|中行|chinamworld\.bocmbci|95566/i, 'boc'],
  [/交通银行|交行|bankcomm|95559/i, 'comm'],
  [/中国邮政储蓄银行|邮政储蓄银行|中国邮政银行|邮储银行|邮政储蓄|邮储|psbc|95580/i, 'psbc'],
  [/平安银行|pingan|95511/i, 'pingan'],
  [/浦发银行|spdb|95528/i, 'spdb'],
  [/中信银行|citic|95558/i, 'citic'],
  [/光大银行|cebbank|95595/i, 'ceb'],
  [/兴业银行|cib|95561/i, 'cib'],
  [/民生银行|cmbc|95568/i, 'cmbc'],
  [/广发银行|cgb|95508/i, 'cgb'],
  [/华夏银行|hxb|95577/i, 'hxb']
];

function detectBankId(appName, text) {
  const hay = `${appName || ''}\n${text || ''}`;
  for (const [re, id] of BANK_ID_PATTERNS) {
    if (re.test(hay)) return id;
  }
  return '';
}

function extractCardTail(text) {
  const m = String(text || '').match(/(?:您?账户|尾号|卡号后四位|末四位)\s*(\d{4})/);
  return m ? m[1] : '';
}

function cleanRecipientName(raw) {
  let s = String(raw || '')
    .replace(/^(?:支付宝|财付通|微信支付|微信|商户|商家|对方|收款方|收款人)\s*[-—–·:：]\s*/, '')
    .replace(/\s*(?:交易金额|付款金额|支付金额|收款金额|消费金额|金额|人民币|RMB|CNY|[¥￥])\s*[:：]?\s*[+-]?\s*\d+(?:[.,]\d+)?\s*元?.*$/i, '')
    .replace(/\s*\d+(?:\.\d{1,2})?\s*元.*$/, '')
    .replace(/(?:的)?(?:转账|付款|支付|消费|红包|订单)?$/, '')
    .trim();
  if (!s || s.length < 1) return '';
  if (/^(?:人民币|RMB|微信支付|微信|财付通|支付宝|快捷支付|网上支付|消费|支出|转账|付款|支付|你|您|自己|本人|账户|银行卡|余额|余额宝|零钱|零钱通|花呗)$/i.test(s)) {
    return '';
  }
  return s.slice(0, 32);
}

function extractNote(fullText, appName, type) {
  // 1. Explicit merchant in parens (e.g. "消费人民币68.00元(麦当劳)" or "(支付宝-幸运咖)")
  const smsParen = fullText.match(/(?:消费|支出|支取|支付|付款)[^\n(]{0,22}\(([^)]{2,30})\)/);
  if (smsParen) {
    const pVal = cleanRecipientName(smsParen[1]);
    if (pVal) return pVal;
  }

  // 2. Explicit labeled merchant / recipient (商户/商家/对方/收款方/收款人/付款方)
  const smsMerch = fullText.match(/(?:商户名称|商家名称|收款方|收款人|付款方|交易对方|商户|商家|对方)[:\s]+([^,。;\n]{1,28})/);
  if (smsMerch) {
    const mVal = cleanRecipientName(smsMerch[1]);
    if (mVal) return mVal;
  }

  // 3. Natural transfer / payment phrasings (Alipay / WeChat / Bank)
  // e.g. "你已向张三转账0.02元", "已给My ❤️ Scribe转账0.02元", "向幸运咖成功付款9.90元"
  const payTo = fullText.match(/(?:已成功|你已成功|您已成功|你已|您已|已|你|您)?(?:向|给)\s*([^,。;\n]{1,28}?)\s*(?:成功)?(?:付款|支付|转账|发红包|转出|转了)/);
  if (payTo) {
    const v = cleanRecipientName(payTo[1]);
    if (v) return v;
  }

  // e.g. "转账给张三 0.02元", "付款给幸运咖 9.90元", "转给*翔0.02元"
  const giveTo = fullText.match(/(?:已成功|成功|已)?(?:转账给|付款给|支付给|转给|付给)\s*([^,。;\n]{1,28})/);
  if (giveTo) {
    const v = cleanRecipientName(giveTo[1]);
    if (v) return v;
  }

  // e.g. "张三已收到你的转账", "张三向你转账0.02元", "收到张三的转账"
  const peerAct = fullText.match(/(?:^|\n)([^,。;\n:：]{1,24}?)(?:已收到你的转账|已领取你的红包|向你转账|向你付款|给你转账|给你发来)/);
  if (peerAct) {
    const v = cleanRecipientName(peerAct[1]);
    if (v) return v;
  }
  const recvFrom = fullText.match(/(?:收到|来自)\s*([^,。;\n]{1,24}?)\s*(?:的)?(?:转账|付款|红包)/);
  if (recvFrom) {
    const v = cleanRecipientName(recvFrom[1]);
    if (v) return v;
  }

  const smsAt = fullText.match(/在([^,。;\n]{2,22}?)(?:消费|支出|刷卡|付款)/);
  if (smsAt && !/^(?:支付宝|财付通|微信|网上|手机银行)/.test(smsAt[1].trim())) {
    const v = cleanRecipientName(smsAt[1]);
    if (v) return v;
  }

  // 4. Clean summary note for CMB / ABC / CCB & wallet fallbacks
  const bankPatterns = [
    [/招商银行|招行/, '招行'],
    [/中国农业银行|农业银行|农行|掌上银行/, '农行'],
    [/中国建设银行|建设银行|建行/, '建行'],
    [/中国工商银行|工商银行|工行/, '工行'],
    [/中国银行|中行/, '中行'],
    [/交通银行|交行/, '交行'],
    [/邮储银行|邮政储蓄/, '邮储'],
    [/平安银行/, '平安'],
    [/浦发银行/, '浦发'],
    [/中信银行/, '中信'],
    [/光大银行/, '光大'],
    [/兴业银行/, '兴业'],
    [/民生银行/, '民生'],
    [/广发银行/, '广发']
  ];
  const hay = `${appName || ''}\n${fullText}`;
  let bankShort = '';
  for (const [re, name] of bankPatterns) {
    if (re.test(hay)) { bankShort = name; break; }
  }
  const tailMatch = fullText.match(/(?:您?账户|尾号|卡号后四位|末四位)\s*(\d{4})/);
  const tail = tailMatch ? tailMatch[1] : '';
  const isWalletApp = /^(?:支付宝|alipay|微信|wechat)$/i.test(String(appName || '').trim());

  if (!bankShort && isWalletApp) {
    const isAlipay = /支付宝|alipay/i.test(appName);
    const label = isAlipay ? '支付宝' : '微信';
    if (type === 'income') {
      if (/退款|退回/.test(fullText)) return `${label}退款`;
      if (/转账/.test(fullText)) return `${label}收款`;
      return `${label}入账`;
    }
    if (/转账/.test(fullText)) return `${label}转账`;
    if (/红包/.test(fullText)) return `${label}红包`;
    return `${label}支出`;
  }

  const cardTag = (bankShort || appName || '银行卡') + tail;

  if (type === 'income') {
    if (/退款|退回/.test(fullText)) return `${cardTag} · 退款入账`;
    if (/工资|薪资|发薪/.test(fullText)) return `${cardTag} · 工资入账`;
    if (/微信|财付通/.test(fullText)) return `${cardTag} · 微信入账`;
    if (/支付宝/.test(fullText)) return `${cardTag} · 支付宝入账`;
    if (/转账|存入/.test(fullText)) return `${cardTag} · 转账存入`;
    return `${cardTag} · 收款`;
  }
  if (/支付宝/.test(fullText)) return `支付宝快捷支付 · ${cardTag}`;
  if (/财付通|微信/.test(fullText)) return `微信快捷支付 · ${cardTag}`;
  if (/网联/.test(fullText)) return `${cardTag} · 网联消费`;
  if (/快捷支付/.test(fullText)) return `${cardTag} · 快捷支付`;
  if (/网上支付/.test(fullText)) return `${cardTag} · 网上支付`;
  if (/龙卡信用卡|信用卡/.test(fullText)) return `${cardTag} · 信用卡消费`;
  return `${cardTag} · 消费`;
}

function parseNotificationText(rawText, appName, tsMs, customRules) {
  const normalized = normalizeText(rawText);
  if (!normalized) return { ok: false, reason: 'empty', message: '通知内容为空' };
  if (NOISE_RE.test(normalized)) return { ok: false, reason: 'noise', message: '已忽略营销/奖品/体验金/验证码/账单提醒通知' };
  if (!TX_ACTION_RE.test(normalized)) return { ok: false, reason: 'not_tx', message: '非收支动账通知，已自动忽略' };
  if (!AMOUNT_PRESENT_RE.test(normalized)) return { ok: false, reason: 'no_amount', message: '通知中未包含有效交易金额' };

  const amtInfo = extractAmount(normalized);
  if (!amtInfo) return { ok: false, reason: 'no_amount', message: '未识别到有效交易金额' };

  const type = detectType(normalized, amtInfo.sign);
  const date = extractDateChina(normalized, tsMs);
  const account = detectAccount(normalized, appName);
  const note = extractNote(normalized, appName, type);
  const cls = classifyTx(type, `${note}\n${normalized}`, customRules);

  return {
    ok: true,
    amount: amtInfo.amount,
    type,
    date,
    account,
    note: note.slice(0, 60),
    categoryId: cls.categoryId,
    confidence: cls.confidence,
    channel: inferChannel(appName, normalized),
    bankId: detectBankId(appName, normalized),
    cardTail: extractCardTail(normalized),
    hasThirdPartyHint: /(?:支付宝|财付通|微信|网联|银联|快捷支付|网上支付|第三方支付|条码支付|花呗)/.test(normalized),
    rawShort: normalized.slice(0, 120)
  };
}

/* ==================== CROSS-CHANNEL DEDUP & BIDIRECTIONAL SYNC MERGE ==================== */

const WINDOW_SAME_SRC_RETRY_MS = 3 * 1000;   // iOS/network exact duplicate retry within 3s
const WINDOW_SYNC_EXACT_MS = 120 * 1000;     // cross-device sync exact duplicate window
const WINDOW_CROSS_MS = 180 * 1000;
const WINDOW_CROSS_HINT_MS = 300 * 1000;

function extractMinuteStamp(text) {
  const m = String(text || '').match(/(\d{1,2})月(\d{1,2})[日号]\s*(\d{1,2})[:时](\d{2})/);
  return m ? `${Number(m[1])}-${Number(m[2])} ${pad2(m[3])}:${m[4]}` : '';
}

function isGenericNote(note) {
  const s = String(note || '').trim();
  if (!s || s.length < 2) return true;
  if (/^(?:自动记账|支付成功|付款成功|消费|支出|扣款|支付宝快捷支付|微信快捷支付|支付宝支出|支付宝转账|支付宝收款|支付宝入账|微信支出|微信转账|微信收款|微信入账)/.test(s)) return true;
  if (/(?:招行|农行|建行|工行|中行|银行卡)\d{0,4}\s*·\s*(?:消费|网联消费|快捷支付|网上支付|信用卡消费|银行卡消费|收款|收入)/.test(s)) return true;
  if (/您?尾号\s*\d{2,6}/.test(s)) return true;
  return false;
}

function confScore(confidence, categoryId) {
  if (categoryId === 'other_exp' || categoryId === 'other_inc') return 0;
  if (confidence === 'high') return 3;
  if (confidence === 'medium') return 2;
  return 1;
}

function findDuplicateTx(existingTxs, inc, opts = {}) {
  const isSyncMerge = Boolean(opts && opts.isSyncMerge);
  const incBankId = inc.bankId || detectBankId(inc.srcKey, inc.rawShort);
  const incTail = inc.cardTail || extractCardTail(inc.rawShort);
  const incStamp = extractMinuteStamp(inc.rawShort);
  let best = null;
  let bestDt = Infinity;

  for (const tx of existingTxs) {
    if (!tx || tx.demo) continue;
    if (tx.type !== inc.type) continue;
    if (Math.abs(Number(tx.amount) - Number(inc.amount)) >= 0.005) continue;

    const meta = tx.autoMeta;
    const refTs = meta ? Number(meta.ts) : Number(tx.createdAt || 0);
    if (!refTs || !Number.isFinite(refTs)) continue;
    const dt = Math.abs(inc.ts - refTs);

    if (meta) {
      const pkgs = Array.isArray(meta.pkgs) ? meta.pkgs : [];
      const channels = Array.isArray(meta.channels) ? meta.channels : [];
      const rawTexts = Array.isArray(meta.rawTexts) ? meta.rawTexts : [];
      const isExact = Boolean(inc.rawShort) && rawTexts.includes(inc.rawShort);
      const exBankId = meta.bankId || detectBankId(pkgs.join(' '), rawTexts.join('\n') + '\n' + (tx.note || ''));
      const exTail = meta.cardTail || extractCardTail(rawTexts.join('\n') + '\n' + (tx.note || ''));

      // Never merge two notifications from clearly different cards of the same/different bank
      if (exTail && incTail && exTail !== incTail) continue;

      const sameSrc = Boolean(inc.srcKey) && pkgs.includes(inc.srcKey);
      if (sameSrc) {
        // On direct iOS /api/ingest, iOS never re-fires old Notification Center items,
        // so two real payments of the same amount (e.g. 0.01 twice) must NOT be merged
        // unless it is an exact network double-fire within 3 seconds.
        const maxSameWin = isSyncMerge ? WINDOW_SYNC_EXACT_MS : WINDOW_SAME_SRC_RETRY_MS;
        if (isExact && dt <= maxSameWin && dt < bestDt) {
          best = tx; bestDt = dt;
        }
        continue;
      }

      // Different source apps:
      // 1) wallet <-> bank (e.g. Alipay/WeChat + CMB/ABC/CCB) -> merge!
      // 2) bank <-> bank ONLY if same bank or generic SMS/UnionPay (never merge CMB with ABC/CCB!)
      const txHasWallet = channels.includes('wallet');
      const txHasBank = channels.includes('bank');
      let allowCross = false;
      if (inc.channel === 'wallet' && txHasBank && !txHasWallet) {
        allowCross = true;
      } else if (inc.channel === 'bank') {
        if (txHasWallet && !txHasBank) {
          allowCross = true;
        } else if (txHasBank) {
          const banksConflict = Boolean(exBankId && incBankId && exBankId !== incBankId);
          const exStamp = extractMinuteStamp(rawTexts.join('\n'));
          const stampsConflict = Boolean(exStamp && incStamp && exStamp !== incStamp);
          if (!banksConflict && !stampsConflict) allowCross = true;
        }
      }
      if (!allowCross) continue;

      const maxWin = (inc.hasThirdPartyHint || meta.hasThirdPartyHint) ? WINDOW_CROSS_HINT_MS : WINDOW_CROSS_MS;
      if (dt <= maxWin && dt < bestDt) {
        best = tx; bestDt = dt;
      }
    } else if (inc.channel === 'bank' && (tx.account === '支付宝' || tx.account === '微信支付')) {
      const maxWin = inc.hasThirdPartyHint ? WINDOW_CROSS_HINT_MS : WINDOW_CROSS_MS;
      if (dt <= maxWin && dt < bestDt) {
        best = tx; bestDt = dt;
      }
    }
  }

  return best;
}

function mergeDuplicateTx(existing, inc) {
  let upgraded = false;
  if (!existing.autoMeta) {
    existing.autoMeta = {
      ts: Number(existing.createdAt || inc.ts),
      lastTs: inc.ts,
      channels: (existing.account === '支付宝' || existing.account === '微信支付') ? ['wallet'] : ['bank'],
      pkgs: [],
      rawTexts: [],
      bankId: '',
      cardTail: '',
      confidence: (existing.categoryId === 'other_exp' || existing.categoryId === 'other_inc') ? 'low' : 'medium',
      hasThirdPartyHint: false
    };
  }
  const meta = existing.autoMeta;
  const prevHadWallet = meta.channels.includes('wallet');
  if (inc.srcKey && !meta.pkgs.includes(inc.srcKey)) meta.pkgs.push(inc.srcKey);
  if (inc.channel && !meta.channels.includes(inc.channel)) meta.channels.push(inc.channel);
  if (inc.bankId && !meta.bankId) meta.bankId = inc.bankId;
  if (inc.cardTail && !meta.cardTail) meta.cardTail = inc.cardTail;
  if (inc.rawShort && !meta.rawTexts.includes(inc.rawShort)) {
    meta.rawTexts.push(inc.rawShort);
    if (meta.rawTexts.length > 4) meta.rawTexts.shift();
  }
  meta.lastTs = Math.max(Number(meta.lastTs || 0), inc.ts);
  if (inc.hasThirdPartyHint) meta.hasThirdPartyHint = true;

  const exScore = confScore(meta.confidence, existing.categoryId);
  const inScore = confScore(inc.confidence, inc.categoryId);

  if (inc.channel === 'wallet' && !prevHadWallet) {
    if (inc.account && inc.account !== existing.account) { existing.account = inc.account; upgraded = true; }
    if (!isGenericNote(inc.note)) { existing.note = inc.note; upgraded = true; }
  } else if ((isGenericNote(existing.note) || (exScore === 0 && inScore > 0)) && !isGenericNote(inc.note)) {
    existing.note = inc.note;
    upgraded = true;
  }

  if (inScore > exScore) {
    existing.categoryId = inc.categoryId;
    meta.confidence = inc.confidence;
    upgraded = true;
  }

  existing.updatedAt = Date.now();
  return upgraded;
}

function emptyDoc() {
  return {
    version: 1,
    updatedAt: 0,
    metaUpdatedAt: 0,
    currency: '¥',
    monthlyBudget: 0,
    categoryBudgets: {},
    categories: [],
    customRules: [],
    transactions: [],
    deletedIds: [],
    recentLogs: []
  };
}

async function loadDoc(env, kvKey = KV_KEY) {
  const raw = await env.LEDGER_KV.get(kvKey);
  if (!raw) return emptyDoc();
  try {
    const parsed = JSON.parse(raw);
    return { ...emptyDoc(), ...parsed };
  } catch {
    return emptyDoc();
  }
}

async function saveDoc(env, doc, kvKey = KV_KEY) {
  doc.updatedAt = Date.now();
  if (Array.isArray(doc.deletedIds) && doc.deletedIds.length > MAX_TOMBSTONES) {
    doc.deletedIds = doc.deletedIds.slice(-MAX_TOMBSTONES);
  }
  await env.LEDGER_KV.put(kvKey, JSON.stringify(doc));
}

function mergeSyncDocs(serverDoc, client) {
  const deletedSet = new Set([
    ...(Array.isArray(serverDoc.deletedIds) ? serverDoc.deletedIds : []),
    ...(Array.isArray(client.deletedIds) ? client.deletedIds : [])
  ]);

  const txMap = new Map();
  const serverIds = new Set();
  for (const tx of (Array.isArray(serverDoc.transactions) ? serverDoc.transactions : [])) {
    if (!tx || !tx.id || tx.demo || deletedSet.has(tx.id)) continue;
    txMap.set(tx.id, tx);
    serverIds.add(tx.id);
  }

  const clientIds = new Set();
  let uploadedFromClient = 0;
  for (const tx of (Array.isArray(client.transactions) ? client.transactions : [])) {
    if (!tx || !tx.id || tx.demo || deletedSet.has(tx.id)) continue;
    clientIds.add(tx.id);
    const prev = txMap.get(tx.id);
    if (!prev) {
      // Cross-device auto-notification dedup (e.g. Android local notif + iPhone cloud notif for same bank order)
      if (tx.autoMeta) {
        const inc = {
          ts: Number(tx.autoMeta.ts || tx.createdAt || Date.now()),
          amount: Number(tx.amount),
          type: tx.type,
          account: tx.account,
          note: tx.note,
          categoryId: tx.categoryId,
          confidence: tx.autoMeta.confidence || 'low',
          channel: Array.isArray(tx.autoMeta.channels) && tx.autoMeta.channels.includes('wallet') ? 'wallet' : 'bank',
          bankId: tx.autoMeta.bankId || '',
          cardTail: tx.autoMeta.cardTail || '',
          srcKey: Array.isArray(tx.autoMeta.pkgs) && tx.autoMeta.pkgs[0] ? tx.autoMeta.pkgs[0] : 'client',
          hasThirdPartyHint: Boolean(tx.autoMeta.hasThirdPartyHint),
          rawShort: Array.isArray(tx.autoMeta.rawTexts) && tx.autoMeta.rawTexts[0] ? tx.autoMeta.rawTexts[0] : ''
        };
        const dup = findDuplicateTx(Array.from(txMap.values()), inc, { isSyncMerge: true });
        if (dup) {
          mergeDuplicateTx(dup, inc);
          continue;
        }
      }
      txMap.set(tx.id, tx);
      uploadedFromClient++;
    } else {
      const prevTs = Number(prev.updatedAt || prev.createdAt || 0);
      const curTs = Number(tx.updatedAt || tx.createdAt || 0);
      if (curTs > prevTs) {
        txMap.set(tx.id, { ...prev, ...tx, autoMeta: tx.autoMeta || prev.autoMeta });
        uploadedFromClient++;
      }
    }
  }

  const mergedTxs = Array.from(txMap.values()).sort((a, b) => {
    const dc = String(b.date || '').localeCompare(String(a.date || ''));
    if (dc !== 0) return dc;
    const tb = Number((b.autoMeta && b.autoMeta.ts) || b.createdAt || 0);
    const ta = Number((a.autoMeta && a.autoMeta.ts) || a.createdAt || 0);
    return (tb - ta) || String(b.id || '').localeCompare(String(a.id || ''));
  });

  let addedForClient = 0;
  for (const tx of mergedTxs) {
    if (!clientIds.has(tx.id)) addedForClient++;
  }

  // Merge custom rules by keyword + type
  const ruleMap = new Map();
  for (const r of [...(serverDoc.customRules || []), ...(client.customRules || [])]) {
    if (!r || !r.keyword || !r.type) continue;
    const key = `${r.type}|${String(r.keyword).toLowerCase()}`;
    ruleMap.set(key, r);
  }

  // Merge categories by id (preserve custom categories across devices)
  const catMap = new Map();
  for (const c of [...(serverDoc.categories || []), ...(client.categories || [])]) {
    if (!c || !c.id) continue;
    catMap.set(c.id, c);
  }

  const clientMetaTs = Number(client.metaUpdatedAt || 0);
  const serverMetaTs = Number(serverDoc.metaUpdatedAt || 0);
  const useClientMeta = clientMetaTs >= serverMetaTs && clientMetaTs > 0;

  const merged = {
    version: 1,
    updatedAt: Date.now(),
    metaUpdatedAt: Math.max(clientMetaTs, serverMetaTs),
    currency: useClientMeta ? (client.currency || '¥') : (serverDoc.currency || client.currency || '¥'),
    monthlyBudget: useClientMeta ? (Number(client.monthlyBudget) || 0) : (Number(serverDoc.monthlyBudget) || 0),
    categoryBudgets: useClientMeta
      ? (client.categoryBudgets && typeof client.categoryBudgets === 'object' ? client.categoryBudgets : {})
      : (serverDoc.categoryBudgets && typeof serverDoc.categoryBudgets === 'object' ? serverDoc.categoryBudgets : {}),
    categories: Array.from(catMap.values()),
    customRules: Array.from(ruleMap.values()),
    transactions: mergedTxs,
    deletedIds: Array.from(deletedSet).slice(-MAX_TOMBSTONES),
    recentLogs: Array.isArray(serverDoc.recentLogs) ? serverDoc.recentLogs.slice(0, 15) : []
  };

  return { merged, addedForClient, uploadedFromClient };
}

function appendIngestLog(doc, entry) {
  if (!Array.isArray(doc.recentLogs)) doc.recentLogs = [];
  doc.recentLogs.unshift(entry);
  if (doc.recentLogs.length > 15) doc.recentLogs = doc.recentLogs.slice(0, 15);
}

/* ==================== WORKER HTTP ENTRYPOINT ==================== */

async function parseRequestBody(request) {
  const ct = (request.headers.get('Content-Type') || '').toLowerCase();
  const raw = await request.text();
  if (!raw.trim()) return { obj: {}, rawText: '' };
  if (ct.includes('application/json') || raw.trim().startsWith('{')) {
    try {
      const obj = JSON.parse(raw);
      return { obj: obj && typeof obj === 'object' ? obj : {}, rawText: raw };
    } catch {
      return { obj: { text: raw }, rawText: raw };
    }
  }
  if (ct.includes('application/x-www-form-urlencoded')) {
    const params = new URLSearchParams(raw);
    const obj = {};
    for (const [k, v] of params.entries()) obj[k] = v;
    return { obj, rawText: raw };
  }
  return { obj: { text: raw }, rawText: raw };
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (request.method === 'GET' && (path === '/' || path === '/health')) {
      return jsonRes({
        ok: true,
        service: '钱去哪了 · 喵记账 私有云端同步服务',
        endpoints: ['/api/ping', '/api/ingest', '/api/sync', '/api/debug']
      });
    }

    if (!env.LEDGER_KV) {
      return jsonRes({
        ok: false,
        error: '服务端未绑定 KV：请在 Cloudflare Worker 设置 → 绑定 中添加 KV 命名空间，变量名填 LEDGER_KV'
      }, 500);
    }

    let bodyObj = {};
    if (request.method === 'POST') {
      const parsedBody = await parseRequestBody(request);
      bodyObj = parsedBody.obj;
    }

    const token = extractToken(request, url, bodyObj);
    const authRes = resolveLedgerAuth(env, token);
    if (!authRes.configured) {
      return jsonRes({
        ok: false,
        error: '服务端未配置 SYNC_TOKEN：请在 Cloudflare Worker 设置 → 变量和机密 中添加 SYNC_TOKEN'
      }, 500);
    }
    if (!authRes.matched) {
      return jsonRes({ ok: false, error: '口令校验失败，请检查口令是否与 Cloudflare 配置一致' }, 401);
    }
    const { kvKey, book } = authRes.matched;

    if (path === '/api/ping') {
      const doc = await loadDoc(env, kvKey);
      return jsonRes({
        ok: true,
        book,
        message: '连接成功，KV 存储读写正常',
        count: doc.transactions.length,
        updatedAt: doc.updatedAt,
        serverTime: Date.now()
      });
    }

    if (path === '/api/debug') {
      const doc = await loadDoc(env, kvKey);
      const latestAutoRaw = (Array.isArray(doc.transactions) ? doc.transactions : [])
        .filter(t => t && t.autoMeta && Array.isArray(t.autoMeta.rawTexts) && t.autoMeta.rawTexts.length)
        .slice(0, 5)
        .map(t => ({
          id: t.id,
          date: t.date,
          amount: t.amount,
          note: t.note,
          pkgs: t.autoMeta.pkgs,
          rawTexts: t.autoMeta.rawTexts
        }));
      return jsonRes({
        ok: true,
        book,
        count: doc.transactions.length,
        latestAutoRaw,
        recentLogs: Array.isArray(doc.recentLogs) ? doc.recentLogs : []
      });
    }

    if (path === '/api/ingest' && (request.method === 'POST' || request.method === 'GET')) {
      const appName = String(bodyObj.app || bodyObj.source || url.searchParams.get('app') || '').trim();
      const title = String(bodyObj.title || url.searchParams.get('title') || '').trim();
      const subtitle = String(bodyObj.subtitle || '').trim();
      const bodyText = String(bodyObj.body || bodyObj.message || bodyObj.text || url.searchParams.get('text') || '').trim();
      const combined = [appName && title !== appName ? appName : '', title, subtitle, bodyText].filter(Boolean).join('\n');
      const ts = Number(bodyObj.timestamp) || Date.now();
      const cnTime = (() => {
        const d = new Date(ts + CN_OFFSET_MS);
        return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`;
      })();

      const doc = await loadDoc(env, kvKey);
      const parsed = parseNotificationText(combined, appName || title, ts, doc.customRules);
      if (!parsed.ok) {
        appendIngestLog(doc, { time: cnTime, app: appName, title, body: bodyText.slice(0, 100), action: 'ignored', reason: parsed.reason });
        await saveDoc(env, doc, kvKey);
        return jsonRes({ ok: true, book, action: 'ignored', reason: parsed.reason, summary: parsed.message });
      }

      const inc = {
        ts,
        amount: parsed.amount,
        type: parsed.type,
        account: parsed.account,
        note: parsed.note,
        categoryId: parsed.categoryId,
        confidence: parsed.confidence,
        channel: parsed.channel,
        bankId: parsed.bankId,
        cardTail: parsed.cardTail,
        srcKey: appName || title || parsed.channel,
        hasThirdPartyHint: parsed.hasThirdPartyHint,
        rawShort: parsed.rawShort
      };

      const dup = findDuplicateTx(doc.transactions, inc, { isSyncMerge: false });
      if (dup) {
        const upgraded = mergeDuplicateTx(dup, inc);
        appendIngestLog(doc, { time: cnTime, app: appName, title, body: bodyText.slice(0, 100), amount: inc.amount, action: 'merged', upgraded, txId: dup.id, note: dup.note });
        await saveDoc(env, doc, kvKey);
        return jsonRes({
          ok: true,
          book,
          action: 'merged',
          upgraded,
          summary: `已自动合并同订单通知：${dup.type === 'income' ? '+' : '-'}¥${Number(dup.amount).toFixed(2)} · ${dup.account}（${dup.note}）`,
          transaction: dup
        });
      }

      const tx = {
        id: genTxId(),
        date: parsed.date,
        type: parsed.type,
        categoryId: parsed.categoryId,
        amount: parsed.amount,
        account: parsed.account,
        note: parsed.note,
        createdAt: ts,
        updatedAt: ts,
        autoMeta: {
          ts,
          lastTs: ts,
          channels: [parsed.channel],
          pkgs: [inc.srcKey],
          rawTexts: [parsed.rawShort],
          bankId: parsed.bankId,
          cardTail: parsed.cardTail,
          confidence: parsed.confidence,
          hasThirdPartyHint: parsed.hasThirdPartyHint
        }
      };
      doc.transactions.unshift(tx);
      appendIngestLog(doc, { time: cnTime, app: appName, title, body: bodyText.slice(0, 100), amount: tx.amount, type: tx.type, action: 'added', txId: tx.id, note: tx.note });
      await saveDoc(env, doc, kvKey);

      const sign = tx.type === 'income' ? '+' : '-';
      return jsonRes({
        ok: true,
        book,
        action: 'added',
        summary: `已自动记账：${sign}¥${tx.amount.toFixed(2)} · ${tx.account}（${tx.note}）`,
        transaction: tx
      });
    }

    if (path === '/api/sync' && request.method === 'POST') {
      const serverDoc = await loadDoc(env, kvKey);
      const { merged, addedForClient, uploadedFromClient } = mergeSyncDocs(serverDoc, bodyObj);
      await saveDoc(env, merged, kvKey);
      return jsonRes({
        ok: true,
        book,
        addedForClient,
        uploadedFromClient,
        updatedAt: merged.updatedAt,
        metaUpdatedAt: merged.metaUpdatedAt,
        currency: merged.currency,
        monthlyBudget: merged.monthlyBudget,
        categoryBudgets: merged.categoryBudgets,
        categories: merged.categories,
        customRules: merged.customRules,
        transactions: merged.transactions,
        deletedIds: merged.deletedIds
      });
    }

    return jsonRes({ ok: false, error: '未找到接口路径，可用路径：/api/ping、/api/ingest、/api/sync、/api/debug' }, 404);
  }
};
