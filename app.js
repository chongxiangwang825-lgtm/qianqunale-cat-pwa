const DEFAULT_HERO_DATA = './assets/kitty-cover.webp';

/* ==================== EMBEDDED BILL IMPORTER (WECHAT CSV/XLSX + ALIPAY GBK CSV) ==================== */
const BillImporter = (() => {
  'use strict';
  const EXPENSE_RULES = [
    { categoryId: 'food', keywords: ['美团外卖','饿了么','瑞幸','luckin','幸运咖','星巴克','starbucks','霸王茶姬','喜茶','奈雪','蜜雪冰城','蜜雪','茶百道','古茗','沪上阿姨','库迪','manner','挪瓦','tims','茶颜悦色','一点点','coco','书亦烧仙草','益禾堂','甜啦啦','茉酸奶','爷爷不泡茶','麦当劳','肯德基','kfc','必胜客','汉堡王','塔斯汀','华莱士','萨莉亚','达美乐','海底捞','太二','西贝','老乡鸡','米村拌饭','大米先生','乡村基','南城香','沙县','兰州拉面','麻辣烫','杨国福','张亮','袁记云饺','盒马','叮咚买菜','朴朴','小象超市','永辉','山姆','costco','胖东来','奥乐齐','沃尔玛','大润发','7-eleven','711','罗森','全家','便利蜂','美宜佳','好利来','鲍师傅','百果园','零食很忙','赵一鸣','好想来','咖啡','奶茶','火锅','烧烤','烤肉','日料','寿司','披萨','餐厅','饭店','食堂','餐饮','外卖','早餐','午餐','晚餐','夜宵','烘焙','蛋糕','水果','生鲜','买菜','零食','便利店','面馆','米线','粉面'] },
    { categoryId: 'transport', keywords: ['滴滴','高德打车','t3出行','曹操出行','享道出行','花小猪','哈啰','美团单车','青桔','地铁','公交','通卡','乘车码','一卡通','12306','铁路','火车票','高铁','航空','机票','南航','国航','东航','停车','泊车','etc','高速','中石化','中石油','加油','充电桩','特来电','星星充电','货拉拉','顺风车','打车','出租车','网约车','洗车','途虎'] },
    { categoryId: 'housing', keywords: ['房租','房东','租金','自如','链家','贝壳','泊寓','物业','电费','水费','燃气','国家电网','南方电网','供暖','中国移动','中国联通','中国电信','话费','流量','宽带','房贷','保洁','家政','水电','缴费'] },
    { categoryId: 'entertainment', keywords: ['猫眼','淘票票','电影','影城','影院','大麦','演出','演唱会','网易云音乐','qq音乐','spotify','哔哩哔哩','bilibili','b站','爱奇艺','腾讯视频','优酷','芒果tv','netflix','steam','腾讯游戏','网易游戏','米哈游','nintendo','playstation','ktv','剧本杀','密室','酒吧','迪士尼','环球影城','门票','携程','去哪儿','飞猪','亚朵','全季','华住','汉庭','民宿','酒店','旅游','百度网盘','icloud','会员'] },
    { categoryId: 'health', keywords: ['医院','诊所','门诊','药房','药店','大药房','叮当快药','阿里健康','京东健康','美团买药','体检','牙科','口腔','眼科','中医','推拿','按摩','健身','keep','乐刻','超级猩猩','游泳','羽毛球','瑜伽','医保','挂号','疫苗','维生素'] },
    { categoryId: 'education', keywords: ['微信读书','得到','极客时间','樊登','知乎盐选','喜马拉雅','当当','书店','图书','书籍','课程','网课','培训','考试','报名费','驾校','chatgpt','openai','claude','cursor','github','notion','adobe','wps','域名','云服务器','教育','学费','文具','打印'] },
    { categoryId: 'social', keywords: ['微信红包','群收款','红包','礼金','份子钱','转账给','鲜花','花店','礼品','礼物','请客','孝敬','亲属卡'] },
    { categoryId: 'shopping', keywords: ['淘宝','天猫','京东','拼多多','抖音电商','得物','唯品会','小红书','闲鱼','亚马逊','苹果','apple store','小米','华为','优衣库','uniqlo','zara','迪卡侬','耐克','nike','阿迪达斯','名创优品','屈臣氏','无印良品','muji','宜家','ikea','泡泡玛特','丝芙兰','顺丰','菜鸟','快递','百货','商城','超市','商场','服饰','数码','电器','日用','护肤','化妆品','理发','洗衣','宠物','猫粮'] },
    { categoryId: 'food', keywords: ['美团','大众点评'] }
  ];
  const INCOME_RULES = [
    { categoryId: 'salary', keywords: ['工资','薪资','薪水','发薪','薪酬'] },
    { categoryId: 'bonus', keywords: ['奖金','年终奖','绩效','补贴','津贴','补助','餐补'] },
    { categoryId: 'invest', keywords: ['理财','分红','利息','收益','基金','股票','余额宝收益','零钱通收益'] },
    { categoryId: 'refund', keywords: ['退款','退回','退票','报销','理赔','返现','退货'] },
    { categoryId: 'side', keywords: ['稿费','兼职','咨询费','外包','佣金','闲鱼'] }
  ];
  const ALIPAY_MAP = {
    '餐饮美食':'food','交通出行':'transport','爱车养车':'transport','日用百货':'shopping','服饰装扮':'shopping',
    '数码电器':'shopping','家居家装':'shopping','母婴亲子':'shopping','美容美发':'shopping','住房物业':'housing',
    '充值缴费':'housing','生活服务':'housing','文化休闲':'entertainment','旅游住宿':'entertainment','运动户外':'health',
    '医疗健康':'health','教育培训':'education','转账红包':'social','亲友代付':'social','投资理财':'invest','退款':'refund'
  };

  function decodeBuffer(buffer) {
    const bytes = new Uint8Array(buffer);
    if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return { text: new TextDecoder('utf-8').decode(bytes.subarray(3)), encoding: 'UTF-8' };
    let utf8 = null;
    try { utf8 = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch (e) {}
    if (utf8 !== null && /微信|支付宝|交易|金额|日期|时间|date|amount/i.test(utf8)) return { text: utf8, encoding: 'UTF-8' };
    try {
      const gb = new TextDecoder('gb18030').decode(bytes);
      if (utf8 === null || /微信|支付宝|交易|金额|日期|时间/i.test(gb)) return { text: gb, encoding: 'GB18030 (自动解码)' };
    } catch (e) {}
    return { text: utf8 ?? new TextDecoder('utf-8').decode(bytes), encoding: 'UTF-8' };
  }

  function parseCsvText(text) {
    const rows = []; let row = [], field = '', inQ = false;
    const clean = String(text || '').replace(/^\uFEFF/, '');
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (inQ) {
        if (ch === '"' && clean[i + 1] === '"') { field += '"'; i++; }
        else if (ch === '"') inQ = false;
        else field += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === ',') { row.push(field.trim()); field = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && clean[i + 1] === '\n') i++;
        row.push(field.trim());
        if (row.some(c => c !== '')) rows.push(row);
        row = []; field = '';
      } else field += ch;
    }
    row.push(field.trim());
    if (row.some(c => c !== '')) rows.push(row);
    return rows;
  }

  function isZipBuffer(buf) { const b = new Uint8Array(buf); return b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04; }
  async function inflateRaw(compressed) {
    if (typeof DecompressionStream === 'undefined') throw new Error('当前浏览器不支持原生 XLSX 解析，请另存为 CSV 后上传');
    const ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter();
    w.write(compressed); w.close();
    return new Uint8Array(await new Response(ds.readable).arrayBuffer());
  }
  async function parseXlsxBuffer(buffer) {
    const view = new DataView(buffer), bytes = new Uint8Array(buffer), len = bytes.length;
    let eocd = -1;
    for (let i = len - 22; i >= Math.max(0, len - 65557); i--) { if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
    if (eocd === -1) throw new Error('无效的 XLSX 文件');
    const cdSize = view.getUint32(eocd + 12, true), cdOff = view.getUint32(eocd + 16, true);
    const entries = new Map(), dec = new TextDecoder('utf-8');
    let pos = cdOff;
    while (pos < cdOff + cdSize && pos + 46 <= len) {
      if (view.getUint32(pos, true) !== 0x02014b50) break;
      const method = view.getUint16(pos + 10, true), compSize = view.getUint32(pos + 20, true);
      const nLen = view.getUint16(pos + 28, true), eLen = view.getUint16(pos + 30, true), cLen = view.getUint16(pos + 32, true);
      const lOff = view.getUint32(pos + 42, true);
      const name = dec.decode(bytes.subarray(pos + 46, pos + 46 + nLen));
      pos += 46 + nLen + eLen + cLen;
      if (!name.endsWith('.xml')) continue;
      const ln = view.getUint16(lOff + 26, true), le = view.getUint16(lOff + 28, true);
      const slice = bytes.subarray(lOff + 30 + ln + le, lOff + 30 + ln + le + compSize);
      const raw = method === 0 ? slice : (method === 8 ? await inflateRaw(slice) : null);
      if (raw) entries.set(name, dec.decode(raw));
    }
    const decodeXml = s => String(s || '').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');
    const shared = [], ssXml = entries.get('xl/sharedStrings.xml') || '';
    let sm; const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
    while ((sm = siRe.exec(ssXml)) !== null) { let txt = '', tm; const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g; while ((tm = tRe.exec(sm[1])) !== null) txt += decodeXml(tm[1]); shared.push(txt); }
    let sheetXml = entries.get('xl/worksheets/sheet1.xml');
    if (!sheetXml) for (const [k, v] of entries) if (/^xl\/worksheets\/sheet\d+\.xml$/.test(k)) { sheetXml = v; break; }
    if (!sheetXml) throw new Error('未找到 XLSX 工作表');
    const rows = []; let rm; const rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
    while ((rm = rowRe.exec(sheetXml)) !== null) {
      const cells = []; let cm; const cRe = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
      while ((cm = cRe.exec(rm[1])) !== null) {
        const refM = cm[1].match(/\br="([A-Z]+)\d+"/), tM = cm[1].match(/\bt="([^"]+)"/);
        let idx = cells.length;
        if (refM) { idx = 0; for (let k = 0; k < refM[1].length; k++) idx = idx * 26 + (refM[1].charCodeAt(k) - 64); idx -= 1; }
        const type = tM ? tM[1] : ''; let val = '';
        if (type === 's') { const vm = cm[2].match(/<v>([\s\S]*?)<\/v>/); val = vm ? (shared[parseInt(vm[1], 10)] || '') : ''; }
        else if (type === 'inlineStr') { let tm; const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g; while ((tm = tRe.exec(cm[2])) !== null) val += decodeXml(tm[1]); }
        else { const vm = cm[2].match(/<v>([\s\S]*?)<\/v>/); val = vm ? decodeXml(vm[1]) : ''; }
        while (cells.length < idx) cells.push('');
        cells[idx] = val.trim();
      }
      if (cells.some(c => c !== '')) rows.push(cells);
    }
    return rows;
  }

  function parseDateTimeVal(raw) {
    const s = String(raw || '').trim();
    const mDT = s.match(/(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})[日号]?(?:[\sT]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
    if (mDT) {
      const y = Number(mDT[1]), mo = Number(mDT[2]), d = Number(mDT[3]);
      const date = `${mDT[1]}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      if (mDT[4] !== undefined && mDT[5] !== undefined) {
        const hh = Number(mDT[4]), mm = Number(mDT[5]), ss = Number(mDT[6] || 0);
        const ts = new Date(y, mo - 1, d, hh, mm, ss).getTime();
        return { date, ts: Number.isFinite(ts) ? ts : null, timeStr: `${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}` };
      }
      return { date, ts: null, timeStr: '' };
    }
    if (/^\d{5}(\.\d+)?$/.test(s)) {
      const ser = parseFloat(s);
      if (ser > 30000 && ser < 70000) {
        const ms = Math.round((ser - 25569) * 86400 * 1000);
        const u = new Date(ms);
        const y = u.getUTCFullYear(), mo = u.getUTCMonth() + 1, d = u.getUTCDate();
        const date = `${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
        const hasTime = s.includes('.') && (ser - Math.floor(ser)) > 0.0001;
        if (hasTime) {
          const hh = u.getUTCHours(), mm = u.getUTCMinutes(), ss = u.getUTCSeconds();
          const ts = new Date(y, mo - 1, d, hh, mm, ss).getTime();
          return { date, ts: Number.isFinite(ts) ? ts : null, timeStr: `${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}` };
        }
        return { date, ts: null, timeStr: '' };
      }
    }
    return { date: null, ts: null, timeStr: '' };
  }
  const cleanText = s => { const t = String(s || '').replace(/^\t+/, '').trim(); return (!t || t === '/' || t === '-') ? '' : t; };
  function normalizeAcc(raw, platform) {
    const s = String(raw || '').trim();
    if (!s || s === '/') return platform === 'alipay' ? '支付宝' : '微信支付';
    if (/花呗/.test(s)) return '支付宝';
    if (/信用卡|credit/i.test(s)) return '信用卡';
    if (/储蓄卡|借记卡|银行/.test(s)) return '储蓄卡';
    if (/支付宝|余额宝|账户余额/.test(s)) return '支付宝';
    if (/微信|零钱/.test(s)) return '微信支付';
    if (/现金/.test(s)) return '现金';
    return platform === 'alipay' ? '支付宝' : '微信支付';
  }

  function classify({ type, merchant, item, txType, alipayCategory, rawCategory, note, categories, customRules }) {
    const valid = new Set((categories || []).filter(c => c.type === type).map(c => c.id));
    const fb = type === 'income' ? 'other_inc' : 'other_exp';
    const hay = [merchant, item, note, txType, rawCategory, alipayCategory].filter(Boolean).join(' ').toLowerCase();
    if (Array.isArray(customRules)) {
      for (const r of customRules) if (r && r.keyword && r.type === type && valid.has(r.categoryId) && hay.includes(r.keyword.toLowerCase())) return { categoryId: r.categoryId, matchedBy: `自定义规则「${r.keyword}」`, confidence: 'high' };
    }
    if (rawCategory) {
      const exact = (categories || []).find(c => c.type === type && (c.name === rawCategory || rawCategory.includes(c.name)));
      if (exact) return { categoryId: exact.id, matchedBy: '原始分类匹配', confidence: 'high' };
    }
    for (const g of (type === 'income' ? INCOME_RULES : EXPENSE_RULES)) {
      if (!valid.has(g.categoryId)) continue;
      for (const kw of g.keywords) if (hay.includes(kw.toLowerCase())) return { categoryId: g.categoryId, matchedBy: `关键词「${kw}」`, confidence: 'high' };
    }
    if (alipayCategory && ALIPAY_MAP[alipayCategory.trim()] && valid.has(ALIPAY_MAP[alipayCategory.trim()])) return { categoryId: ALIPAY_MAP[alipayCategory.trim()], matchedBy: `支付宝分类「${alipayCategory.trim()}」`, confidence: 'medium' };
    return { categoryId: valid.has(fb) ? fb : (categories?.[0]?.id || fb), matchedBy: '待确认', confidence: 'low' };
  }

  const makeFp = tx => `${tx.date}|${tx.type}|${Number(tx.amount).toFixed(2)}|${(tx.note || '').trim().toLowerCase()}`;

  function extractExistingTs(tx) {
    if (!tx) return 0;
    const direct = Number((tx.autoMeta && tx.autoMeta.ts) || tx.createdAt || 0);
    if (Number.isFinite(direct) && direct > 1e12) return direct;
    const id = String(tx.id || '');
    const mSep = id.match(/^tx_([a-z0-9]{8,9})_/i);
    if (mSep) { const v = parseInt(mSep[1], 36); if (Number.isFinite(v) && v > 1e12 && v < 4e12) return v; }
    const mCloud = id.match(/^tx_(?:c_)?([a-z0-9]{8})/i);
    if (mCloud) { const v = parseInt(mCloud[1], 36); if (Number.isFinite(v) && v > 1e12 && v < 4e12) return v; }
    return 0;
  }

  function isGenericNoteForImport(note) {
    const s = String(note || '').replace(/^[\s♥♡❤✓✔•·\-]+/, '').trim();
    if (!s || s.length < 2) return true;
    if (/^(?:自动记账|支付成功|付款成功|消费|支出|扣款|快捷支付|网上支付|网联消费|银行卡消费|支付宝快捷支付|微信快捷支付|支付宝支出|支付宝转账|支付宝收款|支付宝入账|支付宝红包|微信支出|微信转账|微信收款|微信入账|微信红包|微信支付|支付宝)/.test(s)) return true;
    if (/(?:招行|农行|建行|工行|中行|交行|邮储|平安|浦发|中信|光大|兴业|民生|广发|银行卡)\d{0,4}\s*·\s*(?:消费|网联消费|快捷支付|网上支付|信用卡消费|银行卡消费|收款|收入|转账存入|微信入账|支付宝入账|退款入账)/.test(s)) return true;
    if (/您?(?:账户|尾号)\s*\d{2,6}/.test(s)) return true;
    return false;
  }

  function parseRows(rows, opts = {}) {
    if (!rows || rows.length < 2) return { error: '文件内容为空，请确认上传微信/支付宝原始账单文件' };
    const top = rows.slice(0, 28).map(r => r.join(' ')).join('\n');
    let platform = 'generic';
    if (/微信支付账单|微信昵称|当前状态.*交易单号/.test(top)) platform = 'wechat';
    else if (/支付宝|电子客户回单|交易订单号|收\/付款方式|资金状态/.test(top)) platform = 'alipay';
    const platformLabel = platform === 'wechat' ? '微信支付账单' : (platform === 'alipay' ? '支付宝账单' : '通用 CSV 账单');

    let hIdx = rows.findIndex(r => r.some(c => /交易时间|交易创建时间|付款时间|日期|时间|date/i.test(c)) && r.some(c => /金额|amount/i.test(c)));
    if (hIdx === -1) hIdx = 0;
    const headers = rows[hIdx].map(h => String(h || '').trim());
    const findCol = (...res) => { for (const re of res) { const i = headers.findIndex(h => re.test(h)); if (i !== -1) return i; } return -1; };

    const dateCol = findCol(/^(交易时间|付款时间|交易创建时间|日期|时间|date)$/i, /交易时间|日期|时间|date/i);
    const typeCol = findCol(/收\/?支/i, /^(类型|type)$/i);
    const txTypeCol = findCol(/^交易类型$/i);
    const aliCatCol = findCol(/^交易分类$/i);
    const genCatCol = findCol(/^(分类|类别|category)$/i);
    const merchCol = findCol(/^交易对方$/i, /^(商户|对方名称)$/i, /交易对方|商户/i);
    const itemCol = findCol(/^(商品说明|商品名称|商品)$/i, /商品说明|商品名称|商品/i);
    const amtCol = findCol(/^(金额|金额\(元\)|金额（元）|amount)$/i, /金额|amount/i);
    const accCol = findCol(/^(收\/付款方式|支付方式|支付渠道|渠道|账户|account)$/i, /支付方式|账户|account/i);
    const statusCol = findCol(/^(交易状态|当前状态|状态)$/i, /交易状态|当前状态/i);
    const fundCol = findCol(/^资金状态$/i);
    const extCol = findCol(/^(交易单号|交易订单号|交易号)$/i);
    const noteCol = findCol(/^(备注|note|memo)$/i, /备注/i);
    if (amtCol === -1) return { error: '未在表头找到「金额」列' };

    const existingList = (opts.existingTransactions || []).filter(t => t && !t.demo);
    const existIds = new Set(), existFps = new Set();
    existingList.forEach(t => { if (t.externalId) existIds.add(String(t.externalId).trim()); existFps.add(makeFp(t)); });
    const rawItems = [], skipped = { neutral: [], status: [], duplicate: [] }, seen = new Set();

    for (let i = hIdx + 1; i < rows.length; i++) {
      const r = rows[i]; if (!r || !r.length) continue;
      if (/^-{4,}|^共\d+笔|^导出时间|^特别提示/.test(String(r[0] || '').trim())) continue;
      const rawAmt = parseFloat(String(r[amtCol] || '').replace(/[¥￥$€£,\s]/g, ''));
      if (!rawAmt || isNaN(rawAmt)) continue;
      const amount = Math.round(Math.abs(rawAmt) * 100) / 100;
      const dtInfo = dateCol !== -1 ? parseDateTimeVal(r[dateCol]) : { date: null, ts: null, timeStr: '' };
      const date = dtInfo.date;
      if (!date) continue;

      const rawDir = typeCol !== -1 ? String(r[typeCol] || '').trim() : '';
      const txType = txTypeCol !== -1 ? cleanText(r[txTypeCol]) : '';
      const aliCat = aliCatCol !== -1 ? cleanText(r[aliCatCol]) : '';
      const genCat = genCatCol !== -1 ? cleanText(r[genCatCol]) : '';
      const merch = merchCol !== -1 ? cleanText(r[merchCol]) : '';
      const item = itemCol !== -1 ? cleanText(r[itemCol]) : '';
      const status = statusCol !== -1 ? cleanText(r[statusCol]) : '';
      const fund = fundCol !== -1 ? cleanText(r[fundCol]) : '';
      const extId = extCol !== -1 ? cleanText(r[extCol]) : '';
      const extra = noteCol !== -1 && noteCol !== itemCol ? cleanText(r[noteCol]) : '';

      const parts = [];
      if (merch) parts.push(merch);
      if (item && (!merch || (!merch.includes(item) && !item.includes(merch)))) parts.push(item);
      if (extra && !parts.some(p => p.includes(extra))) parts.push(extra);
      if (!parts.length && txType) parts.push(txType);
      const note = parts.join(' · ').slice(0, 80);
      const account = normalizeAcc(accCol !== -1 ? r[accCol] : '', platform);

      if (/交易关闭|已全额退款|付款失败|等待付款|已撤回|已过期/.test(status)) { skipped.status.push({ date, amount, note: note || '未完成交易', reason: status }); continue; }
      let type = null;
      if (/不计收支|^\/$|^-$/.test(rawDir) || /资金转移/.test(fund)) type = 'neutral';
      else if (/收入|income|\+/i.test(rawDir) && !/支出|expense/i.test(rawDir)) type = 'income';
      else if (/支出|expense|-/i.test(rawDir)) type = 'expense';
      else if (platform === 'generic') type = 'expense';
      else type = 'neutral';

      if (type === 'neutral' || (type === 'expense' && /零钱通转入|零钱提现|零钱充值|余额宝转入|花呗自动还款|信用卡还款/.test(`${txType} ${merch} ${item}`))) {
        skipped.neutral.push({ date, amount, note: note || txType || '内部资金流转', reason: '不计收支 / 内部转账' });
        continue;
      }
      const fp = makeFp({ date, type, amount, note });
      if ((extId && (existIds.has(extId) || seen.has(extId))) || existFps.has(fp)) { skipped.duplicate.push({ date, amount, note }); continue; }
      if (extId) seen.add(extId);

      const cls = classify({ type, merchant: merch, item, txType, alipayCategory: aliCat, rawCategory: genCat, note, categories: opts.categories, customRules: opts.customRules });
      rawItems.push({
        tempId: `imp_${i}_${Math.random().toString(36).slice(2,6)}`,
        selected: true, date, ts: dtInfo.ts, timeStr: dtInfo.timeStr, type, categoryId: cls.categoryId, matchedBy: cls.matchedBy, confidence: cls.confidence,
        amount, account, note: note || merch || txType || '账单记录', merchant: merch || item || '', externalId: extId || undefined
      });
    }

    // Global 1-to-1 closest-timestamp matching against existing non-externalId (auto-recorded / manual) transactions
    // so importing WeChat/Alipay bills upgrades generic auto-recorded notes in-place instead of creating duplicates!
    const eligibleExisting = existingList
      .filter(tx => !tx.externalId)
      .map(tx => ({
        tx,
        ts: extractExistingTs(tx),
        isGeneric: isGenericNoteForImport(tx.note),
        isAuto: Boolean(tx.autoMeta)
      }));

    const TIER1_MS = 10 * 60 * 1000; // ±10 min exact timestamp match
    const TIER2_MS = 60 * 60 * 1000; // ±60 min delayed bank-push match for generic auto-recorded bills
    const pairs = [];

    for (let idx = 0; idx < rawItems.length; idx++) {
      const it = rawItems[idx];
      for (let j = 0; j < eligibleExisting.length; j++) {
        const ex = eligibleExisting[j];
        if (ex.tx.type !== it.type) continue;
        if (Math.abs(Number(ex.tx.amount) - it.amount) >= 0.005) continue;

        const hasBothTs = Boolean(it.ts && ex.ts);
        const dt = hasBothTs ? Math.abs(it.ts - ex.ts) : Infinity;

        if (hasBothTs && dt <= TIER1_MS) {
          // Tier 1: exact time window (prefer generic/auto entries slightly when dt ties)
          pairs.push({ idx, j, tier: ex.isGeneric || ex.isAuto ? 1 : 2, dt });
        } else if (ex.tx.date === it.date && (ex.isAuto || ex.isGeneric)) {
          if (hasBothTs) {
            if (dt <= TIER2_MS) pairs.push({ idx, j, tier: 3, dt });
          } else {
            // Date-only CSV or legacy tx without timestamp: allow same-day match for generic auto-recorded bill
            pairs.push({ idx, j, tier: 4, dt: TIER2_MS + 1 });
          }
        }
      }
    }

    pairs.sort((a, b) => (a.tier - b.tier) || (a.dt - b.dt) || (a.idx - b.idx));
    const claimedItems = new Set();
    const claimedExisting = new Set();
    const dropItemIdxs = new Set();

    for (const p of pairs) {
      if (claimedItems.has(p.idx) || claimedExisting.has(p.j)) continue;
      claimedItems.add(p.idx);
      claimedExisting.add(p.j);

      const it = rawItems[p.idx];
      const ex = eligibleExisting[p.j];

      if (ex.isGeneric && !isGenericNoteForImport(it.note)) {
        // Auto-recorded generic bill -> upgrade in-place with official merchant/recipient name & smarter category!
        it.mergeTargetId = ex.tx.id;
        it.mergeFromNote = ex.tx.note || '自动记账';
        const exIsOther = ex.tx.categoryId === 'other_exp' || ex.tx.categoryId === 'other_inc';
        const itIsOther = it.categoryId === 'other_exp' || it.categoryId === 'other_inc';
        if (!exIsOther && itIsOther) {
          it.categoryId = ex.tx.categoryId;
          it.confidence = 'high';
        }
        it.matchedBy = `合并补全（原：${it.mergeFromNote.slice(0, 14)}）`;
      } else {
        // Existing bill already has a specific custom/merchant note -> skip as duplicate to never clobber user edits!
        dropItemIdxs.add(p.idx);
        skipped.duplicate.push({
          date: it.date,
          amount: it.amount,
          note: `${it.note}（已存在：${String(ex.tx.note || '').slice(0, 14)}）`
        });
      }
    }

    const items = rawItems.filter((_, idx) => !dropItemIdxs.has(idx));
    return { platform, platformLabel, items, skipped, encoding: opts.encoding || 'UTF-8' };
  }

  async function parseFile(file, opts = {}) {
    const buf = await file.arrayBuffer();
    if (String(file.name || '').toLowerCase().endsWith('.xlsx') || isZipBuffer(buf)) return parseRows(await parseXlsxBuffer(buf), { ...opts, encoding: 'XLSX 原生解析' });
    const { text, encoding } = decodeBuffer(buf);
    return parseRows(parseCsvText(text), { ...opts, encoding });
  }
  return { parseFile, parseRows, classify };
})();

/* ==================== SMART CLIPBOARD / OCR / NATURAL TEXT PARSER ==================== */
const SmartTextParser = (() => {
  'use strict';

  const STATUS_TOKEN_RE = /(?:5GA?|5G|4G|3G|LTE|HD|VoLTE|Wi-?Fi|中国移动|中国联通|中国电信|中国广电|无SIM卡|飞行模式|专注|低电量|\d{1,2}[:：]\d{2}|\d{1,3}%)/i;
  const PROMO_CUTOFF_RE = /^(?:支付有礼|支付后推荐|为您推荐|摇一摇有惊喜|领券中心|商家推荐|更多服务|账单服务|对此订单有疑惑|本服务由|广告$)/;
  const DISCOUNT_LABEL_RE = /(?:团购神券|神券|活动优惠|商家优惠|平台优惠|店铺优惠|商品优惠|优惠券|红包抵扣|红包|立减金?|满减|抵扣|减免|折扣|代金券|补贴|积分抵扣|支付立减|碰一下立减|随机立减|银行立减|优惠)/;
  const BOILERPLATE_EXACT = new Set([
    '支付成功','付款成功','交易成功','收款成功','转账成功','已收钱','已支付','支付完成','付款完成','完成','确定','关闭','返回','更多','详情','回首页',
    '账单详情','全部账单','微信支付','支付宝','微信转账','零钱','零钱通','花呗','花贝','余额宝','信用卡','储蓄卡','去评价','再来一单','返回商家',
    '对此订单有疑惑','常见问题','查看往来记录','定位','标签和备注','服务','投诉','发票','电子回单','立即领取','查看详情','账单服务',
    '摇一摇有惊喜','商家优惠','支付有礼','本次消费','向商户付款','付款给','收款方','付款方','商品','商品说明','商品名称','交易对方','商户','商家',
    '交易方式','支付方式','付款方式','团购神券','活动优惠','平台优惠','店铺优惠','商品优惠','红包抵扣','立减金','去查看','去领取','去看看','免费领','即将过期'
  ]);
  const META_LINE_RE = /^(?:当前状态|支付状态|交易状态|支付时间|付款时间|创建时间|交易时间|转账时间|收款时间|交易方式|支付方式|付款方式|收\/?付款方式|支付渠道|收单机构|交易单号|商户单号|商户全称|订单号|订单编号|交易订单号|商家订单号|账单分类|交易分类|交易类型|支付机构|由财付通|由网联|温馨提示|对此订单|客服|账单服务|团购神券|活动优惠|商家优惠|平台优惠|店铺优惠|商品优惠|优惠券|红包抵扣|立减金?|已优惠|优惠|立减|满减|抵扣|积分|余额|可用额度|订单金额|商品原价|商品金额|原价|实付|实付款|实付金额)/;
  const PURE_AMT_LINE_RE = /^[+-]?\s*(?:人民币|RMB|CNY|[¥￥$€£Y羊])?\s*[+-]?\s*\d+(?:,\d{3})*(?:\.\d{1,2})?\s*(?:元|块)?$/;

  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtDateLocal(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
  function round2(n) { return Math.round(n * 100) / 100; }
  function toNum(s) {
    const v = parseFloat(String(s || '').replace(/,/g, ''));
    return Number.isFinite(v) && v > 0 && v < 10000000 ? round2(v) : null;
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

  function stripDecorGlyphs(s) {
    return String(s || '')
      .replace(/^[\uFE0E\uFE0F\u200D✓✔☑✅♥♡❤❥❣•·●○◎◉☆★▶▷►▸<>√vV\s]+(?=\S)/, '')
      .replace(/[\s\uFE0E\uFE0F\u200D✓✔☑✅♥♡❤❥❣•·●○◎◉☆★▶▷►▸<>√]+$/, '')
      .trim();
  }

  function isStatusBarLine(line) {
    if (!STATUS_TOKEN_RE.test(line)) return false;
    const remainder = line
      .replace(/(?:5GA?|5G|4G|3G|LTE|HD|VoLTE|Wi-?Fi|中国移动|中国联通|中国电信|中国广电|无SIM卡|飞行模式|专注|低电量)/gi, ' ')
      .replace(/\d{1,2}[:：]\d{2}/g, ' ')
      .replace(/\b[0-9OQoGDlISZB]{1,4}%?/g, ' ')
      .replace(/[:!！;；.,·•|丨/\\()\[\]'"~`^_=+*\-\s]+/g, '')
      .trim();
    return remainder.length === 0;
  }

  function stripStatusBarLines(lines) {
    if (lines.length < 2) return lines;
    let hasStatusHint = false;
    const headLimit = Math.min(5, lines.length);
    for (let i = 0; i < headLimit; i++) {
      if (STATUS_TOKEN_RE.test(lines[i])) hasStatusHint = true;
    }
    return lines.filter((line, idx) => {
      if (idx < 5) {
        if (isStatusBarLine(line)) return false;
        if (hasStatusHint && /^(?:\d{1,3}|[0-9OQoG][0-9OQoGDlISZB]|[0-9OQoGDlISZB][0-9OQoG])%?$/.test(line)) return false;
        if (/^[:!！;；.,·•|丨ilI\s]{2,}$/.test(line)) return false;
      }
      return true;
    });
  }

  function stripPromoTail(lines) {
    if (lines.length < 3) return lines;
    const isPaymentScreen = lines.some(ln => /(?:支付成功|付款成功|交易成功|账单详情|交易方式|付款方式|支付方式)/.test(ln));
    if (!isPaymentScreen) return lines;
    const cutIdx = lines.findIndex(ln => PROMO_CUTOFF_RE.test(stripDecorGlyphs(ln)));
    return cutIdx >= 2 ? lines.slice(0, cutIdx) : lines;
  }

  function extractDate(text, now) {
    const base = now instanceof Date ? now : new Date();
    const mFull = text.match(/(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
    if (mFull) return `${mFull[1]}-${pad2(Number(mFull[2]))}-${pad2(Number(mFull[3]))}`;
    const mMD = text.match(/(\d{1,2})月(\d{1,2})[日号]/);
    if (mMD) {
      const mo = Number(mMD[1]), da = Number(mMD[2]);
      if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31) {
        let yr = base.getFullYear();
        if (mo > base.getMonth() + 2) yr -= 1;
        return `${yr}-${pad2(mo)}-${pad2(da)}`;
      }
    }
    if (/前天/.test(text)) { const d = new Date(base); d.setDate(d.getDate() - 2); return fmtDateLocal(d); }
    if (/昨天|昨日/.test(text)) { const d = new Date(base); d.setDate(d.getDate() - 1); return fmtDateLocal(d); }
    return fmtDateLocal(base);
  }

  function detectAccount(text, fullNoStatusText, defaultAccount) {
    const payMethodMatch = text.match(/(?:交易方式|付款方式|支付方式|收\/?付款方式|支付渠道)\s*[:\s]\s*([^\n]{1,24})/);
    const methodZone = payMethodMatch ? payMethodMatch[1] : '';
    const checkZone = (z) => {
      if (!z) return null;
      if (/花呗|花贝/.test(z)) return '支付宝';
      if (/信用卡|贷记卡/i.test(z)) return '信用卡';
      if (/储蓄卡|借记卡/i.test(z)) return '储蓄卡';
      if (/支付宝|余额宝/i.test(z)) return '支付宝';
      if (/微信|零钱通|零钱|财付通/i.test(z)) return '微信支付';
      if (/现金/.test(z)) return '现金';
      return null;
    };
    const fromMethod = checkZone(methodZone);
    if (fromMethod) return fromMethod;
    // Bank notifications explicitly referencing Alipay/WeChat quick-pay (e.g. "在支付宝快捷支付", "支出(支付宝)", "在财付通快捷支付")
    if (/(?:在|通过|\(|（)\s*支付宝(?:快捷支付|条码支付|消费|支付|\)|）|-)/.test(text) || /支付宝快捷支付/.test(text)) return '支付宝';
    if (/(?:在|通过|\(|（)\s*(?:财付通|微信)(?:快捷支付|条码支付|消费|支付|转账|\)|）|-)/.test(text) || /(?:财付通|微信)快捷支付/.test(text)) return '微信支付';
    const fromBody = checkZone(text);
    if (fromBody) return fromBody;
    // Check Alipay-specific payment screen UI cues before falling back to default
    if (/(?:回首页|团购神券|交易方式|碰一下支付|支付有礼)/.test(fullNoStatusText || text)) return '支付宝';
    const fromFull = checkZone(fullNoStatusText || '');
    if (fromFull) return fromFull;
    if (/apple\s*pay/i.test(text)) return '信用卡';
    if (/(?:招商|工商|建设|农业|中国|交通|邮储|平安|中信|光大|民生|浦发|兴业|广发|华夏|北京|上海|宁波|掌上)银行|招行|建行|农行|工行|中行/.test(text)) {
      return /信用卡|贷记卡|龙卡信用卡/.test(text) ? '信用卡' : '储蓄卡';
    }
    return defaultAccount || '微信支付';
  }

  function detectSourceLabel(text, fullNoStatusText) {
    const all = fullNoStatusText || text;
    if (/【[^】]{2,12}银行】|(?:您?账户|尾号)\s*\d{4}.*(?:消费|支出|支取|快捷支付|收款|收入|入账|余额)/.test(text)) return '银行通知';
    if (/微信支付|零钱通|微信转账|由财付通/.test(all)) return '微信支付';
    if (/支付宝|花呗|花贝|余额宝|由网联|回首页|交易方式|团购神券|支付有礼/.test(all)) return '支付宝';
    if (/支付成功|付款成功|账单详情/.test(text)) return '支付截图';
    return '智能速记';
  }

  function parseHeroLineAmount(lines, idx) {
    const ln = lines[idx];
    if (!ln) return null;
    // Handle split OCR lines: "¥" then "0.70"
    if (/^[¥$€£Y羊]$/.test(ln) && lines[idx + 1]) {
      const mNext = lines[idx + 1].match(/^(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*元?$/);
      if (mNext) return toNum(mNext[1]);
    }
    // Handle "¥0.70", "¥ 0.70", "Y0.70", "0.70元", or standalone decimal "0.70"
    const mSym = ln.match(/^[¥$€£Y羊]\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*元?$/);
    if (mSym) return toNum(mSym[1]);
    const mUnit = ln.match(/^(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*元$/);
    if (mUnit) return toNum(mUnit[1]);
    const mDec = ln.match(/^(\d+(?:,\d{3})*\.\d{1,2})$/);
    if (mDec) return toNum(mDec[1]);
    return null;
  }

  function extractAmount(lines, text) {
    // 0. Explicit actual-paid label (实付 / 实付款 / 实际支付 / 实付金额) always wins
    for (let i = 0; i < lines.length; i++) {
      const mIn = lines[i].match(/(?:实付款?|实付金额|实际支付|实际付款|实际扣款)\s*[:\s]*(?:人民币|RMB|CNY|[¥$€£])?\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*元?/i);
      if (mIn) {
        const amt = toNum(mIn[1]);
        if (amt) return { amount: amt, sign: '', rawToken: mIn[0] };
      }
      if (/^(?:实付款?|实付金额|实际支付|实际付款|实际扣款)$/.test(lines[i]) && lines[i + 1]) {
        const amt = parseHeroLineAmount(lines, i + 1);
        if (amt) return { amount: amt, sign: '', rawToken: lines[i + 1] };
      }
    }

    // 1. Payment-success screen analysis: hero actual-paid amount + itemized discount deduction verification
    const successIdx = lines.findIndex(ln => /(?:支付成功|付款成功|支付完成|付款完成)/.test(ln));
    if (successIdx !== -1) {
      let heroPaid = null;
      let heroLineIdx = -1;
      let nonSkipChecked = 0;
      for (let i = successIdx + 1; i < Math.min(lines.length, successIdx + 6); i++) {
        const ln = lines[i];
        if (BOILERPLATE_EXACT.has(stripDecorGlyphs(ln)) && !/^[¥$€£Y羊]$/.test(ln)) continue;
        const hAmt = parseHeroLineAmount(lines, i);
        if (hAmt !== null) {
          heroPaid = hAmt;
          heroLineIdx = i;
          break;
        }
        nonSkipChecked++;
        // Allow at most 1 merchant line (WeChat Pay puts merchant between 支付成功 and ¥18.00)
        if (nonSkipChecked > 1) break;
      }

      // Collect itemized negative deductions (e.g., 团购神券 -¥2.00, 活动优惠 -¥0.15, or column-grouped - ¥ 2.00)
      const hasDiscountKeyword = lines.some(ln => DISCOUNT_LABEL_RE.test(ln));
      const deductions = [];
      const deductionLineSet = new Set();

      if (hasDiscountKeyword) {
        for (let i = 0; i < lines.length; i++) {
          const ln = lines[i];
          // Explicit negative deduction on same line: "团购神券 - ¥ 2.00" or "- ¥ 2.00" or "-2.00"
          const mNegSym = ln.match(/-\s*[¥$€£]\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/);
          if (mNegSym) {
            const v = toNum(mNegSym[1]);
            if (v) { deductions.push(v); deductionLineSet.add(i); continue; }
          }
          const mNegPlain = ln.match(/(?:^|\s)-\s*(\d+(?:,\d{3})*\.\d{1,2})\s*元?$/);
          if (mNegPlain && (DISCOUNT_LABEL_RE.test(ln) || i > successIdx)) {
            const v = toNum(mNegPlain[1]);
            if (v) { deductions.push(v); deductionLineSet.add(i); continue; }
          }
          // Inline positive discount after explicit deduction label (not "已优惠"): e.g. "团购神券 减2.00"
          if (DISCOUNT_LABEL_RE.test(ln) && !/^已优惠/.test(ln)) {
            const mSub = ln.match(/(?:立减|满减|抵扣|减免|减)\s*[¥$€£]?\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*元?/);
            if (mSub) {
              const v = toNum(mSub[1]);
              if (v) { deductions.push(v); deductionLineSet.add(i); continue; }
            }
          }
        }
      }

      const totalDiscount = round2(deductions.reduce((s, v) => s + v, 0));

      // Collect all positive non-discount amounts on the payment screen
      const positives = [];
      for (let i = 0; i < lines.length; i++) {
        if (deductionLineSet.has(i)) continue;
        const ln = lines[i];
        if (DISCOUNT_LABEL_RE.test(ln)) continue;
        const hAmt = parseHeroLineAmount(lines, i);
        if (hAmt !== null) {
          positives.push({ amount: hAmt, idx: i, isHero: i === heroLineIdx });
          if (/^[¥$€£Y羊]$/.test(ln)) i++;
          continue;
        }
        const mInline = ln.match(/(?:^|[^-\d])[¥$€£]\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/);
        if (mInline) {
          const v = toNum(mInline[1]);
          if (v) positives.push({ amount: v, idx: i, isHero: false });
        }
      }

      // Mathematical cross-check: if gross - totalDiscount === paid (both present in OCR), pick paid!
      if (totalDiscount > 0 && positives.length >= 2) {
        for (const gross of positives) {
          for (const paid of positives) {
            if (gross === paid) continue;
            if (Math.abs(round2(gross.amount - totalDiscount) - paid.amount) <= 0.02) {
              return {
                amount: paid.amount,
                sign: '',
                rawToken: String(paid.amount),
                discountNote: `原价 ¥${gross.amount.toFixed(2)} - 优惠 ¥${totalDiscount.toFixed(2)}`
              };
            }
          }
        }
      }

      // If OCR completely missed the giant hero paid price (e.g. white text on blue background)
      // and only read the gross merchant price + itemized negative deductions, compute gross - totalDiscount!
      if (totalDiscount > 0 && positives.length === 1) {
        const gross = positives[0].amount;
        const net = round2(gross - totalDiscount);
        if (net > 0) {
          return {
            amount: net,
            sign: '',
            rawToken: String(gross),
            discountNote: `原价 ¥${gross.toFixed(2)} - 优惠 ¥${totalDiscount.toFixed(2)}`
          };
        }
      }

      // Otherwise if a clean hero paid amount was found right after 支付成功/付款成功, use it
      if (heroPaid !== null) {
        return { amount: heroPaid, sign: '', rawToken: String(heroPaid) };
      }
    }

    // 2. General text / bill detail / bank SMS / natural language parsing
    let cleaned = text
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

    // P1: Explicit currency symbol (¥18.00, -¥36.50, ¥ 128.50)
    let m = cleaned.match(/([+-]?)\s*[¥$€£]\s*([+-]?)\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/);
    if (m) {
      const amt = toNum(m[3]);
      if (amt) return { amount: amt, sign: m[1] || m[2] || '', rawToken: m[0] };
    }

    // P2: Standalone signed decimal line (-38.00 / +128.00 in bill detail)
    m = cleaned.match(/^\s*([+-])\s*(\d+(?:,\d{3})*\.\d{1,2})\s*元?\s*$/m);
    if (m) {
      const amt = toNum(m[2]);
      if (amt) return { amount: amt, sign: m[1], rawToken: m[0] };
    }

    // P3: Keyword-anchored amount (bank push/SMS & spoken Chinese; preserve explicit +/- sign!)
    m = cleaned.match(/(?:消费|支出|支取|付款|实付款?|快捷支付|网上支付|条码支付|支付|扣款|扣费|转账|转出|汇出|收入|入账|到账|存入|收到|收款(?!码|方|人(?!民币))|退款|退回|报销|花了|花|买单|共计|合计|金额|应付|总计)[^\d¥+\-\n]{0,12}(?:人民币|RMB|CNY|[¥$€£])?\s*([+-]?)\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*元?/i);
    if (m) {
      const amt = toNum(m[2]);
      if (amt) return { amount: amt, sign: m[1] || '', rawToken: m[0] };
    }

    // P4: Explicit RMB/CNY or trailing 元/块
    m = cleaned.match(/(?:人民币|RMB|CNY)\s*([+-]?)\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i);
    if (m) {
      const amt = toNum(m[2]);
      if (amt) return { amount: amt, sign: m[1] || '', rawToken: m[0] };
    }
    m = cleaned.match(/([+-]?)\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:元|块钱|块)/);
    if (m) {
      const amt = toNum(m[2]);
      if (amt) return { amount: amt, sign: m[1] || '', rawToken: m[0] };
    }

    // P5: Standalone decimal line (18.50 on its own OCR line)
    m = cleaned.match(/^\s*(\d+(?:,\d{3})*\.\d{2})\s*$/m);
    if (m) {
      const amt = toNum(m[1]);
      if (amt) return { amount: amt, sign: '', rawToken: m[0] };
    }

    // P6: Fallback number (for short notes like "瑞幸 18" or "打车 32.5")
    const nums = [];
    const numRe = /([+-]?)\b(\d+(?:,\d{3})*(?:\.\d{1,2})?)\b/g;
    while ((m = numRe.exec(cleaned)) !== null) {
      const amt = toNum(m[2]);
      if (amt) nums.push({ amount: amt, sign: m[1] || '', rawToken: m[0], hasDec: m[2].includes('.') });
    }
    if (nums.length) {
      const dec = nums.find(x => x.hasDec);
      return dec || nums[nums.length - 1];
    }
    return null;
  }

  function detectType(text, sign) {
    if (sign === '+') return 'income';
    if (sign === '-') return 'expense';
    const hasExp = /(?:支付成功|付款成功|实付|快捷支付|网上支付|条码支付|扫码支付|网联消费|消费|支出|支取|扣款|扣费|买单|花了|花掉|转出|付款给)/.test(text);
    const hasInc = /(?:已收钱|收款成功|收款(?!码|方|人(?!民币))|收入|入账|到账|存入|收到|发薪|发工资|工资|薪资|报销|退款|退回|返现|收益|分红|理赔)/.test(text);
    if (hasInc && !hasExp) return 'income';
    return 'expense';
  }

  function cleanMerchantCandidate(ln) {
    return String(ln || '')
      .replace(/\s*[+-]?\s*(?:人民币|RMB|CNY)?\s*[¥$€£]\s*[+-]?\s*\d+(?:,\d{3})*(?:\.\d{1,2})?\s*元?$/i, '')
      .replace(/\s*[+-]?\s*\d+(?:,\d{3})*\.\d{2}\s*元?$/, '')
      .trim();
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

  function buildBankSummaryNote(fullText, type) {
    const bankPatterns = [
      [/招商银行|招行/, '招行'],
      [/中国农业银行|农业银行|农行|掌上银行/, '农行'],
      [/中国建设银行|建设银行|建行/, '建行'],
      [/中国工商银行|工商银行|工行|工银/, '工行'],
      [/中国银行|中行/, '中行'],
      [/交通银行|交行/, '交行'],
      [/中国邮政储蓄银行|邮政储蓄银行|中国邮政银行|邮储银行|邮政储蓄|邮储/, '邮储'],
      [/平安银行/, '平安'],
      [/浦发银行/, '浦发'],
      [/中信银行/, '中信'],
      [/光大银行/, '光大'],
      [/兴业银行/, '兴业'],
      [/民生银行/, '民生'],
      [/广发银行/, '广发']
    ];
    let bankShort = '';
    for (const [re, name] of bankPatterns) {
      if (re.test(fullText)) { bankShort = name; break; }
    }
    const tailMatch = fullText.match(/(?:您?账户|尾号|卡号后四位|末四位)\s*(\d{4})/);
    const tail = tailMatch ? tailMatch[1] : '';
    const isBankAlert = Boolean((bankShort && (tail || /动账|交易提醒|快捷支付|网联|活期余额|储蓄卡|借记卡|信用卡|收款人民币/.test(fullText))) || /您账户\d{4}|您尾号\d{4}/.test(fullText));
    if (!isBankAlert) return '';

    const cardTag = (bankShort || '银行卡') + tail;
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
    return `${cardTag} · 银行卡消费`;
  }

  function extractNote(lines, fullText, amtInfo, type) {
    // 1. Labeled merchant / item fields (bill detail / structured OCR / SMS)
    let merchant = '', item = '';
    const merchLabels = /^(?:收款方|交易对方|商户名称|商户全称|商户|商家|对方|付款方)$/;
    const itemLabels = /^(?:商品说明|商品名称|商品)$/;
    const labeledLines = new Set();
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      const mm = ln.match(/^(?:收款方|交易对方|商户名称|商户全称|商户|商家|对方|付款方)\s*[:\s]\s*(.+)$/);
      if (mm && !merchant) { merchant = cleanMerchantCandidate(mm[1]); labeledLines.add(i); continue; }
      if (merchLabels.test(ln) && lines[i + 1] && !merchant && !PURE_AMT_LINE_RE.test(lines[i + 1])) {
        merchant = cleanMerchantCandidate(lines[i + 1]); labeledLines.add(i); labeledLines.add(i + 1); continue;
      }
      const im = ln.match(/^(?:商品说明|商品名称|商品)\s*[:\s]\s*(.+)$/);
      if (im && !item) { item = cleanMerchantCandidate(im[1]); labeledLines.add(i); continue; }
      if (itemLabels.test(ln) && lines[i + 1] && !item && !PURE_AMT_LINE_RE.test(lines[i + 1])) {
        item = cleanMerchantCandidate(lines[i + 1]); labeledLines.add(i); labeledLines.add(i + 1); continue;
      }
    }

    // Bank SMS/push parenthetical merchant or "商户：XXX"
    if (!merchant) {
      const smsParen = fullText.match(/(?:消费|支出|支取|支付|付款)[^\n(]{0,22}\(([^)]{2,30})\)/);
      if (smsParen) {
        const pVal = cleanRecipientName(smsParen[1]);
        if (pVal) merchant = pVal;
      }
    }
    if (!merchant) {
      const smsMerch = fullText.match(/(?:商户名称|商家名称|收款方|收款人|付款方|交易对方|商户|商家|对方)[:\s]+([^,。;\n]{1,28})/);
      if (smsMerch) {
        const mVal = cleanRecipientName(smsMerch[1]);
        if (mVal) merchant = mVal;
      }
    }
    if (!merchant) {
      const payTo = fullText.match(/(?:已成功|你已成功|您已成功|你已|您已|已|你|您)?(?:向|给)\s*([^,。;\n]{1,28}?)\s*(?:成功)?(?:付款|支付|转账|发红包|转出|转了)/);
      if (payTo) {
        const v = cleanRecipientName(payTo[1]);
        if (v) merchant = v;
      }
    }
    if (!merchant) {
      const giveTo = fullText.match(/(?:已成功|成功|已)?(?:转账给|付款给|支付给|转给|付给)\s*([^,。;\n]{1,28})/);
      if (giveTo) {
        const v = cleanRecipientName(giveTo[1]);
        if (v) merchant = v;
      }
    }
    if (!merchant) {
      const peerAct = fullText.match(/(?:^|\n)([^,。;\n:：]{1,24}?)(?:已收到你的转账|已领取你的红包|向你转账|向你付款|给你转账|给你发来)/);
      if (peerAct) {
        const v = cleanRecipientName(peerAct[1]);
        if (v) merchant = v;
      }
    }
    if (!merchant) {
      const recvFrom = fullText.match(/(?:收到|来自)\s*([^,。;\n]{1,24}?)\s*(?:的)?(?:转账|付款|红包)/);
      if (recvFrom) {
        const v = cleanRecipientName(recvFrom[1]);
        if (v) merchant = v;
      }
    }
    if (!merchant) {
      const smsAt = fullText.match(/在([^,。;\n]{2,22}?)(?:消费|支出|刷卡|付款)/);
      if (smsAt && !/^(?:支付宝|财付通|微信|网上|手机银行)/.test(smsAt[1].trim())) {
        const v = cleanRecipientName(smsAt[1]);
        if (v) merchant = v;
      }
    }

    // Clean summary note for structured bank push/SMS notifications when no specific merchant name is present
    if (!merchant && !item) {
      const bankSummary = buildBankSummaryNote(fullText, type);
      if (bankSummary) return bankSummary;
    }

    // Multi-line OCR candidate extraction (strips decorative icons like "♥ 支付成功" & trailing inline prices like "幸运咖 ¥ 2.85")
    const ocrCandidates = [];
    if (lines.length >= 2) {
      for (let i = 0; i < lines.length; i++) {
        if (labeledLines.has(i)) continue;
        const rawLn = stripDecorGlyphs(lines[i]);
        if (!rawLn || rawLn.length < 2) continue;
        if (BOILERPLATE_EXACT.has(rawLn)) continue;
        if (/^(?:支付成功|付款成功|交易成功|收款成功|支付完成|付款完成)(?:\s*回首页)?$/.test(rawLn)) continue;
        if (META_LINE_RE.test(rawLn) || DISCOUNT_LABEL_RE.test(rawLn)) continue;
        if (PURE_AMT_LINE_RE.test(rawLn)) continue;
        if (/^【[^】]{2,12}银行】/.test(rawLn)) continue;
        if (/^\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}/.test(rawLn)) continue;
        if (/^(?:点击|查看|立即|使用|已优惠|满\d|减\d|可享|本服务由|下笔|最高|另得)/.test(rawLn)) continue;
        const ln = stripDecorGlyphs(cleanMerchantCandidate(rawLn));
        if (!ln || ln.length < 2) continue;
        if (BOILERPLATE_EXACT.has(ln) || META_LINE_RE.test(ln) || DISCOUNT_LABEL_RE.test(ln)) continue;
        if (/^(?:支付成功|付款成功|交易成功|收款成功|支付完成|付款完成)(?:\s*回首页)?$/.test(ln)) continue;
        if (/^[\d\s.,:%/\\!！|丨\-+¥$€£♥♡✓✔]+$/.test(ln)) continue;
        ocrCandidates.push(ln);
      }
    }

    if (!merchant && ocrCandidates.length) {
      merchant = ocrCandidates[0];
    }

    if (merchant || item) {
      const parts = [];
      if (merchant) parts.push(merchant);
      if (item && (!merchant || (!merchant.includes(item) && !item.includes(merchant)))) parts.push(item);
      else if (!item && ocrCandidates.length > 1 && ocrCandidates[0] === merchant) parts.push(ocrCandidates[1]);
      return parts.join(' · ').slice(0, 60);
    }

    // 3. Natural language / single-line SMS cleanup
    let clean = fullText
      .replace(/【[^】]{2,16}】/g, ' ')
      .replace(/(?:您?(?:账户|尾号)\s*\d{2,6}(?:的)?(?:信用卡|储蓄卡|借记卡|账户)?)/g, ' ')
      .replace(/(?:当前|可用|账户|交易后|剩余)?(?:余额|可用额度|信用额度|额度)\s*[:为]?\s*(?:人民币|RMB|CNY|[¥$€£])?\s*\d+(?:,\d{3})*(?:\.\d{1,2})?\s*元?/gi, ' ')
      .replace(/\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}日?/g, ' ')
      .replace(/\d{1,2}月\d{1,2}[日号]/g, ' ')
      .replace(/\d{1,2}:\d{2}(?::\d{2})?/g, ' ')
      .replace(/\d{1,2}时\d{1,2}分(?:\d{1,2}秒)?/g, ' ')
      .replace(/[¥$€£]\s*[+-]?\s*\d+(?:,\d{3})*(?:\.\d{1,2})?/g, ' ');
    if (amtInfo && amtInfo.amount) {
      const numStr = String(amtInfo.amount).replace('.', '\\.');
      const decTail = String(amtInfo.amount).includes('.') ? '0*' : '(?:\\.0+)?';
      clean = clean.replace(new RegExp(`[+-]?\\s*${numStr}${decTail}\\s*(?:元|块钱|块)?`, 'g'), ' ');
    }
    clean = clean
      .replace(/(?:微信支付|支付宝|花呗|余额宝|零钱通|零钱|信用卡|储蓄卡|借记卡|账户|现金|微信|人民币|RMB|CNY)/gi, ' ')
      .replace(/(?:今天|昨天|昨日|前天|刚才|刚刚|于|在|用|通过|花了|花掉|消费了|消费|支出了|支出|支取|付款了|付款|支付了|支付|买了|买单|付了|收到|收入|入账|到账|存入|元|块钱|块)/g, ' ')
      .replace(/[，,。.!！?？;；:：()（）\-+]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return clean.slice(0, 60);
  }

  function parse(rawText, opts = {}) {
    const normalized = normalizeText(rawText);
    if (!normalized) return { ok: false, error: '剪贴板为空，请先复制支付文字或敲两下背面截屏识别' };
    const rawLines = normalized.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const noStatusLines = stripStatusBarLines(rawLines);
    const fullNoStatusText = noStatusLines.join('\n');
    const lines = stripPromoTail(noStatusLines);
    const bodyText = lines.join('\n');
    if (!bodyText) return { ok: false, error: '未识别到有效账单内容' };

    const amtInfo = extractAmount(lines, bodyText);
    if (!amtInfo) return { ok: false, error: '未在文本中识别到有效金额，可尝试手动输入如「瑞幸 18」' };

    const type = detectType(bodyText, amtInfo.sign);
    const date = extractDate(bodyText, opts.now);
    const account = detectAccount(bodyText, fullNoStatusText, opts.defaultAccount);
    const sourceLabel = detectSourceLabel(bodyText, fullNoStatusText);
    const note = extractNote(lines, bodyText, amtInfo, type);

    const cls = BillImporter.classify({
      type,
      merchant: note,
      note,
      categories: opts.categories || [],
      customRules: opts.customRules || []
    });

    return {
      ok: true,
      amount: amtInfo.amount,
      discountNote: amtInfo.discountNote || '',
      type,
      categoryId: cls.categoryId,
      matchedBy: cls.matchedBy,
      confidence: cls.confidence,
      date,
      account,
      note,
      sourceLabel
    };
  }

  return { parse };
})();

/* ==================== ANDROID NOTIFICATION CROSS-CHANNEL DEDUP ==================== */
const AutoNotifDedup = (() => {
  'use strict';

  const WALLET_PKGS = new Set(['com.tencent.mm', 'com.eg.android.AlipayGphone']);
  const THIRD_PARTY_HINT_RE = /(?:支付宝|财付通|微信|网联|银联|快捷支付|网上支付|第三方支付|条码支付|花呗)/;
  const AUTO_NOISE_RE = /(?:验证码|动态密码|校验码|奖品|中奖|体验金|理财体验|理财产品|现金类理财|立减金|代金券|优惠券|满减券|消费券|免息券|加息券|抵扣券|话费券|刷卡金|返现券|卡券|红包雨|最高领|免费领|红包待使用|点击领取|立即领取|去领取|抽奖|理财推荐|七日年化|预期收益|可借额度|最高可借|授信额度|额度提升|借款|贷款|账单分期|最低还款|广告|立即查看优惠|待领取|账单已出|还款提醒|最后还款日|账单金额|本月账单|待还金额|应还金额|信用卡账单|积分即将过期|余额不足|支付失败|扣款失败|交易失败|转账失败|付款失败|权益已到账)/;
  const AUTO_TX_ACTION_RE = /(?:支付|付款|消费|支出|支取|扣款|扣费|刷卡|转出|汇出|转账|收款(?!码|方|人(?!民币))|收入|入账|到账|存入|汇入|转入|退款|退回|工资|薪资|发薪|代发|报销|结息|分红|交易(?:提醒|成功|完成|金额)|动账(?:提醒|通知)|(?:金额|人民币|RMB|CNY|[¥￥])\s*[+-]\s*\d)/i;
  const GENERIC_NOTE_RE = /^(?:自动记账|支付成功|付款成功|消费|支出|扣款|快捷支付|网上支付|网联消费|银行卡消费|支付宝|微信支付|财付通|微信|花呗|储蓄卡|信用卡|动账提醒|交易提醒|支付通知|服务通知|微信支付凭证|你已支付|你已成功付款|交易完成|支取|转出|入账)$/;

  const WINDOW_SAME_PKG_EXACT_MS = 5 * 1000;
  const WINDOW_SAME_PKG_DOUBLE_MS = 8 * 1000;
  const WINDOW_CROSS_CHANNEL_MS = 180 * 1000;
  const WINDOW_CROSS_WITH_HINT_MS = 300 * 1000;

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

  function detectBankId(pkg, text) {
    const hay = `${pkg || ''}\n${text || ''}`;
    for (const [re, id] of BANK_ID_PATTERNS) {
      if (re.test(hay)) return id;
    }
    return '';
  }

  function extractCardTail(text) {
    const m = String(text || '').match(/(?:您?账户|尾号|卡号后四位|末四位)\s*(\d{4})/);
    return m ? m[1] : '';
  }

  function extractMinuteStamp(text) {
    const m = String(text || '').match(/(\d{1,2})月(\d{1,2})[日号]\s*(\d{1,2})[:时](\d{2})/);
    return m ? `${Number(m[1])}-${Number(m[2])} ${String(m[3]).padStart(2, '0')}:${m[4]}` : '';
  }

  function inferChannel(item) {
    if (item && (item.channel === 'wallet' || item.channel === 'bank')) return item.channel;
    const pkg = String(item?.pkg || '');
    if (WALLET_PKGS.has(pkg)) return 'wallet';
    if (pkg) return 'bank';
    const acct = String(item?.accountHint || '');
    return (acct === '支付宝' || acct === '微信支付') ? 'wallet' : 'bank';
  }

  function isGenericNote(note) {
    const s = String(note || '').trim();
    if (!s || s.length < 2 || GENERIC_NOTE_RE.test(s)) return true;
    if (/^(?:支付宝快捷支付|微信快捷支付|支付宝支出|支付宝转账|支付宝收款|支付宝入账|微信支出|微信转账|微信收款|微信入账)/.test(s)) return true;
    if (/(?:招行|农行|建行|工行|中行|交行|邮储|平安|浦发|中信|光大|兴业|民生|广发|银行卡)\d{0,4}\s*·\s*(?:消费|网联消费|快捷支付|网上支付|信用卡消费|银行卡消费|收款|收入)/.test(s)) return true;
    if (/您?尾号\s*\d{2,6}/.test(s)) return true;
    if (/^(?:招商|工商|建设|农业|中国|交通|邮储|平安|中信|光大|民生|浦发|兴业|广发|华夏|北京|上海|宁波)银行(?:\s*·\s*(?:账户|储蓄卡|信用卡|消费|支出|扣款|动账|交易).*)?$/.test(s)) return true;
    return false;
  }

  function hasThirdPartyHint(text) {
    return THIRD_PARTY_HINT_RE.test(String(text || ''));
  }

  function confScore(confidence, categoryId) {
    const isOther = categoryId === 'other_exp' || categoryId === 'other_inc';
    if (isOther) return 0;
    if (confidence === 'high') return 3;
    if (confidence === 'medium') return 2;
    return 1;
  }

  function findDuplicate(existingTxs, incoming) {
    const incBankId = detectBankId(incoming.pkg, incoming.rawShort);
    const incTail = extractCardTail(incoming.rawShort);
    const incStamp = extractMinuteStamp(incoming.rawShort);
    let best = null;
    let bestDt = Infinity;

    for (const tx of existingTxs) {
      if (!tx || tx.demo) continue;
      if (tx.type !== incoming.parsed.type) continue;
      if (Math.abs(Number(tx.amount) - Number(incoming.parsed.amount)) >= 0.005) continue;

      const meta = tx.autoMeta;
      const refTs = meta ? Number(meta.ts) : Number(tx.createdAt || 0);
      if (!refTs || !Number.isFinite(refTs)) continue;

      const dt = Math.abs(incoming.ts - refTs);
      if (dt > WINDOW_CROSS_WITH_HINT_MS) continue;

      if (meta) {
        const pkgs = Array.isArray(meta.pkgs) ? meta.pkgs : [];
        const channels = Array.isArray(meta.channels) ? meta.channels : [];
        const rawTexts = Array.isArray(meta.rawTexts) ? meta.rawTexts : [];
        const exBankId = meta.bankId || detectBankId(pkgs.join(' '), rawTexts.join('\n') + '\n' + (tx.note || ''));
        const exTail = meta.cardTail || extractCardTail(rawTexts.join('\n') + '\n' + (tx.note || ''));
        const exStamp = extractMinuteStamp(rawTexts.join('\n'));
        if (exTail && incTail && exTail !== incTail) continue;

        const samePkg = incoming.pkg && pkgs.includes(incoming.pkg);

        if (samePkg) {
          if (exStamp && incStamp && exStamp !== incStamp) continue;
          const isExact = rawTexts.includes(incoming.rawShort);
          if (isExact && dt <= WINDOW_SAME_PKG_EXACT_MS && dt < bestDt) {
            best = tx; bestDt = dt;
          } else if (!isExact && dt <= WINDOW_SAME_PKG_DOUBLE_MS && dt < bestDt) {
            best = tx; bestDt = dt;
          }
          continue;
        }

        // Different package: merge wallet <-> bank (e.g. Alipay/WeChat + Bank card/SMS/UnionPay)
        // or bank <-> bank ONLY when same bank/SMS (never merge CMB with ABC/CCB!), never wallet <-> wallet
        const txHasWallet = channels.includes('wallet');
        const txHasBank = channels.includes('bank');
        let allowCross = false;
        if (incoming.channel === 'wallet' && txHasBank && !txHasWallet) {
          allowCross = true;
        } else if (incoming.channel === 'bank') {
          if (txHasWallet && !txHasBank) {
            allowCross = true;
          } else if (txHasBank) {
            const banksConflict = Boolean(exBankId && incBankId && exBankId !== incBankId);
            const stampsConflict = Boolean(exStamp && incStamp && exStamp !== incStamp);
            if (!banksConflict && !stampsConflict) allowCross = true;
          }
        }

        if (!allowCross) continue;

        const maxWin = (incoming.hasThirdPartyHint || meta.hasThirdPartyHint)
          ? WINDOW_CROSS_WITH_HINT_MS
          : WINDOW_CROSS_CHANNEL_MS;
        if (dt <= maxWin && dt < bestDt) {
          best = tx; bestDt = dt;
        }
      } else {
        // Non-auto tx (e.g. manual / SmartPaste): suppress delayed bank echo for a just-recorded wallet payment
        const txIsWalletAcct = tx.account === '支付宝' || tx.account === '微信支付';
        if (incoming.channel === 'bank' && txIsWalletAcct) {
          const maxWin = incoming.hasThirdPartyHint ? WINDOW_CROSS_WITH_HINT_MS : WINDOW_CROSS_CHANNEL_MS;
          if (dt <= maxWin && dt < bestDt) {
            best = tx; bestDt = dt;
          }
        }
      }
    }

    return best;
  }

  function mergeIntoExisting(existing, incoming) {
    let upgraded = false;
    if (!existing.autoMeta) {
      existing.autoMeta = {
        ts: Number(existing.createdAt || incoming.ts),
        lastTs: incoming.ts,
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
    const incBankId = detectBankId(incoming.pkg, incoming.rawShort);
    const incTail = extractCardTail(incoming.rawShort);
    if (incoming.pkg && !meta.pkgs.includes(incoming.pkg)) meta.pkgs.push(incoming.pkg);
    if (incoming.channel && !meta.channels.includes(incoming.channel)) meta.channels.push(incoming.channel);
    if (incBankId && !meta.bankId) meta.bankId = incBankId;
    if (incTail && !meta.cardTail) meta.cardTail = incTail;
    if (incoming.rawShort && !meta.rawTexts.includes(incoming.rawShort)) {
      meta.rawTexts.push(incoming.rawShort);
      if (meta.rawTexts.length > 4) meta.rawTexts.shift();
    }
    meta.lastTs = Math.max(Number(meta.lastTs || 0), incoming.ts);
    if (incoming.hasThirdPartyHint) meta.hasThirdPartyHint = true;

    const exScore = confScore(meta.confidence, existing.categoryId);
    const inScore = confScore(incoming.parsed.confidence, incoming.parsed.categoryId);

    // If bank notification arrived first and wallet notification (Alipay/WeChat) arrived second,
    // upgrade account/merchant/category using the richer wallet info.
    if (incoming.channel === 'wallet' && !prevHadWallet) {
      if (incoming.parsed.account && incoming.parsed.account !== existing.account) {
        existing.account = incoming.parsed.account;
        upgraded = true;
      }
      if (!isGenericNote(incoming.parsed.note)) {
        existing.note = incoming.parsed.note;
        upgraded = true;
      }
    } else if ((isGenericNote(existing.note) || (exScore === 0 && inScore > 0)) && !isGenericNote(incoming.parsed.note)) {
      existing.note = incoming.parsed.note;
      upgraded = true;
    }

    if (inScore > exScore) {
      existing.categoryId = incoming.parsed.categoryId;
      meta.confidence = incoming.parsed.confidence;
      upgraded = true;
    }

    return upgraded;
  }

  function processBatch(existingTxs, rawItems, parseFn, makeIdFn, opts = {}) {
    const autoSave = opts.autoSave !== false;
    const prepared = [];

    for (let i = 0; i < rawItems.length; i++) {
      const item = rawItems[i];
      const combined = [item.title || '', item.text || ''].filter(Boolean).join('\n').trim();
      if (!combined) continue;
      if (AUTO_NOISE_RE.test(combined) || !AUTO_TX_ACTION_RE.test(combined)) continue;
      const ts = Number(item.timestamp) || Date.now();
      const parsed = parseFn(combined, item, ts);
      if (!parsed || !parsed.ok) continue;
      prepared.push({
        idx: i,
        item,
        ts,
        pkg: String(item.pkg || ''),
        channel: inferChannel(item),
        rawText: combined,
        rawShort: combined.slice(0, 120),
        hasThirdPartyHint: hasThirdPartyHint(combined),
        parsed
      });
    }

    // Sort chronologically; when a wallet alert and bank alert arrive within 15s of each other,
    // process the wallet alert first so its merchant & payment channel take priority cleanly.
    prepared.sort((a, b) => {
      const diff = a.ts - b.ts;
      if (Math.abs(diff) <= 15000 && a.channel !== b.channel) {
        return a.channel === 'wallet' ? -1 : 1;
      }
      return diff || (a.idx - b.idx);
    });

    let addedCount = 0;
    let mergedCount = 0;
    let upgradedCount = 0;
    let lastTxId = null;
    let firstForConfirm = null;

    if (!autoSave) {
      // In confirm-modal mode, skip items that duplicate an already-saved transaction and pick the richest wallet item first
      const confirmCandidates = [];
      for (const inc of prepared) {
        if (findDuplicate(existingTxs, inc)) {
          mergedCount++;
          continue;
        }
        // Also deduplicate within the pending confirm batch itself
        const incBank = detectBankId(inc.pkg, inc.rawShort);
        const incTail = extractCardTail(inc.rawShort);
        const dupInBatch = confirmCandidates.some(prev => {
          if (prev.parsed.type !== inc.parsed.type) return false;
          if (Math.abs(prev.parsed.amount - inc.parsed.amount) >= 0.005) return false;
          if (Math.abs(prev.ts - inc.ts) > WINDOW_CROSS_WITH_HINT_MS) return false;
          const prevTail = extractCardTail(prev.rawShort);
          if (prevTail && incTail && prevTail !== incTail) return false;
          const prevBank = detectBankId(prev.pkg, prev.rawShort);
          if (prev.channel === 'bank' && inc.channel === 'bank' && prevBank && incBank && prevBank !== incBank) return false;
          if (prev.pkg === inc.pkg) return Math.abs(prev.ts - inc.ts) <= WINDOW_SAME_PKG_DOUBLE_MS;
          return prev.channel !== inc.channel || (prev.channel === 'bank' && inc.channel === 'bank');
        });
        if (dupInBatch) {
          mergedCount++;
          continue;
        }
        confirmCandidates.push(inc);
      }
      if (confirmCandidates.length) firstForConfirm = confirmCandidates[0].rawText;
      return { addedCount, mergedCount, upgradedCount, lastTxId, firstForConfirm };
    }

    for (const inc of prepared) {
      const dup = findDuplicate(existingTxs, inc);
      if (dup) {
        const didUpgrade = mergeIntoExisting(dup, inc);
        mergedCount++;
        if (didUpgrade) upgradedCount++;
        continue;
      }
      const tx = {
        id: makeIdFn(),
        date: inc.parsed.date,
        type: inc.parsed.type,
        categoryId: inc.parsed.categoryId,
        amount: inc.parsed.amount,
        account: inc.parsed.account || inc.item.accountHint || opts.defaultAccount || '微信支付',
        note: inc.parsed.note || inc.item.title || '自动记账',
        createdAt: inc.ts,
        autoMeta: {
          ts: inc.ts,
          lastTs: inc.ts,
          channels: [inc.channel],
          pkgs: inc.pkg ? [inc.pkg] : [],
          rawTexts: [inc.rawShort],
          bankId: detectBankId(inc.pkg, inc.rawShort),
          cardTail: extractCardTail(inc.rawShort),
          confidence: inc.parsed.confidence || 'low',
          hasThirdPartyHint: inc.hasThirdPartyHint
        }
      };
      existingTxs.unshift(tx);
      lastTxId = tx.id;
      addedCount++;
    }

    return { addedCount, mergedCount, upgradedCount, lastTxId, firstForConfirm };
  }

  return { inferChannel, isGenericNote, hasThirdPartyHint, findDuplicate, mergeIntoExisting, processBatch };
})();

/* ==================== MAIN APPLICATION ==================== */
(() => {
  'use strict';
  const STORAGE_KEY = 'where_money_went_kitty_v3';
  const ACCOUNTS = ['微信支付', '支付宝', '信用卡', '储蓄卡', '现金'];
  const KITTY_TIPS = [
    '每天花 5 秒记一笔，月底不再疑惑钱去哪了喵～',
    '喝奶茶或点外卖前，先瞄一眼本月餐饮预算吧～',
    '微信和支付宝账单可以直接导入，小猫帮你自动归类！',
    '晒着太阳慢慢存钱，钱包也会像小雏菊一样越长越好～',
    '省下的一杯咖啡钱，月底就能攒出小惊喜喵！'
  ];
  const ICONS = {
    food:'<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    transport:'<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
    shopping:'<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    housing:'<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    entertainment:'<circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/>',
    health:'<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    education:'<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
    social:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    salary:'<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
    invest:'<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    bonus:'<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    tag:'<path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/>'
  };
  const DEFAULT_CATS = [
    { id:'food', name:'餐饮美食', type:'expense', color:'--cat-c1', icon:'food', builtin:true },
    { id:'shopping', name:'购物消费', type:'expense', color:'--cat-c2', icon:'shopping', builtin:true },
    { id:'housing', name:'居住缴费', type:'expense', color:'--cat-c3', icon:'housing', builtin:true },
    { id:'transport', name:'交通出行', type:'expense', color:'--cat-c5', icon:'transport', builtin:true },
    { id:'entertainment', name:'休闲娱乐', type:'expense', color:'--cat-c4', icon:'entertainment', builtin:true },
    { id:'health', name:'医疗健康', type:'expense', color:'--cat-c6', icon:'health', builtin:true },
    { id:'education', name:'学习成长', type:'expense', color:'--cat-primary', icon:'education', builtin:true },
    { id:'social', name:'人情往来', type:'expense', color:'--cat-warning', icon:'social', builtin:true },
    { id:'other_exp', name:'其他支出', type:'expense', color:'--muted-foreground', icon:'tag', builtin:true },
    { id:'salary', name:'工资薪水', type:'income', color:'--cat-success', icon:'salary', builtin:true },
    { id:'bonus', name:'奖金补贴', type:'income', color:'--cat-c2', icon:'bonus', builtin:true },
    { id:'invest', name:'理财收益', type:'income', color:'--cat-c1', icon:'invest', builtin:true },
    { id:'side', name:'副业兼职', type:'income', color:'--cat-c3', icon:'tag', builtin:true },
    { id:'refund', name:'报销退款', type:'income', color:'--cat-c5', icon:'tag', builtin:true },
    { id:'other_inc', name:'其他收入', type:'income', color:'--muted-foreground', icon:'tag', builtin:true }
  ];

  const fmtDate = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const parseDate = s => { const [y,m,d] = (s||'').split('-').map(Number); return (y&&m&&d) ? new Date(y,m-1,d) : new Date(); };
  const monthKey = (y,m) => `${y}-${String(m+1).padStart(2,'0')}`;
  const monthLabel = (y,m) => `${y}年${m+1}月`;
  const wkCN = s => ['周日','周一','周二','周三','周四','周五','周六'][parseDate(s).getDay()];
  const esc = s => String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const genId = () => 'tx_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,7);
  const iconSvg = (k, sz=15) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]||ICONS.tag}</svg>`;

  function buildDemo() {
    const now = new Date(), cy = now.getFullYear(), cm = now.getMonth(), md = Math.max(now.getDate(), 1);
    const dt = (off, day) => {
      const d = new Date(cy, cm + off, 1);
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      const cap = (d.getFullYear() === cy && d.getMonth() === cm) ? Math.min(last, md) : last;
      return fmtDate(new Date(d.getFullYear(), d.getMonth(), Math.max(1, Math.min(day, cap))));
    };
    const txs = [];
    const add = (o,d,ty,c,a,ac,n) => txs.push({ id:genId()+txs.length, date:dt(o,d), type:ty, categoryId:c, amount:Number(a), account:ac, note:n, demo:true });
    add(0,1,'expense','housing',2400,'储蓄卡','本月房租');
    add(0,2,'expense','food',36.5,'微信支付','美团外卖 · 工作餐');
    add(0,2,'expense','food',18,'微信支付','瑞幸咖啡 · 生椰拿铁');
    add(0,3,'expense','transport',14,'支付宝','地铁乘车码');
    add(0,4,'expense','shopping',189,'支付宝','京东超市 · 日用品');
    add(0,5,'income','salary',12800,'储蓄卡','月度工资');
    add(0,5,'expense','housing',168.4,'支付宝','水电燃气缴费');
    add(0,6,'expense','food',268,'信用卡','海底捞 · 周末聚餐');
    add(0,6,'expense','entertainment',98,'微信支付','猫眼电影 · 电影票');
    add(0,7,'expense','transport',42.5,'微信支付','滴滴出行 · 周末打车');
    add(0,8,'expense','food',24,'微信支付','全家便利店 · 早餐咖啡');
    add(0,9,'expense','education',99,'支付宝','微信读书 · 会员与书籍');
    add(0,10,'expense','shopping',359,'信用卡','优衣库 · 保暖卫衣');
    add(0,11,'expense','entertainment',30,'微信支付','网易云音乐 & iCloud');
    add(0,12,'expense','health',145,'支付宝','大药房 · 常用药与维生素');
    add(0,13,'expense','social',200,'微信支付','微信红包 · 同事生日');
    add(0,14,'expense','food',146,'支付宝','盒马鲜生 · 周末生鲜');
    add(0,15,'income','invest',312.5,'支付宝','余额宝与理财收益');
    [
      { o:-1, r:2400, f:1240, s:820, tr:210, e:360, ot:190, sal:12800, ex:420 },
      { o:-2, r:2400, f:1120, s:1460, tr:260, e:480, ot:250, sal:12800, ex:260 },
      { o:-3, r:2400, f:1310, s:640, tr:195, e:290, ot:180, sal:12500, ex:600 },
      { o:-4, r:2400, f:1080, s:950, tr:240, e:410, ot:310, sal:12500, ex:340 },
      { o:-5, r:2400, f:1190, s:710, tr:180, e:320, ot:150, sal:12500, ex:290 }
    ].forEach(h => {
      add(h.o,1,'expense','housing',h.r,'储蓄卡','月度房租');
      add(h.o,5,'income','salary',h.sal,'储蓄卡','月度工资');
      add(h.o,9,'expense','food',Math.round(h.f*0.45),'微信支付','上旬日常餐饮');
      add(h.o,14,'expense','shopping',h.s,'支付宝','淘宝/京东网购');
      add(h.o,17,'expense','transport',h.tr,'支付宝','日常通勤打车');
      add(h.o,20,'expense','entertainment',h.e,'微信支付','休闲娱乐');
      add(h.o,23,'expense','food',Math.round(h.f*0.55),'微信支付','下旬餐饮聚餐');
      add(h.o,25,'expense','housing',h.ot,'支付宝','水电网杂费');
      add(h.o,26,'income','invest',h.ex,'支付宝','理财收益');
    });
    return { isDemo:true, currency:'¥', customCover:'', monthlyBudget:6000, categoryBudgets:{ food:1500, shopping:1000, entertainment:500, transport:300 }, customRules:[], categories:DEFAULT_CATS.map(c=>({...c})), transactions:txs, deletedIds:[], metaUpdatedAt:0 };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && Array.isArray(p.transactions)) return {
          isDemo:Boolean(p.isDemo), currency:p.currency||'¥', customCover:p.customCover||'',
          monthlyBudget:Number(p.monthlyBudget)>=0?Number(p.monthlyBudget):6000,
          categoryBudgets:p.categoryBudgets||{}, customRules:Array.isArray(p.customRules)?p.customRules:[],
          categories:Array.isArray(p.categories)&&p.categories.length?p.categories:DEFAULT_CATS.map(c=>({...c})),
          transactions:p.transactions,
          deletedIds:Array.isArray(p.deletedIds)?p.deletedIds:[],
          metaUpdatedAt:Number(p.metaUpdatedAt)||0
        };
      }
    } catch (e) {}
    return buildDemo();
  }
  function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }

  const now0 = new Date();
  let state = loadState();
  const ui = {
    activeTab:'overview', year:now0.getFullYear(), month:now0.getMonth(),
    qaType:'expense', qaManual:false, breakdownType:'expense', trendMode:'daily',
    selectedCat:null, hoveredCat:null, modalType:'expense', modalCat:'food', modalManual:false,
    lastAccount:'微信支付', toastTimer:null, importPreview:null, importFilter:'all', kittyTipIdx:-1,
    filters:{ search:'', scope:'month', type:'all', category:'all', account:'all', sort:'date_desc' }
  };

  const fmtMoney = (v, o={}) => {
    const n = Number(v)||0, a = Math.abs(n);
    const s = o.compact && a >= 10000 ? (a/10000).toFixed(1)+'万' : a.toLocaleString('zh-CN', { minimumFractionDigits:o.noDecimals?0:2, maximumFractionDigits:o.noDecimals?0:2 });
    return `${n<0?'-':(o.plus&&n>0?'+':'')}${state.currency}${s}`;
  };
  const getCat = id => state.categories.find(c=>c.id===id) || { id:'u', name:'未分类', type:'expense', color:'--muted-foreground', icon:'tag' };
  const monthTxsOf = (y,m) => { const p = monthKey(y,m); return state.transactions.filter(t=>(t.date||'').startsWith(p)); };
  const sumType = (list, ty) => list.reduce((s,t)=>t.type===ty?s+Number(t.amount||0):s, 0);

  function applyCover() {
    const img = document.getElementById('kitty-hero-img'), rb = document.getElementById('btn-reset-cover');
    if (img) img.src = state.customCover || DEFAULT_HERO_DATA;
    if (rb) rb.classList.toggle('hidden', !state.customCover);
  }

  function toast(msg, undoCb=null) {
    const el = document.getElementById('toast'), ub = document.getElementById('toast-undo');
    document.getElementById('toast-msg').textContent = msg;
    if (undoCb) { ub.classList.remove('hidden'); ub.onclick = () => { undoCb(); el.classList.add('hidden'); }; }
    else { ub.classList.add('hidden'); ub.onclick = null; }
    el.classList.remove('hidden');
    clearTimeout(ui.toastTimer);
    ui.toastTimer = setTimeout(() => el.classList.add('hidden'), undoCb ? 5000 : 2800);
  }

  function renderChrome() {
    document.getElementById('btn-current-month').textContent = monthLabel(ui.year, ui.month);
    ['qa-currency-symbol','modal-currency-symbol','budget-currency-symbol'].forEach(id => document.getElementById(id).textContent = state.currency);
    document.getElementById('setting-currency').value = state.currency;
    document.getElementById('demo-banner').classList.toggle('hidden', !state.isDemo);
    document.getElementById('badge-ledger-count').textContent = String(monthTxsOf(ui.year, ui.month).length);
    applyCover();

    document.querySelectorAll('.nav-tab').forEach(b => {
      const act = b.dataset.tab === ui.activeTab;
      b.style.borderBottomColor = act ? 'var(--cat-primary)' : 'transparent';
      b.style.color = act ? 'var(--cat-primary)' : 'var(--muted-foreground)';
      b.style.fontWeight = act ? '650' : '500';
    });
    document.querySelectorAll('.mob-tab').forEach(b => {
      const act = b.dataset.tab === ui.activeTab;
      b.style.color = act ? 'var(--cat-primary)' : 'var(--muted-foreground)';
      b.style.fontWeight = act ? '650' : '500';
    });
    ['overview','ledger','import','budget'].forEach(t => document.getElementById(`view-${t}`).classList.toggle('hidden', ui.activeTab !== t));
  }

  function renderQuickAdd() {
    document.querySelectorAll('.qa-type-btn').forEach(b => {
      const act = b.dataset.type === ui.qaType;
      b.style.background = act ? 'var(--cat-primary)' : 'transparent';
      b.style.color = act ? 'var(--cat-primary-fg)' : 'var(--muted-foreground)';
    });
    const sel = document.getElementById('qa-category'), prev = sel.value;
    const cats = state.categories.filter(c=>c.type===ui.qaType);
    sel.innerHTML = cats.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    if (cats.some(c=>c.id===prev)) sel.value = prev;
  }

  function renderOverview() {
    const mTxs = monthTxsOf(ui.year, ui.month);
    const prevD = new Date(ui.year, ui.month - 1, 1);
    const prevExp = sumType(monthTxsOf(prevD.getFullYear(), prevD.getMonth()), 'expense');
    const exps = mTxs.filter(t=>t.type==='expense'), incs = mTxs.filter(t=>t.type==='income');
    const totExp = sumType(mTxs,'expense'), totInc = sumType(mTxs,'income'), bal = totInc - totExp;
    const now = new Date(), isCur = ui.year===now.getFullYear() && ui.month===now.getMonth();
    const dim = new Date(ui.year, ui.month+1, 0).getDate(), elapsed = isCur ? Math.max(now.getDate(),1) : dim;

    document.getElementById('kpi-expense').textContent = fmtMoney(totExp);
    document.getElementById('kpi-exp-sub').textContent = `日均 ${fmtMoney(totExp/elapsed)} · 共 ${exps.length} 笔`;
    const dEl = document.getElementById('kpi-exp-delta');
    if (prevExp > 0 && totExp > 0) {
      const pct = ((totExp - prevExp) / prevExp) * 100;
      dEl.textContent = `较上月 ${pct>0?'+':''}${pct.toFixed(1)}%`;
      dEl.style.background = pct > 0 ? 'rgba(244,132,140,0.36)' : 'rgba(130,224,168,0.34)';
    } else {
      dEl.textContent = totExp > 0 ? '首月记录' : '暂无支出';
      dEl.style.background = 'rgba(255,253,245,0.22)';
    }

    const bud = Number(state.monthlyBudget)||0;
    const moodEl = document.getElementById('kitty-mood-badge'), speechEl = document.getElementById('kitty-speech-text');
    let whisper = '';
    if (!exps.length) { moodEl.textContent = '小猫打盹中 · 账本空空'; whisper = '这个月还没有记账喵，点下面「+」记下第一笔吧～'; }
    else if (bud > 0) {
      const pct = (totExp / bud) * 100;
      if (pct >= 100) { moodEl.textContent = `小猫提醒 · 已超支 ${fmtMoney(totExp-bud,{noDecimals:true})}`; whisper = '钱包君有点瘦啦！接下来几天陪小猫一起省省花喵～'; }
      else if (pct >= 75) { moodEl.textContent = `认真守护 · 预算已用 ${pct.toFixed(0)}%`; whisper = `还剩 ${fmtMoney(bud-totExp,{noDecimals:true})} 预算空间，买东西前先看看分类哦喵～`; }
      else { moodEl.textContent = '阳光好心情 · 预算很宽裕'; whisper = `只用了预算的 ${pct.toFixed(0)}%，继续保持这份清爽的消费节奏喵～`; }
    } else { moodEl.textContent = '阳光小猫 · 认真记账中'; whisper = `本月已记录 ${exps.length} 笔支出，每一笔去向都清清楚楚喵～`; }
    speechEl.textContent = ui.kittyTipIdx >= 0 ? KITTY_TIPS[ui.kittyTipIdx % KITTY_TIPS.length] : whisper;

    const bLeft = document.getElementById('kpi-budget-left'), bBar = document.getElementById('kpi-budget-bar'), bSub = document.getElementById('kpi-budget-sub');
    if (bud > 0) {
      const rem = bud - totExp, pct = (totExp / bud) * 100;
      bLeft.textContent = rem >= 0 ? fmtMoney(rem) : `超支 ${fmtMoney(Math.abs(rem))}`;
      bLeft.style.color = rem < 0 ? 'var(--cat-error)' : 'var(--foreground)';
      bBar.style.width = `${Math.min(pct, 100)}%`;
      bBar.style.background = pct>=100?'var(--cat-error)':(pct>=80?'var(--cat-warning)':'linear-gradient(90deg,var(--cat-primary-bright),var(--cat-primary))');
      bSub.innerHTML = `<span>已用 ${pct.toFixed(0)}%</span><span>预算 ${fmtMoney(bud,{noDecimals:true})}</span>`;
    } else {
      bLeft.textContent = '未设预算'; bLeft.style.color = 'var(--muted-foreground)'; bBar.style.width = '0%';
      bSub.innerHTML = '<span>点右上角设置月度预算</span><span></span>';
    }

    const balEl = document.getElementById('kpi-balance');
    balEl.textContent = fmtMoney(bal, { plus: bal > 0 });
    balEl.style.color = bal < 0 ? 'var(--cat-error)' : 'var(--foreground)';
    document.getElementById('kpi-inc-sub').textContent = `本月收入 ${fmtMoney(totInc)} · 共 ${incs.length} 笔`;
    const rEl = document.getElementById('kpi-savings-rate');
    if (totInc > 0) {
      const rate = ((totInc - totExp) / totInc) * 100;
      rEl.textContent = `结余率 ${rate.toFixed(0)}%`;
      rEl.className = `px-2.5 py-0.5 rounded-full tabular-nums font-semibold ${rate>=20?'success-soft':(rate>=0?'warning-soft':'error-soft')}`;
    } else { rEl.textContent = '结余率 --'; rEl.className = 'px-2.5 py-0.5 rounded-full surface-subtle text-[var(--muted-foreground)]'; }

    renderBreakdown(mTxs);
    renderTrend();
    renderChannels(exps, totExp);
    renderInsights(exps, totExp, elapsed, dim, isCur);
    renderRecent(mTxs);
  }

  function renderBreakdown(mTxs) {
    document.querySelectorAll('.breakdown-type-btn').forEach(b => {
      const act = b.dataset.btype === ui.breakdownType;
      b.style.background = act ? 'var(--cat-primary)' : 'transparent';
      b.style.color = act ? 'var(--cat-primary-fg)' : 'var(--muted-foreground)';
    });
    const list = mTxs.filter(t=>t.type===ui.breakdownType), tot = list.reduce((s,t)=>s+Number(t.amount||0),0);
    const map = new Map();
    list.forEach(t => { const g = map.get(t.categoryId)||{ id:t.categoryId, amount:0, count:0, items:[] }; g.amount+=Number(t.amount||0); g.count++; g.items.push(t); map.set(t.categoryId, g); });
    const ranked = Array.from(map.values()).map(g=>({ ...g, cat:getCat(g.id), pct:tot>0?(g.amount/tot)*100:0 })).sort((a,b)=>b.amount-a.amount);
    if (ui.selectedCat && !ranked.some(r=>r.id===ui.selectedCat)) ui.selectedCat = null;

    const svg = document.getElementById('donut-svg'), rankEl = document.getElementById('category-rank-list');
    const cx=98, cy=98, r=72, sw=24, circ=2*Math.PI*r;
    const setCenter = a => {
      document.getElementById('donut-center-label').textContent = a ? a.cat.name : (ui.breakdownType==='expense'?'本月总支出':'本月总收入');
      document.getElementById('donut-center-amount').textContent = fmtMoney(a?a.amount:tot, { compact:true });
      document.getElementById('donut-center-pct').textContent = a ? `${a.pct.toFixed(1)}% · ${a.count}笔` : (ranked.length?`${ranked.length}个分类`:'暂无记录');
    };
    if (!ranked.length) {
      svg.innerHTML = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--cat-border)" stroke-width="${sw}" opacity="0.6" />`;
      setCenter(null);
      rankEl.innerHTML = `<div class="py-6 text-center space-y-2"><p class="text-xs text-[var(--muted-foreground)]">${monthLabel(ui.year,ui.month)}暂无记录</p><div class="flex justify-center gap-2"><button id="btn-e-add" type="button" class="px-3.5 py-1.5 rounded-full btn-cat-primary text-xs font-semibold">+ 记一笔</button><button id="btn-e-imp" type="button" class="px-3.5 py-1.5 rounded-full btn-cat-secondary text-xs font-semibold">导入微信/支付宝</button></div></div>`;
      document.getElementById('btn-e-add').onclick = () => openModal(null, ui.breakdownType);
      document.getElementById('btn-e-imp').onclick = () => { ui.activeTab = 'import'; renderAll(); };
      document.getElementById('category-drilldown').classList.add('hidden');
      return;
    }
    const gap = ranked.length > 1 ? 2.5 : 0; let off = 0;
    svg.innerHTML = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--cat-border)" stroke-width="${sw}" opacity="0.25" />` +
      ranked.map(it => {
        const rl = (it.pct/100)*circ, sl = ranked.length>1?Math.max(rl-gap,2.5):circ;
        const act = it.id===ui.selectedCat || it.id===ui.hoveredCat, dim = (ui.selectedCat&&it.id!==ui.selectedCat)||(ui.hoveredCat&&it.id!==ui.hoveredCat);
        const c = `<circle class="donut-slice" data-cid="${esc(it.id)}" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(${it.cat.color})" stroke-width="${act?sw+4:sw}" stroke-dasharray="${sl.toFixed(2)} ${(circ-sl).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" opacity="${dim?'0.32':'1'}" transform="rotate(-90 ${cx} ${cy})" />`;
        off += rl; return c;
      }).join('');
    setCenter(ranked.find(x=>x.id===(ui.hoveredCat||ui.selectedCat))||null);

    rankEl.innerHTML = ranked.map(it => {
      const sel = ui.selectedCat === it.id, lim = ui.breakdownType==='expense'?Number(state.categoryBudgets[it.id]||0):0;
      return `<button type="button" data-cid="${esc(it.id)}" class="cat-rank-row w-full text-left p-2 rounded-xl transition border surface-hover" style="border-color:${sel?'var(--cat-primary)':'transparent'}; background:${sel?'var(--cat-subtle)':'transparent'};">
        <div class="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-6 h-6 rounded-lg flex items-center justify-center shrink-0" style="background:color-mix(in srgb,var(${it.cat.color}) 16%,transparent);color:var(${it.cat.color});">${iconSvg(it.cat.icon,13)}</span>
            <span class="font-semibold truncate">${esc(it.cat.name)}</span>
            <span class="text-xs text-[var(--muted-foreground)] tabular-nums shrink-0">${it.count}笔</span>
            ${lim>0&&it.amount>lim?'<span class="text-xs px-1.5 py-0.5 rounded-full error-soft shrink-0">超预算</span>':''}
          </div>
          <div class="flex items-center gap-2.5 shrink-0 tabular-nums"><span class="text-xs text-[var(--muted-foreground)]">${it.pct.toFixed(1)}%</span><span class="font-bold">${fmtMoney(it.amount)}</span></div>
        </div>
        <div class="mt-1.5 w-full h-1.5 rounded-full surface-subtle overflow-hidden"><div class="h-full rounded-full" style="width:${Math.max(it.pct,1.5).toFixed(1)}%;background:var(${it.cat.color});"></div></div>
      </button>`;
    }).join('');

    const hl = cid => {
      ui.hoveredCat = cid; setCenter(ranked.find(x=>x.id===(cid||ui.selectedCat))||null);
      svg.querySelectorAll('.donut-slice').forEach(el => {
        const id = el.dataset.cid, act = id===cid||(!cid&&id===ui.selectedCat), dim = (cid&&id!==cid)||(!cid&&ui.selectedCat&&id!==ui.selectedCat);
        el.setAttribute('stroke-width', String(act?sw+4:sw)); el.setAttribute('opacity', dim?'0.32':'1');
      });
    };
    const tog = cid => { ui.selectedCat = ui.selectedCat===cid?null:cid; ui.hoveredCat = null; renderBreakdown(mTxs); };
    svg.querySelectorAll('.donut-slice').forEach(el => { el.onmouseenter=()=>hl(el.dataset.cid); el.onmouseleave=()=>hl(null); el.onclick=()=>tog(el.dataset.cid); });
    rankEl.querySelectorAll('.cat-rank-row').forEach(el => { el.onmouseenter=()=>hl(el.dataset.cid); el.onmouseleave=()=>hl(null); el.onclick=()=>tog(el.dataset.cid); });

    const dBox = document.getElementById('category-drilldown'), grp = ranked.find(x=>x.id===ui.selectedCat);
    if (grp) {
      dBox.classList.remove('hidden');
      document.getElementById('drilldown-dot').style.backgroundColor = `var(${grp.cat.color})`;
      document.getElementById('drilldown-title').textContent = `${grp.cat.name} · ${grp.count}笔 · ${fmtMoney(grp.amount)}（${grp.pct.toFixed(1)}%）`;
      document.getElementById('drilldown-items').innerHTML = [...grp.items].sort((a,b)=>b.amount-a.amount).slice(0,6).map(t => `
        <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl surface-subtle text-xs">
          <div class="flex items-center gap-2 min-w-0"><span class="text-[var(--muted-foreground)] tabular-nums shrink-0">${t.date.slice(5)}</span><span class="font-medium truncate">${esc(t.note||grp.cat.name)}</span></div>
          <div class="flex items-center gap-2 shrink-0"><span class="font-semibold tabular-nums">${fmtMoney(t.amount)}</span><button type="button" data-eid="${esc(t.id)}" class="dr-edit hover:underline" style="color:var(--cat-link);">编辑</button></div>
        </div>`).join('');
      dBox.querySelectorAll('.dr-edit').forEach(b=>b.onclick=()=>openModal(b.dataset.eid));
      document.getElementById('btn-drilldown-ledger').onclick = () => { ui.filters={...ui.filters,scope:'month',type:ui.breakdownType,category:grp.id,search:''}; ui.activeTab='ledger'; renderAll(); };
      document.getElementById('btn-drilldown-close').onclick = () => { ui.selectedCat=null; renderBreakdown(mTxs); };
    } else dBox.classList.add('hidden');
  }

  function renderTrend() {
    document.querySelectorAll('.trend-mode-btn').forEach(b => {
      const act = b.dataset.tmode === ui.trendMode;
      b.style.background = act ? 'var(--cat-primary)' : 'transparent';
      b.style.color = act ? 'var(--cat-primary-fg)' : 'var(--muted-foreground)';
    });
    const wrap = document.getElementById('trend-chart-wrap'), svg = document.getElementById('trend-svg'), tip = document.getElementById('trend-tooltip');
    tip.classList.add('hidden');
    const W = Math.max(Math.floor(wrap.getBoundingClientRect().width)||340, ui.trendMode==='daily'?330:310), H = 196;
    const pad = { top:20, right:12, bottom:26, left:46 }, pW = W-pad.left-pad.right, pH = H-pad.top-pad.bottom;
    svg.setAttribute('width', String(W)); svg.setAttribute('height', String(H)); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    if (ui.trendMode === 'daily') {
      document.getElementById('trend-subtitle').textContent = '每日支出波动与日均参考线';
      const dim = new Date(ui.year, ui.month+1, 0).getDate();
      const daily = Array.from({length:dim}, (_,i)=>({ day:i+1, amount:0, count:0, topNote:'' })), maxD = new Array(dim).fill(0);
      monthTxsOf(ui.year, ui.month).filter(t=>t.type==='expense').forEach(t => {
        const dn = parseDate(t.date).getDate();
        if (dn>=1 && dn<=dim) { const a=Number(t.amount||0); daily[dn-1].amount+=a; daily[dn-1].count++; if (a>maxD[dn-1]) { maxD[dn-1]=a; daily[dn-1].topNote=t.note||getCat(t.categoryId).name; } }
      });
      const tot = daily.reduce((s,d)=>s+d.amount,0), now = new Date();
      const elap = (ui.year===now.getFullYear()&&ui.month===now.getMonth()) ? Math.max(now.getDate(),1) : dim;
      const avg = tot/elap, maxV = Math.max(...daily.map(d=>d.amount), avg*1.2, 100);
      const yS = v => pad.top + pH - (v/maxV)*pH, step = pW/dim, bw = Math.max(Math.min(step*0.68,12),4);
      let h = [0, maxV/2, maxV].map(v => { const y=yS(v), l=v>=1000?(v/1000).toFixed(v>=10000?0:1)+'k':Math.round(v); return `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W-pad.right}" y2="${y.toFixed(1)}" stroke="var(--cat-border)" stroke-width="1" opacity="0.65"/><text x="${pad.left-6}" y="${(y+4).toFixed(1)}" text-anchor="end" font-size="12" fill="var(--muted-foreground)">${l}</text>`; }).join('');
      if (tot>0) { const ay=yS(avg); h += `<line x1="${pad.left}" y1="${ay.toFixed(1)}" x2="${W-pad.right}" y2="${ay.toFixed(1)}" stroke="var(--cat-c3)" stroke-width="1.25" stroke-dasharray="4 3"/><text x="${W-pad.right}" y="${Math.max(ay-5,13).toFixed(1)}" text-anchor="end" font-size="12" fill="var(--cat-warning)">日均 ${fmtMoney(avg,{noDecimals:true})}</text>`; }
      const pk = Math.max(...daily.map(d=>d.amount));
      daily.forEach((d,i) => {
        const xc = pad.left + i*step + step/2, bh = d.amount>0?Math.max((d.amount/maxV)*pH,3):0;
        const fill = (d.amount>0 && d.amount===pk && pk>avg*1.5) ? 'var(--cat-c4)' : 'var(--cat-c1)';
        h += `<g class="bar-group" data-day="${d.day}"><rect x="${(pad.left+i*step).toFixed(1)}" y="${pad.top}" width="${step.toFixed(1)}" height="${pH}" fill="transparent"/>${bh>0?`<rect class="bar-rect" x="${(xc-bw/2).toFixed(1)}" y="${(pad.top+pH-bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${fill}"/>`:''}</g>`;
        if (d.day===1 || d.day%5===0 || (d.day===dim && dim%5>=3)) h += `<text x="${xc.toFixed(1)}" y="${H-5}" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">${d.day}日</text>`;
      });
      svg.innerHTML = h;
      let pin = null;
      const show = info => { tip.classList.remove('hidden'); tip.innerHTML = `<div class="font-semibold tabular-nums">${ui.month+1}月${info.day}日</div><div class="tabular-nums">支出：${fmtMoney(info.amount)}（${info.count}笔）</div>${info.topNote?`<div class="text-[var(--muted-foreground)] truncate max-w-[180px]">最大：${esc(info.topNote)}</div>`:''}`; };
      svg.querySelectorAll('.bar-group').forEach(g => {
        const info = daily[Number(g.dataset.day)-1];
        g.onmouseenter = () => show(info);
        g.onmouseleave = () => { if (pin===null) tip.classList.add('hidden'); };
        g.onclick = () => { if (pin===info.day) { pin=null; tip.classList.add('hidden'); } else { pin=info.day; show(info); } };
      });
    } else {
      document.getElementById('trend-subtitle').textContent = '近 6 个月支出与收入对比（点柱切月）';
      const ms = [];
      for (let i=5; i>=0; i--) { const d=new Date(ui.year,ui.month-i,1), txs=monthTxsOf(d.getFullYear(),d.getMonth()); ms.push({ y:d.getFullYear(), m:d.getMonth(), l:`${d.getMonth()+1}月`, exp:sumType(txs,'expense'), inc:sumType(txs,'income') }); }
      const maxV = Math.max(...ms.flatMap(x=>[x.exp,x.inc]),500), yS = v=>pad.top+pH-(v/maxV)*pH, gw=pW/ms.length, bw=Math.min(gw*0.3,18);
      let h = [0,maxV/2,maxV].map(v => { const y=yS(v), l=v>=1000?(v/1000).toFixed(v>=10000?0:1)+'k':Math.round(v); return `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W-pad.right}" y2="${y.toFixed(1)}" stroke="var(--cat-border)" stroke-width="1" opacity="0.65"/><text x="${pad.left-6}" y="${(y+4).toFixed(1)}" text-anchor="end" font-size="12" fill="var(--muted-foreground)">${l}</text>`; }).join('');
      h += `<rect x="${W-116}" y="4" width="8" height="8" rx="2" fill="var(--cat-c3)"/><text x="${W-104}" y="12" font-size="12" fill="var(--muted-foreground)">支出</text><rect x="${W-62}" y="4" width="8" height="8" rx="2" fill="var(--cat-c1)"/><text x="${W-50}" y="12" font-size="12" fill="var(--muted-foreground)">收入</text>`;
      ms.forEach((m,i) => {
        const xc=pad.left+i*gw+gw/2, eh=m.exp>0?Math.max((m.exp/maxV)*pH,3):0, ih=m.inc>0?Math.max((m.inc/maxV)*pH,3):0, cur=m.y===ui.year&&m.m===ui.month;
        h += `<g class="bar-group" data-i="${i}"><rect x="${(pad.left+i*gw).toFixed(1)}" y="${pad.top}" width="${gw.toFixed(1)}" height="${pH}" fill="transparent"/>${eh>0?`<rect class="bar-rect" x="${(xc-bw-1.5).toFixed(1)}" y="${(pad.top+pH-eh).toFixed(1)}" width="${bw.toFixed(1)}" height="${eh.toFixed(1)}" rx="4" fill="var(--cat-c3)"/>`:''}${ih>0?`<rect class="bar-rect" x="${(xc+1.5).toFixed(1)}" y="${(pad.top+pH-ih).toFixed(1)}" width="${bw.toFixed(1)}" height="${ih.toFixed(1)}" rx="4" fill="var(--cat-c1)"/>`:''}<text x="${xc.toFixed(1)}" y="${H-5}" text-anchor="middle" font-size="12" font-weight="${cur?'700':'400'}" fill="${cur?'var(--foreground)':'var(--muted-foreground)'}">${m.l}</text></g>`;
      });
      svg.innerHTML = h;
      svg.querySelectorAll('.bar-group').forEach(g => {
        const m = ms[Number(g.dataset.i)];
        g.onmouseenter = () => { tip.classList.remove('hidden'); tip.innerHTML = `<div class="font-semibold">${m.y}年${m.m+1}月</div><div class="tabular-nums">支出：${fmtMoney(m.exp)}</div><div class="tabular-nums text-[var(--muted-foreground)]">收入：${fmtMoney(m.inc)}</div>`; };
        g.onmouseleave = () => tip.classList.add('hidden');
        g.onclick = () => { ui.year=m.y; ui.month=m.m; ui.selectedCat=null; renderAll(); };
      });
    }
  }

  function renderChannels(exps, totExp) {
    const bar = document.getElementById('channel-bar'), leg = document.getElementById('channel-legend'), hint = document.getElementById('channel-total-hint');
    if (!exps.length || totExp <= 0) { bar.innerHTML=''; leg.innerHTML='<span>暂无支付渠道统计</span>'; hint.textContent=''; return; }
    const cols = ['--cat-c1','--cat-c2','--cat-c3','--cat-c5','--cat-c4'], map = new Map();
    exps.forEach(t => map.set(t.account||'其他', (map.get(t.account||'其他')||0)+Number(t.amount||0)));
    const sorted = Array.from(map.entries()).sort((a,b)=>b[1]-a[1]);
    hint.textContent = `主力：${sorted[0][0]}`;
    bar.innerHTML = sorted.map(([n,a],i)=>`<div title="${esc(n)} ${fmtMoney(a)}" style="width:${((a/totExp)*100).toFixed(1)}%;background:var(${cols[i%cols.length]});" class="h-full first:rounded-l-full last:rounded-r-full"></div>`).join('');
    leg.innerHTML = sorted.map(([n,a],i)=>`<span class="inline-flex items-center gap-1.5 tabular-nums"><span class="w-2 h-2 rounded-full" style="background:var(${cols[i%cols.length]});"></span><span>${esc(n)}</span><span class="text-[var(--foreground)] font-semibold">${((a/totExp)*100).toFixed(0)}%</span></span>`).join('');
  }

  function renderInsights(exps, totExp, elap, dim, isCur) {
    const g = document.getElementById('insights-grid');
    if (!exps.length) { g.innerHTML = `<div class="md:col-span-3 p-3.5 rounded-2xl surface-subtle text-xs text-[var(--muted-foreground)]">导入微信/支付宝账单或记入几笔开销后，小猫会自动帮你分析资金去向喵～</div>`; return; }
    const cm = new Map(); exps.forEach(t=>cm.set(t.categoryId,(cm.get(t.categoryId)||0)+Number(t.amount)));
    const [tid, tamt] = Array.from(cm.entries()).sort((a,b)=>b[1]-a[1])[0], tcat = getCat(tid);
    const big = [...exps].sort((a,b)=>b.amount-a.amount)[0];
    const sm = exps.filter(t=>Number(t.amount)<=50), smSum = sm.reduce((s,t)=>s+Number(t.amount),0), smPct = (smSum/totExp)*100;
    const proj = (totExp/elap)*dim, bud = Number(state.monthlyBudget)||0;
    const c3 = isCur && bud > 0
      ? { tag:'月底预测', cls:proj>bud?'error-soft':'success-soft', title:fmtMoney(proj,{noDecimals:true}), body:proj>bud?`按当前日均 ${fmtMoney(totExp/elap,{noDecimals:true})} 的节奏，预计月底可能超支 ${fmtMoney(proj-bud,{noDecimals:true})}。`:`按当前节奏，月底可控制在预算内，预计结余约 ${fmtMoney(bud-proj,{noDecimals:true})} 预算。` }
      : { tag:'笔均消费', cls:'success-soft', title:fmtMoney(totExp/exps.length), body:`本月共支出 ${exps.length} 笔，日均花费 ${fmtMoney(totExp/elap)}。` };
    const cards = [
      { tag:'最大去向', cls:'primary-soft', title:`${tcat.name} · ${((tamt/totExp)*100).toFixed(1)}%`, body:`累计花费 ${fmtMoney(tamt)}。单笔最高为「${big.note||getCat(big.categoryId).name}」（${fmtMoney(big.amount)}）。` },
      { tag:`高频小额（≤${state.currency}50）`, cls:smPct>=15?'warning-soft':'surface-subtle text-[var(--muted-foreground)]', title:`${sm.length} 笔 · ${fmtMoney(smSum)}`, body:sm.length?`占总支出的 ${smPct.toFixed(1)}%。奶茶、外卖和打车等零碎开销容易悄悄累积。`:`本月暂无小额消费记录。` },
      c3
    ];
    g.innerHTML = cards.map(c=>`<div class="p-3.5 rounded-2xl border space-y-1.5" style="background:var(--cat-subtle); border-color:var(--cat-divider);"><span class="inline-block text-xs px-2.5 py-0.5 rounded-full font-semibold ${c.cls}">${esc(c.tag)}</span><div class="text-sm font-bold tabular-nums pt-0.5">${esc(c.title)}</div><p class="text-xs text-[var(--muted-foreground)] leading-relaxed">${esc(c.body)}</p></div>`).join('');
  }

  function txSortTs(t) {
    if (!t) return 0;
    const direct = Number((t.autoMeta && t.autoMeta.ts) || t.createdAt || 0);
    if (Number.isFinite(direct) && direct > 1e12) return direct;
    const id = String(t.id || '');
    const mSep = id.match(/^tx_([a-z0-9]{8,9})_/i);
    if (mSep) {
      const v = parseInt(mSep[1], 36);
      if (Number.isFinite(v) && v > 1e12 && v < 4e12) return v;
    }
    const mCloud = id.match(/^tx_(?:c_)?([a-z0-9]{8})/i);
    if (mCloud) {
      const v = parseInt(mCloud[1], 36);
      if (Number.isFinite(v) && v > 1e12 && v < 4e12) return v;
    }
    return 0;
  }

  function txTimeLabel(t) {
    const ts = Number(t && t.autoMeta && t.autoMeta.ts);
    if (!Number.isFinite(ts) || ts <= 1e12) return '';
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function cmpTxDateDesc(a, b) {
    const dc = String(b.date || '').localeCompare(String(a.date || ''));
    if (dc !== 0) return dc;
    const td = txSortTs(b) - txSortTs(a);
    if (td !== 0) return td;
    return String(b.id || '').localeCompare(String(a.id || ''));
  }

  function cmpTxDateAsc(a, b) {
    const dc = String(a.date || '').localeCompare(String(b.date || ''));
    if (dc !== 0) return dc;
    const td = txSortTs(a) - txSortTs(b);
    if (td !== 0) return td;
    return String(a.id || '').localeCompare(String(b.id || ''));
  }

  function txRowHtml(t, showDate=false) {
    const cat = getCat(t.categoryId), inc = t.type==='income';
    const tm = txTimeLabel(t);
    const metaParts = [];
    if (showDate) metaParts.push(`${esc(t.date)} ${wkCN(t.date)}`);
    if (tm) metaParts.push(tm);
    metaParts.push(esc(t.account || '微信支付'));
    return `<div class="group flex items-center justify-between gap-3 py-2.5 px-2 -mx-2 rounded-xl surface-hover transition">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style="background:color-mix(in srgb,var(${cat.color}) 15%,transparent);color:var(${cat.color});">${iconSvg(cat.icon,15)}</div>
        <div class="min-w-0">
          <div class="flex items-center gap-2"><span class="text-sm font-medium truncate">${esc(t.note||cat.name)}</span><span class="text-xs px-2 py-0.5 rounded-full surface-subtle text-[var(--muted-foreground)] shrink-0">${esc(cat.name)}</span></div>
          <div class="text-xs text-[var(--muted-foreground)] mt-0.5 tabular-nums">${metaParts.join(' · ')}</div>
        </div>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <span class="text-sm font-bold tabular-nums" style="color:${inc?'var(--cat-success)':'var(--foreground)'};">${inc?'+':'-'}${fmtMoney(t.amount)}</span>
        <button type="button" data-eid="${esc(t.id)}" aria-label="编辑" class="tx-eb w-7 h-7 rounded-lg flex items-center justify-center text-[var(--muted-foreground)] surface-subtle"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg></button>
        <button type="button" data-did="${esc(t.id)}" aria-label="删除" class="tx-db w-7 h-7 rounded-lg flex items-center justify-center text-[var(--muted-foreground)] surface-subtle"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    </div>`;
  }
  function bindRows(el) {
    el.querySelectorAll('.tx-eb').forEach(b=>b.onclick=()=>openModal(b.dataset.eid));
    el.querySelectorAll('.tx-db').forEach(b=>b.onclick=()=>delTx(b.dataset.did));
  }

  function renderRecent(mTxs) {
    const el = document.getElementById('recent-list');
    const list = [...mTxs].sort(cmpTxDateDesc).slice(0,6);
    el.innerHTML = list.length ? list.map(t=>txRowHtml(t,true)).join('') : `<div class="py-6 text-center text-xs text-[var(--muted-foreground)]">本月暂无记录</div>`;
    bindRows(el);
  }

  function renderLedger() {
    const cs = document.getElementById('filter-category'), as = document.getElementById('filter-account');
    cs.innerHTML = `<option value="all">全部分类</option>` + state.categories.map(c=>`<option value="${esc(c.id)}">${c.type==='expense'?'支':'收'} · ${esc(c.name)}</option>`).join('');
    cs.value = ui.filters.category;
    const accs = Array.from(new Set([...ACCOUNTS, ...state.transactions.map(t=>t.account).filter(Boolean)]));
    as.innerHTML = `<option value="all">全部渠道</option>` + accs.map(a=>`<option value="${esc(a)}">${esc(a)}</option>`).join('');
    as.value = ui.filters.account;
    document.getElementById('filter-scope').value = ui.filters.scope;
    document.getElementById('filter-type').value = ui.filters.type;
    document.getElementById('filter-sort').value = ui.filters.sort;
    document.getElementById('ledger-search').value = ui.filters.search;
    const hasF = ui.filters.search || ui.filters.scope!=='month' || ui.filters.type!=='all' || ui.filters.category!=='all' || ui.filters.account!=='all';
    document.getElementById('btn-ledger-reset').classList.toggle('hidden', !hasF);

    let list = ui.filters.scope==='month' ? monthTxsOf(ui.year,ui.month) : [...state.transactions];
    if (ui.filters.type!=='all') list = list.filter(t=>t.type===ui.filters.type);
    if (ui.filters.category!=='all') list = list.filter(t=>t.categoryId===ui.filters.category);
    if (ui.filters.account!=='all') list = list.filter(t=>t.account===ui.filters.account);
    if (ui.filters.search.trim()) {
      const kw = ui.filters.search.trim().toLowerCase();
      list = list.filter(t=>(t.note||'').toLowerCase().includes(kw)||getCat(t.categoryId).name.toLowerCase().includes(kw)||(t.account||'').toLowerCase().includes(kw)||String(t.amount).includes(kw));
    }
    const s = ui.filters.sort;
    list.sort((a,b) => s==='amount_desc'?b.amount-a.amount:(s==='amount_asc'?a.amount-b.amount:(s==='date_asc'?cmpTxDateAsc(a,b):cmpTxDateDesc(a,b))));

    document.getElementById('ledger-summary-bar').innerHTML = `<span>共 <strong class="text-[var(--foreground)]">${list.length}</strong> 笔</span><span>支出 <strong class="text-[var(--foreground)]">${fmtMoney(sumType(list,'expense'))}</strong> · 收入 <strong style="color:var(--cat-success);">${fmtMoney(sumType(list,'income'))}</strong></span>`;
    const gEl = document.getElementById('ledger-groups');
    if (!list.length) { gEl.innerHTML = `<div class="cat-card py-10 text-center text-xs text-[var(--muted-foreground)]">没有符合条件的账单</div>`; return; }
    if (s==='amount_desc'||s==='amount_asc') {
      gEl.innerHTML = `<div class="cat-card p-4 divide-y" style="border-color:var(--cat-border);">${list.map(t=>txRowHtml(t,true)).join('')}</div>`;
    } else {
      const dm = new Map(); list.forEach(t=>{ if(!dm.has(t.date)) dm.set(t.date,[]); dm.get(t.date).push(t); });
      gEl.innerHTML = Array.from(dm.entries()).map(([d,items])=>{
        const de=sumType(items,'expense'), di=sumType(items,'income');
        return `<div class="cat-card overflow-hidden"><div class="px-4 py-2 surface-subtle border-b flex justify-between text-xs tabular-nums" style="border-color:var(--cat-divider);"><span class="font-semibold">${esc(d)} · ${wkCN(d)}</span><span class="text-[var(--muted-foreground)]">${de>0?`支出 ${fmtMoney(de)}`:''}${de>0&&di>0?' · ':''}${di>0?`<span style="color:var(--cat-success);">收入 +${fmtMoney(di)}</span>`:''}</span></div><div class="px-4 py-1 divide-y" style="border-color:var(--cat-divider);">${items.map(t=>txRowHtml(t,false)).join('')}</div></div>`;
      }).join('');
    }
    bindRows(gEl);
  }

  function renderImportHub() {
    const rt = document.getElementById('rule-type').value, rSel = document.getElementById('rule-category'), prev = rSel.value;
    const rcats = state.categories.filter(c=>c.type===rt);
    rSel.innerHTML = rcats.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    if (rcats.some(c=>c.id===prev)) rSel.value = prev;

    const rList = document.getElementById('custom-rules-list');
    if (!state.customRules.length) rList.innerHTML = `<span class="text-xs text-[var(--muted-foreground)]">暂无自定义规则。导入账单时修改某商户分类会自动学习并保存在这里。</span>`;
    else {
      rList.innerHTML = state.customRules.map((r,i)=>{
        const c = getCat(r.categoryId);
        return `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs" style="background:var(--cat-subtle); border-color:var(--cat-border);"><strong>「${esc(r.keyword)}」</strong><span class="text-[var(--muted-foreground)]">→</span><span class="font-semibold" style="color:var(${c.color});">${esc(c.name)}</span><button type="button" data-ri="${i}" class="del-rule ml-1 text-[var(--muted-foreground)]">×</button></span>`;
      }).join('');
      rList.querySelectorAll('.del-rule').forEach(b=>b.onclick=()=>{ state.customRules.splice(Number(b.dataset.ri),1); saveState(); renderImportHub(); toast('已删除规则'); });
    }

    const pCard = document.getElementById('import-preview-card'), p = ui.importPreview;
    if (!p) { pCard.classList.add('hidden'); return; }
    pCard.classList.remove('hidden');
    document.getElementById('preview-platform-badge').textContent = p.platformLabel;
    document.getElementById('preview-encoding-badge').textContent = p.encoding;
    document.getElementById('preview-filename').textContent = `文件：${p.filename}`;

    const sel = p.items.filter(x=>x.selected);
    const selNew = sel.filter(x=>!x.mergeTargetId);
    const selMerge = sel.filter(x=>x.mergeTargetId);
    const skipCnt = p.skipped.neutral.length + p.skipped.status.length + p.skipped.duplicate.length;
    document.getElementById('preview-stats').innerHTML = `
      <div class="p-3 rounded-2xl surface-subtle"><div class="text-xs text-[var(--muted-foreground)]">${selMerge.length?'新增 / 补全':'待导入'}</div><div class="text-base font-bold mt-0.5">${selMerge.length?`${selNew.length} 新增 · ${selMerge.length} 补全`:`${sel.length} / ${p.items.length} 笔`}</div></div>
      <div class="p-3 rounded-2xl surface-subtle"><div class="text-xs text-[var(--muted-foreground)]">${selMerge.length?'新增支出':'预计支出'}</div><div class="text-base font-bold mt-0.5">${fmtMoney(sumType(selNew,'expense'))}</div></div>
      <div class="p-3 rounded-2xl surface-subtle"><div class="text-xs text-[var(--muted-foreground)]">${selMerge.length?'新增收入':'预计收入'}</div><div class="text-base font-bold mt-0.5" style="color:var(--cat-success);">${fmtMoney(sumType(selNew,'income'))}</div></div>
      <div class="p-3 rounded-2xl surface-subtle"><div class="text-xs text-[var(--muted-foreground)]">过滤 / 去重</div><div class="text-base font-bold mt-0.5 text-[var(--muted-foreground)]">${skipCnt} 笔</div></div>`;

    const sBox = document.getElementById('preview-skipped-box');
    if (skipCnt > 0) {
      sBox.classList.remove('hidden');
      document.getElementById('preview-skipped-summary').textContent = `已自动跳过 ${skipCnt} 笔（不计收支 ${p.skipped.neutral.length} · 退款/关闭 ${p.skipped.status.length} · 重复 ${p.skipped.duplicate.length}）`;
      const allS = [...p.skipped.neutral.map(x=>({...x,t:'不计收支'})), ...p.skipped.status.map(x=>({...x,t:x.reason||'已关闭'})), ...p.skipped.duplicate.map(x=>({...x,t:'重复'}))];
      document.getElementById('preview-skipped-list').innerHTML = allS.slice(0,30).map(s=>`<div class="flex justify-between gap-2 tabular-nums"><span class="truncate">${esc(s.date)} · ${esc(s.note)}</span><span class="text-[var(--muted-foreground)] shrink-0">${esc(s.t)} · ${fmtMoney(s.amount)}</span></div>`).join('');
    } else sBox.classList.add('hidden');

    const lowCnt = p.items.filter(x=>x.confidence==='low').length;
    document.querySelectorAll('.preview-filter-btn').forEach(b => {
      const act = b.dataset.pfilter === ui.importFilter;
      b.style.background = act ? 'var(--cat-primary)' : 'transparent';
      b.style.color = act ? 'var(--cat-primary-fg)' : 'var(--muted-foreground)';
      if (b.dataset.pfilter==='low') b.textContent = `待确认分类 (${lowCnt})`;
    });

    let vis = p.items;
    if (ui.importFilter==='low') vis = vis.filter(x=>x.confidence==='low');
    if (ui.importFilter==='expense') vis = vis.filter(x=>x.type==='expense');
    if (ui.importFilter==='income') vis = vis.filter(x=>x.type==='income');

    const rEl = document.getElementById('preview-rows');
    if (!vis.length) rEl.innerHTML = `<div class="py-6 text-center text-xs text-[var(--muted-foreground)]">当前筛选下没有记录</div>`;
    else {
      rEl.innerHTML = vis.map(it => {
        const opts = state.categories.filter(c=>c.type===it.type).map(c=>`<option value="${esc(c.id)}" ${c.id===it.categoryId?'selected':''}>${esc(c.name)}</option>`).join('');
        const mergeBadge = it.mergeTargetId ? `<span class="text-xs px-2 py-0.5 rounded-full success-soft font-semibold shrink-0">合并补全</span>` : '';
        const borderCol = it.mergeTargetId ? 'var(--cat-primary)' : (it.confidence==='low' ? 'var(--cat-c3)' : 'var(--cat-border)');
        const subTime = it.timeStr ? ` ${esc(it.timeStr)}` : '';
        return `<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-2xl border ${!it.selected?'opacity-50':''}" style="background:var(--cat-subtle); border-color:${borderCol};">
          <div class="flex items-start gap-2.5 min-w-0 flex-1">
            <input type="checkbox" data-tid="${esc(it.tempId)}" class="imp-chk mt-1" ${it.selected?'checked':''}/>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 min-w-0"><span class="text-xs sm:text-sm font-semibold truncate">${esc(it.note)}</span>${mergeBadge}</div>
              <div class="text-xs text-[var(--muted-foreground)] tabular-nums">${esc(it.date)}${subTime} · ${esc(it.account)} · <span style="color:${it.mergeTargetId?'var(--cat-primary)':(it.confidence==='low'?'var(--cat-warning)':'var(--muted-foreground)')};">${esc(it.matchedBy)}</span></div>
            </div>
          </div>
          <div class="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
            <select data-tid="${esc(it.tempId)}" class="imp-sel app-input h-8 px-2 rounded-xl text-xs">${opts}</select>
            <span class="text-xs sm:text-sm font-bold tabular-nums min-w-[72px] text-right" style="color:${it.type==='income'?'var(--cat-success)':'var(--foreground)'};">${it.type==='income'?'+':'-'}${fmtMoney(it.amount)}</span>
          </div>
        </div>`;
      }).join('');
      rEl.querySelectorAll('.imp-chk').forEach(c=>c.onchange=()=>{ const t=p.items.find(x=>x.tempId===c.dataset.tid); if(t){t.selected=c.checked; renderImportHub();} });
      rEl.querySelectorAll('.imp-sel').forEach(s=>s.onchange=()=>{ const t=p.items.find(x=>x.tempId===s.dataset.tid); if(t){t.categoryId=s.value; t.userAdjusted=true; t.confidence='high'; t.matchedBy=t.mergeTargetId?`合并补全（原：${String(t.mergeFromNote||'').slice(0,12)}）· 已调分类`:'已手动调整'; renderImportHub();} });
    }
    const summaryText = selMerge.length
      ? `将新增 ${selNew.length} 笔，并原地补全 ${selMerge.length} 笔自动记账（绝不重复）`
      : `已勾选 ${sel.length} 笔账单准备导入`;
    document.getElementById('preview-commit-summary').textContent = summaryText;
    const btn = document.getElementById('btn-confirm-import');
    btn.textContent = selMerge.length
      ? (selNew.length ? `确认导入（新增 ${selNew.length} + 补全 ${selMerge.length}）` : `确认补全 ${selMerge.length} 笔商户名`)
      : `确认导入 ${sel.length} 笔账单`;
    btn.disabled = sel.length === 0;
  }

  async function handleBillFile(file) {
    try {
      const res = await BillImporter.parseFile(file, { categories:state.categories, customRules:state.customRules, existingTransactions:state.transactions.filter(t=>!t.demo) });
      if (res.error) { toast(res.error); return; }
      ui.importPreview = { filename:file.name, ...res };
      ui.importFilter = 'all';
      renderImportHub();
      const mergeCnt = res.items.filter(x=>x.mergeTargetId).length;
      const newCnt = res.items.length - mergeCnt;
      toast(mergeCnt
        ? `已解析「${res.platformLabel}」：新增 ${newCnt} 笔，自动匹配补全 ${mergeCnt} 笔（不重复）`
        : `已解析「${res.platformLabel}」：识别到 ${res.items.length} 笔账单`);
    } catch (e) { toast(e?.message || '文件解析失败'); }
  }

  function commitImport() {
    const p = ui.importPreview; if (!p) return;
    const chosen = p.items.filter(x=>x.selected); if (!chosen.length) return;
    const learn = document.getElementById('chk-learn-rules').checked;
    let learned = 0, addedCount = 0, mergedCount = 0, latest = '';
    if (state.isDemo) { state.transactions = state.transactions.filter(t=>!t.demo); state.isDemo = false; }
    const importNow = Date.now();
    chosen.forEach(it => {
      if (it.date > latest) latest = it.date;
      if (it.mergeTargetId) {
        const ex = state.transactions.find(t => t.id === it.mergeTargetId);
        if (ex) {
          ex.note = it.note;
          ex.categoryId = it.categoryId;
          if (it.externalId) ex.externalId = it.externalId;
          ex.updatedAt = importNow;
          mergedCount++;
        } else {
          state.transactions.push({ id:genId(), date:it.date, type:it.type, categoryId:it.categoryId, amount:it.amount, account:it.account, note:it.note, externalId:it.externalId, createdAt:it.ts||importNow, updatedAt:importNow });
          addedCount++;
        }
      } else {
        state.transactions.push({ id:genId(), date:it.date, type:it.type, categoryId:it.categoryId, amount:it.amount, account:it.account, note:it.note, externalId:it.externalId, createdAt:it.ts||importNow, updatedAt:importNow });
        addedCount++;
      }
      if (learn && it.userAdjusted && it.merchant && it.merchant.length >= 2) {
        const kw = it.merchant.slice(0, 18), ex = state.customRules.find(r=>r.keyword.toLowerCase()===kw.toLowerCase()&&r.type===it.type);
        if (ex) ex.categoryId = it.categoryId; else { state.customRules.unshift({ keyword:kw, categoryId:it.categoryId, type:it.type }); learned++; }
      }
    });
    if (latest) { const d = parseDate(latest); ui.year = d.getFullYear(); ui.month = d.getMonth(); }
    ui.importPreview = null; ui.activeTab = 'overview';
    saveState(); renderAll(); scheduleCloudSync();
    const parts = [];
    if (addedCount) parts.push(`新增 ${addedCount} 笔`);
    if (mergedCount) parts.push(`补全 ${mergedCount} 笔自动记账`);
    toast(`导入完成：${parts.join('，')}${learned?`，并记住 ${learned} 条分类规则`:''} 喵～`);
  }

  function renderBudget() {
    const mTxs = monthTxsOf(ui.year, ui.month), totExp = sumType(mTxs,'expense'), bud = Number(state.monthlyBudget)||0;
    document.getElementById('input-monthly-budget').value = bud > 0 ? String(bud) : '';
    const dEl = document.getElementById('budget-overview-detail');
    if (bud > 0) {
      const pct = (totExp/bud)*100, rem = bud - totExp, col = pct>=100?'var(--cat-error)':(pct>=80?'var(--cat-warning)':'var(--cat-primary)');
      dEl.innerHTML = `<div class="flex justify-between text-xs sm:text-sm tabular-nums"><span>${monthLabel(ui.year,ui.month)}已花 <strong>${fmtMoney(totExp)}</strong> / ${fmtMoney(bud)}</span><strong style="color:${col};">${rem>=0?`剩余 ${fmtMoney(rem)}`:`超支 ${fmtMoney(Math.abs(rem))}`}（${pct.toFixed(1)}%）</strong></div><div class="w-full h-2 rounded-full surface-subtle overflow-hidden"><div class="h-full rounded-full" style="width:${Math.min(pct,100)}%;background:${col};"></div></div>`;
    } else dEl.innerHTML = `<div class="text-xs text-[var(--muted-foreground)]">未设置月度预算</div>`;

    const sm = new Map(); mTxs.filter(t=>t.type==='expense').forEach(t=>sm.set(t.categoryId,(sm.get(t.categoryId)||0)+Number(t.amount)));
    const cl = document.getElementById('category-budget-list');
    cl.innerHTML = state.categories.filter(c=>c.type==='expense').map(c => {
      const sp = sm.get(c.id)||0, lim = Number(state.categoryBudgets[c.id]||0), pct = lim>0?(sp/lim)*100:0;
      const bc = lim>0?(pct>=100?'var(--cat-error)':(pct>=80?'var(--cat-warning)':`var(${c.color})`)):`var(${c.color})`;
      return `<div class="p-3 rounded-2xl border space-y-2" style="background:var(--cat-subtle); border-color:var(--cat-divider);"><div class="flex items-center justify-between gap-2"><div class="flex items-center gap-2 min-w-0"><span class="w-7 h-7 rounded-xl flex items-center justify-center shrink-0" style="background:color-mix(in srgb,var(${c.color}) 16%,transparent);color:var(${c.color});">${iconSvg(c.icon,14)}</span><div class="min-w-0"><div class="text-xs sm:text-sm font-semibold truncate">${esc(c.name)}</div><div class="text-xs text-[var(--muted-foreground)] tabular-nums">已花 ${fmtMoney(sp)}</div></div></div><input type="number" min="0" step="50" data-cb="${esc(c.id)}" value="${lim>0?lim:''}" placeholder="不限" class="cb-inp app-input w-24 h-8 px-2 rounded-xl text-xs text-right tabular-nums"/></div>${lim>0?`<div class="w-full h-1.5 rounded-full surface-subtle overflow-hidden"><div class="h-full rounded-full" style="width:${Math.min(pct,100)}%;background:${bc};"></div></div><div class="flex justify-between text-xs tabular-nums"><span class="text-[var(--muted-foreground)]">已用 ${pct.toFixed(0)}%</span><span style="color:${sp>lim?'var(--cat-error)':'var(--muted-foreground)'};">${sp>lim?`超支 ${fmtMoney(sp-lim)}`:`剩余 ${fmtMoney(lim-sp)}`}</span></div>`:`<div class="text-xs text-[var(--muted-foreground)]">未设限额</div>`}</div>`;
    }).join('');
    cl.querySelectorAll('.cb-inp').forEach(i=>i.onchange=()=>{ const v=Number(i.value); if(v>0) state.categoryBudgets[i.dataset.cb]=v; else delete state.categoryBudgets[i.dataset.cb]; state.metaUpdatedAt=Date.now(); saveState(); renderBudget(); scheduleCloudSync(); toast('分类预算已更新'); });

    const cc = state.categories.filter(c=>!c.builtin), cw = document.getElementById('custom-categories-list');
    cw.innerHTML = cc.length ? cc.map(c=>`<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs" style="background:var(--cat-subtle); border-color:var(--cat-border);"><span class="w-2 h-2 rounded-full" style="background:var(${c.color});"></span><span class="font-semibold">${esc(c.name)}</span><button type="button" data-dc="${esc(c.id)}" class="del-cc text-[var(--muted-foreground)]">×</button></span>`).join('') : `<span class="text-xs text-[var(--muted-foreground)]">暂无自定义分类</span>`;
    cw.querySelectorAll('.del-cc').forEach(b=>b.onclick=()=>{ const t=state.categories.find(c=>c.id===b.dataset.dc); if(!t) return; state.transactions.forEach(x=>{ if(x.categoryId===t.id) x.categoryId=t.type==='expense'?'other_exp':'other_inc'; }); state.categories=state.categories.filter(c=>c.id!==t.id); state.metaUpdatedAt=Date.now(); saveState(); renderAll(); scheduleCloudSync(); toast(`已删除「${t.name}」`); });
  }

  function addTx(d) {
    const now = Date.now();
    if (state.isDemo) { state.transactions = state.transactions.filter(t => !t.demo); state.isDemo = false; }
    const tx = { id:genId(), date:d.date, type:d.type, categoryId:d.categoryId, amount:Math.round(Number(d.amount)*100)/100, account:d.account||ui.lastAccount, note:(d.note||'').trim(), createdAt:now, updatedAt:now };
    ui.lastAccount = tx.account; state.transactions.unshift(tx);
    const dt = parseDate(tx.date); ui.year = dt.getFullYear(); ui.month = dt.getMonth();
    saveState(); renderAll(); scheduleCloudSync(); toast(`已记入${tx.type==='expense'?'支出':'收入'} ${fmtMoney(tx.amount)} 喵～`);
  }
  function updTx(id, d) {
    const i = state.transactions.findIndex(t=>t.id===id); if (i===-1) return;
    state.transactions[i] = { ...state.transactions[i], date:d.date, type:d.type, categoryId:d.categoryId, amount:Math.round(Number(d.amount)*100)/100, account:d.account||ui.lastAccount, note:(d.note||'').trim(), updatedAt:Date.now() };
    saveState(); renderAll(); scheduleCloudSync(); toast('账单已更新');
  }
  function delTx(id) {
    const i = state.transactions.findIndex(t=>t.id===id); if (i===-1) return;
    const [rm] = state.transactions.splice(i, 1);
    if (!rm.demo) {
      if (!Array.isArray(state.deletedIds)) state.deletedIds = [];
      if (!state.deletedIds.includes(id)) state.deletedIds.push(id);
      if (state.deletedIds.length > 2000) state.deletedIds = state.deletedIds.slice(-2000);
    }
    saveState(); renderAll(); scheduleCloudSync();
    toast(`已删除「${rm.note||getCat(rm.categoryId).name}」`, () => {
      state.transactions.splice(i,0,rm);
      if (Array.isArray(state.deletedIds)) state.deletedIds = state.deletedIds.filter(x => x !== id);
      saveState(); renderAll(); scheduleCloudSync(); toast('已恢复');
    });
  }

  function renderModalCats() {
    document.querySelectorAll('.modal-type-btn').forEach(b => {
      const act = b.dataset.mtype === ui.modalType;
      b.style.background = act ? 'var(--cat-primary)' : 'transparent';
      b.style.color = act ? 'var(--cat-primary-fg)' : 'var(--muted-foreground)';
    });
    const cats = state.categories.filter(c=>c.type===ui.modalType);
    if (!cats.some(c=>c.id===ui.modalCat)) ui.modalCat = cats[0]?.id || '';
    const g = document.getElementById('modal-category-grid');
    g.innerHTML = cats.map(c => {
      const sel = c.id === ui.modalCat;
      return `<button type="button" data-mc="${esc(c.id)}" class="mc-btn flex items-center gap-2 px-2.5 py-2 rounded-2xl border text-xs font-semibold text-left transition" style="border-color:${sel?'var(--cat-primary)':'var(--cat-border)'}; background:${sel?'var(--cat-primary-soft)':'var(--cat-subtle)'}; color:${sel?'var(--cat-primary)':'var(--foreground)'};"><span style="color:${sel?'var(--cat-primary)':`var(${c.color})`};">${iconSvg(c.icon,14)}</span><span class="truncate">${esc(c.name)}</span></button>`;
    }).join('');
    g.querySelectorAll('.mc-btn').forEach(b=>b.onclick=()=>{ ui.modalCat=b.dataset.mc; ui.modalManual=true; renderModalCats(); });
  }
  function resetSmartPasteUi() {
    const fb = document.getElementById('smart-paste-feedback');
    const panel = document.getElementById('smart-paste-panel');
    const inp = document.getElementById('smart-paste-input');
    if (fb) { fb.classList.add('hidden'); fb.textContent = ''; }
    if (panel) panel.classList.add('hidden');
    if (inp) inp.value = '';
  }

  function showSmartFeedback(msg, isWarn=false) {
    const fb = document.getElementById('smart-paste-feedback');
    if (!fb) return;
    fb.textContent = msg;
    fb.className = `px-3 py-2 rounded-2xl text-xs font-medium leading-snug ${isWarn ? 'warning-soft' : 'success-soft'}`;
    fb.classList.remove('hidden');
  }

  function openModal(eid=null, defType='expense', opts={}) {
    const m = document.getElementById('tx-modal'), db = document.getElementById('btn-modal-delete');
    const spWrap = document.getElementById('modal-smart-paste-wrap');
    ui.modalManual = Boolean(eid);
    resetSmartPasteUi();
    if (eid) {
      const tx = state.transactions.find(t=>t.id===eid); if (!tx) return;
      document.getElementById('tx-modal-title').textContent = '编辑记录';
      document.getElementById('tx-edit-id').value = tx.id;
      ui.modalType = tx.type; ui.modalCat = tx.categoryId;
      document.getElementById('tx-amount').value = String(tx.amount);
      document.getElementById('tx-date').value = tx.date;
      document.getElementById('tx-account').value = ACCOUNTS.includes(tx.account)?tx.account:ACCOUNTS[0];
      document.getElementById('tx-note').value = tx.note||'';
      db.classList.remove('hidden');
      if (spWrap) spWrap.classList.add('hidden');
    } else {
      document.getElementById('tx-modal-title').textContent = '记一笔';
      document.getElementById('tx-edit-id').value = '';
      ui.modalType = defType; ui.modalCat = state.categories.find(c=>c.type===defType)?.id || '';
      document.getElementById('tx-amount').value = '';
      const now = new Date();
      document.getElementById('tx-date').value = (ui.year===now.getFullYear()&&ui.month===now.getMonth()) ? fmtDate(now) : fmtDate(new Date(ui.year,ui.month,Math.min(now.getDate(),new Date(ui.year,ui.month+1,0).getDate())));
      document.getElementById('tx-account').value = ui.lastAccount;
      document.getElementById('tx-note').value = '';
      db.classList.add('hidden');
      if (spWrap) spWrap.classList.remove('hidden');
    }
    renderModalCats(); m.classList.remove('hidden');
    if (opts.openPasteBox) {
      const panel = document.getElementById('smart-paste-panel');
      if (panel) panel.classList.remove('hidden');
      setTimeout(() => document.getElementById('smart-paste-input')?.focus(), 40);
    } else if (!opts.skipFocus) {
      setTimeout(() => document.getElementById('tx-amount').focus(), 40);
    }
  }
  const closeModal = () => document.getElementById('tx-modal').classList.add('hidden');

  function applySmartText(rawText, fromClipboard=false) {
    const parsed = SmartTextParser.parse(rawText, {
      categories: state.categories,
      customRules: state.customRules,
      defaultAccount: ui.lastAccount
    });
    const m = document.getElementById('tx-modal');
    if (m.classList.contains('hidden')) openModal(null, parsed.ok ? parsed.type : 'expense', { skipFocus: true });

    if (!parsed.ok) {
      const panel = document.getElementById('smart-paste-panel');
      const inp = document.getElementById('smart-paste-input');
      if (panel) panel.classList.remove('hidden');
      if (inp && rawText && !inp.value) inp.value = String(rawText).slice(0, 500);
      showSmartFeedback(parsed.error, true);
      setTimeout(() => inp?.focus(), 40);
      return false;
    }

    ui.modalType = parsed.type;
    ui.modalCat = parsed.categoryId;
    ui.modalManual = true;
    document.getElementById('tx-amount').value = String(parsed.amount);
    document.getElementById('tx-date').value = parsed.date;
    document.getElementById('tx-account').value = ACCOUNTS.includes(parsed.account) ? parsed.account : ui.lastAccount;
    document.getElementById('tx-note').value = parsed.note || '';
    renderModalCats();

    const catName = getCat(parsed.categoryId).name;
    const panel = document.getElementById('smart-paste-panel');
    if (panel) panel.classList.add('hidden');
    const summaryParts = [parsed.account, catName];
    if (parsed.note) summaryParts.push(parsed.note);
    const discExtra = parsed.discountNote ? ` · ${parsed.discountNote}` : '';
    showSmartFeedback(`✨ 已从${parsed.sourceLabel}识别：${summaryParts.join(' · ')}${discExtra}（核对无误点「保存记录」即可）`, false);
    if (fromClipboard) toast(`已识别实付 ${parsed.type === 'income' ? '+' : '-'}${fmtMoney(parsed.amount)}，点保存即可记入喵～`);
    return true;
  }

  async function triggerClipboardSmartPaste() {
    if (window.AndroidBridge && typeof window.AndroidBridge.readClipboard === 'function') {
      try {
        const text = String(window.AndroidBridge.readClipboard() || '');
        if (text.trim()) {
          applySmartText(text, true);
          return;
        }
        openModal(null, 'expense', { openPasteBox: true });
        showSmartFeedback('剪贴板是空的：可先复制扣款短信/账单文字，或直接在这里输入如「瑞幸 18」', true);
        return;
      } catch (e) {}
    }
    if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
      try {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          applySmartText(text, true);
          return;
        }
        openModal(null, 'expense', { openPasteBox: true });
        showSmartFeedback('剪贴板是空的：可先轻点两下手机背面识图，或直接在这里粘贴 / 输入如「瑞幸 18」', true);
        return;
      } catch (e) {
        // Fallback when iOS paste confirmation is dismissed or clipboard API unavailable
      }
    }
    openModal(null, 'expense', { openPasteBox: true });
    showSmartFeedback('请长按下方输入框点「粘贴」即可自动识别（也可直接输入如「瑞幸 18」）', false);
  }

  function downloadBlob(blob, name) {
    if (window.AndroidBridge && typeof window.AndroidBridge.saveFile === 'function') {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const dataUrl = String(reader.result || '');
          const b64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
          const resRaw = window.AndroidBridge.saveFile(name, blob.type || 'application/octet-stream', b64);
          const res = JSON.parse(String(resRaw || '{}'));
          if (res.ok) toast(`已保存到 ${res.path}`);
          else toast(res.error || '文件保存失败');
        } catch (e) {
          toast('文件导出失败');
        }
      };
      reader.readAsDataURL(blob);
      return;
    }
    const u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(u), 1000);
  }
  function exportCsv(list, name) {
    const q = v => /[",\n\r]/.test(String(v??'')) ? '"'+String(v??'').replace(/"/g,'""')+'"' : String(v??'');
    const rows = list.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(t=>[t.date,t.type==='income'?'收入':'支出',getCat(t.categoryId).name,Number(t.amount).toFixed(2),t.account||'',t.note||''].map(q).join(','));
    downloadBlob(new Blob(['\uFEFF'+['日期,类型,分类,金额,支付渠道,备注',...rows].join('\n')], {type:'text/csv;charset=utf-8;'}), name);
    if (!(window.AndroidBridge && typeof window.AndroidBridge.saveFile === 'function')) {
      toast(`已导出 ${list.length} 条账单`);
    }
  }

  function updateOfflineBadge(stateText, badgeCls) {
    const el = document.getElementById('pwa-offline-status');
    if (!el) return;
    el.textContent = stateText;
    el.className = `text-xs px-2.5 py-1 rounded-full font-semibold shrink-0 ${badgeCls}`;
  }

  function initAndroidBridge() {
    const ab = window.AndroidBridge;
    if (!ab || !ab.isAndroidApp || !ab.isAndroidApp()) return false;

    const ver = typeof ab.getAppVersion === 'function' ? ab.getAppVersion() : '1.0.0';
    updateOfflineBadge(`安卓离线原生版 v${ver}`, 'success-soft');
    const desc = document.getElementById('pwa-offline-desc');
    if (desc) desc.textContent = '已封装为本地离线安卓 App，默认纯本地独立记账（不连网、不与 iPhone 同步），支持通知栏自动记账与系统分享直达';

    const row = document.getElementById('android-auto-record-row');
    if (row) row.classList.remove('hidden');

    const chkAuto = document.getElementById('chk-android-auto-save');
    if (chkAuto && typeof ab.isAutoRecordNotifications === 'function') {
      chkAuto.checked = Boolean(ab.isAutoRecordNotifications());
      chkAuto.onchange = () => {
        if (typeof ab.setAutoRecordNotifications === 'function') ab.setAutoRecordNotifications(chkAuto.checked);
        toast(chkAuto.checked ? '已开启支付通知自动直接入账' : '已切换为打开 App 时弹窗核对');
      };
    }

    const btnPerm = document.getElementById('btn-android-notif-perm');
    if (btnPerm && typeof ab.openNotificationSettings === 'function') {
      btnPerm.onclick = () => ab.openNotificationSettings();
    }

    const refreshAndroidNotifUi = () => {
      const badge = document.getElementById('android-notif-status');
      if (!badge || typeof ab.isNotificationListenerEnabled !== 'function') return;
      const on = Boolean(ab.isNotificationListenerEnabled());
      badge.textContent = on ? '已开启 · 自动监听中' : '未开启';
      badge.className = `text-xs px-2.5 py-1 rounded-full font-semibold shrink-0 ${on ? 'success-soft' : 'surface-subtle text-[var(--muted-foreground)]'}`;
      if (btnPerm) btnPerm.textContent = on ? '管理通知权限' : '去授权通知监听';
    };

    const syncAndroidInbox = () => {
      refreshAndroidNotifUi();
      // 1. Check text shared via Android Share Sheet (ACTION_SEND)
      if (typeof ab.getSharedText === 'function') {
        const shared = String(ab.getSharedText() || '').trim();
        if (shared) {
          applySmartText(shared, true);
        }
      }
      // 2. Check queued payment notifications captured by PayNotificationService
      if (typeof ab.consumePendingNotifications === 'function') {
        try {
          const raw = String(ab.consumePendingNotifications() || '[]');
          const list = JSON.parse(raw);
          if (Array.isArray(list) && list.length) {
            const autoSave = typeof ab.isAutoRecordNotifications === 'function' ? Boolean(ab.isAutoRecordNotifications()) : true;
            if (autoSave && state.isDemo) {
              state.transactions = state.transactions.filter(t => !t.demo);
              state.isDemo = false;
            }
            const res = AutoNotifDedup.processBatch(
              state.transactions,
              list,
              (combined, item, ts) => SmartTextParser.parse(combined, {
                categories: state.categories,
                customRules: state.customRules,
                defaultAccount: item.accountHint || ui.lastAccount,
                now: new Date(ts)
              }),
              genId,
              { autoSave, defaultAccount: ui.lastAccount }
            );
            if (res.addedCount > 0) {
              const now = new Date(); ui.year = now.getFullYear(); ui.month = now.getMonth();
              saveState(); renderAll(); scheduleCloudSync();
              const dedupHint = res.mergedCount > 0 ? `（已自动合并 ${res.mergedCount} 条同订单重复提醒）` : '';
              if (res.addedCount === 1 && res.lastTxId) {
                const oneId = res.lastTxId;
                toast(`小猫已自动记入 1 笔支付通知${dedupHint}喵～`, () => delTx(oneId));
              } else {
                toast(`小猫已自动记入 ${res.addedCount} 笔支付通知${dedupHint}喵～`);
              }
            } else if (res.firstForConfirm) {
              applySmartText(res.firstForConfirm, true);
            } else if (res.mergedCount > 0) {
              if (autoSave) { saveState(); renderAll(); scheduleCloudSync(); }
              toast(res.upgradedCount > 0
                ? `已自动合并 ${res.mergedCount} 条同订单重复通知并补全商户信息喵～`
                : `已自动拦截 ${res.mergedCount} 条同订单重复银行/支付提醒，未重复记账喵～`);
            }
          }
        } catch (e) {}
      }
      if (cloudCfg.enabled && cloudCfg.url && cloudCfg.token) {
        runCloudSync({ silent: true, minIntervalMs: 4000 });
      }
    };

    window.__onAndroidResume = syncAndroidInbox;
    window.__handleAndroidBack = () => {
      const m = document.getElementById('tx-modal');
      if (m && !m.classList.contains('hidden')) { closeModal(); return 'handled'; }
      if (ui.activeTab !== 'overview') { ui.activeTab = 'overview'; renderAll(); window.scrollTo({ top: 0 }); return 'handled'; }
      return 'exit';
    };

    syncAndroidInbox();
    return true;
  }

  /* ==================== OPTIONAL PRIVATE CLOUD SYNC ==================== */
  const CLOUD_SYNC_CFG_KEY = 'where_money_went_cloud_sync_v1';
  let cloudCfg = loadCloudCfg();
  let cloudSyncTimer = null;
  let cloudSyncInFlight = false;
  let lastCloudSyncAttemptMs = 0;

  function normalizeSyncUrl(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    return s.replace(/\/+(?:api\/(?:sync|ingest|ping))?\/?$/i, '').replace(/\/+$/, '');
  }

  function loadCloudCfg() {
    try {
      const raw = localStorage.getItem(CLOUD_SYNC_CFG_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          url: normalizeSyncUrl(p.url || ''),
          token: String(p.token || '').trim(),
          enabled: Boolean(p.enabled),
          lastSyncAt: Number(p.lastSyncAt) || 0,
          lastError: ''
        };
      }
    } catch (e) {}
    return { url: '', token: '', enabled: false, lastSyncAt: 0, lastError: '' };
  }

  function saveCloudCfg() {
    try {
      localStorage.setItem(CLOUD_SYNC_CFG_KEY, JSON.stringify({
        url: cloudCfg.url,
        token: cloudCfg.token,
        enabled: cloudCfg.enabled,
        lastSyncAt: cloudCfg.lastSyncAt
      }));
    } catch (e) {}
  }

  function buildIngestUrl() {
    if (!cloudCfg.url || !cloudCfg.token) return '';
    return `${cloudCfg.url}/api/ingest?token=${encodeURIComponent(cloudCfg.token)}`;
  }

  function updateCloudUi(stateOverride) {
    const badge = document.getElementById('cloud-sync-status');
    const meta = document.getElementById('cloud-sync-meta');
    const urlInp = document.getElementById('cloud-sync-url');
    const tokInp = document.getElementById('cloud-sync-token');
    const chk = document.getElementById('chk-cloud-sync-enabled');
    const prev = document.getElementById('cloud-ingest-preview');
    if (urlInp && document.activeElement !== urlInp) urlInp.value = cloudCfg.url;
    if (tokInp && document.activeElement !== tokInp) tokInp.value = cloudCfg.token;
    if (chk) chk.checked = cloudCfg.enabled;
    if (prev) {
      const iu = buildIngestUrl();
      prev.textContent = iu ? `${cloudCfg.url}/api/ingest?token=••••••` : '请先在上方填写 Worker 地址与口令';
    }
    if (!badge || !meta) return;

    if (stateOverride === 'syncing') {
      badge.textContent = '同步中…';
      badge.className = 'text-xs px-2.5 py-1 rounded-full primary-soft font-semibold shrink-0';
      return;
    }
    if (!cloudCfg.enabled || !cloudCfg.url || !cloudCfg.token) {
      badge.textContent = '未开启 · 纯本地';
      badge.className = 'text-xs px-2.5 py-1 rounded-full surface-subtle text-[var(--muted-foreground)] font-semibold shrink-0';
      meta.textContent = cloudCfg.url ? '已保存配置，勾选「开启自动同步」即可启用云端同步' : '未配置云端接口 · 当前 100% 纯本地离线运行';
      return;
    }
    if (cloudCfg.lastError) {
      badge.textContent = '同步异常';
      badge.className = 'text-xs px-2.5 py-1 rounded-full warning-soft font-semibold shrink-0';
      meta.textContent = `上次失败：${cloudCfg.lastError}（本地记账不受影响，恢复网络后会自动补同步）`;
      return;
    }
    badge.textContent = '已连接 · 自动同步';
    badge.className = 'text-xs px-2.5 py-1 rounded-full success-soft font-semibold shrink-0';
    if (cloudCfg.lastSyncAt) {
      const d = new Date(cloudCfg.lastSyncAt);
      const tStr = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      meta.textContent = `上次同步：${tStr} · 共 ${state.transactions.filter(t => !t.demo).length} 笔真实账单`;
    } else {
      meta.textContent = '已开启自动同步，等待首次连接…';
    }
  }

  function scheduleCloudSync() {
    if (!cloudCfg.enabled || !cloudCfg.url || !cloudCfg.token) return;
    clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(() => {
      runCloudSync({ silent: true, minIntervalMs: 0 });
    }, 1200);
  }

  async function runCloudSync(opts = {}) {
    const silent = Boolean(opts.silent);
    const minIntervalMs = Number(opts.minIntervalMs || 0);
    if (!cloudCfg.url || !cloudCfg.token) {
      if (!silent) toast('请先填写 Cloudflare Worker 地址和私有口令');
      return false;
    }
    if (cloudSyncInFlight) return false;
    const nowMs = Date.now();
    if (minIntervalMs > 0 && (nowMs - lastCloudSyncAttemptMs) < minIntervalMs) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      if (!silent) toast('当前处于离线状态，联网后会自动同步');
      return false;
    }

    cloudSyncInFlight = true;
    lastCloudSyncAttemptMs = nowMs;
    updateCloudUi('syncing');

    try {
      const payload = {
        transactions: state.transactions.filter(t => !t.demo),
        deletedIds: Array.isArray(state.deletedIds) ? state.deletedIds : [],
        customRules: Array.isArray(state.customRules) ? state.customRules : [],
        categories: Array.isArray(state.categories) ? state.categories : [],
        monthlyBudget: Number(state.monthlyBudget) || 0,
        categoryBudgets: state.categoryBudgets || {},
        currency: state.currency || '¥',
        metaUpdatedAt: Number(state.metaUpdatedAt) || 0
      };

      const resp = await fetch(`${cloudCfg.url}/api/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Sync-Token': cloudCfg.token
        },
        body: JSON.stringify(payload)
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${resp.status}`);
      }

      const cloudTxs = Array.isArray(data.transactions) ? data.transactions : [];
      if (cloudTxs.length > 0 && state.isDemo) {
        state.isDemo = false;
      }
      if (!state.isDemo || cloudTxs.length > 0) {
        state.transactions = cloudTxs;
      }
      if (Array.isArray(data.deletedIds)) state.deletedIds = data.deletedIds;
      if (Array.isArray(data.customRules)) state.customRules = data.customRules;
      if (Array.isArray(data.categories) && data.categories.length) state.categories = data.categories;
      if (Number(data.metaUpdatedAt || 0) > Number(state.metaUpdatedAt || 0)) {
        state.metaUpdatedAt = Number(data.metaUpdatedAt);
        if (data.currency) state.currency = data.currency;
        if (Number.isFinite(Number(data.monthlyBudget))) state.monthlyBudget = Number(data.monthlyBudget);
        if (data.categoryBudgets && typeof data.categoryBudgets === 'object') state.categoryBudgets = data.categoryBudgets;
      }

      cloudCfg.lastSyncAt = Date.now();
      cloudCfg.lastError = '';
      saveState();
      saveCloudCfg();

      if (data.addedForClient > 0) {
        const d = new Date(); ui.year = d.getFullYear(); ui.month = d.getMonth();
      }
      renderAll();
      updateCloudUi();

      if (!silent) {
        const msg = data.addedForClient > 0
          ? `云端同步成功：新拉取 ${data.addedForClient} 笔账单喵～`
          : `云端同步成功（共 ${state.transactions.filter(t => !t.demo).length} 笔账单）喵～`;
        toast(msg);
      } else if (data.addedForClient > 0) {
        toast(`小猫从云端同步了 ${data.addedForClient} 笔自动记账喵～`);
      }
      return true;
    } catch (err) {
      cloudCfg.lastError = String(err && err.message ? err.message : '网络请求失败');
      updateCloudUi();
      if (!silent) toast(`云端同步失败：${cloudCfg.lastError}`);
      return false;
    } finally {
      cloudSyncInFlight = false;
    }
  }

  function initCloudSync() {
    updateCloudUi();
    if (cloudCfg.enabled && cloudCfg.url && cloudCfg.token) {
      runCloudSync({ silent: true, minIntervalMs: 0 });
    }
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && cloudCfg.enabled && cloudCfg.url && cloudCfg.token) {
        runCloudSync({ silent: true, minIntervalMs: 4000 });
      }
    });
    window.addEventListener('online', () => {
      if (cloudCfg.enabled && cloudCfg.url && cloudCfg.token) {
        runCloudSync({ silent: true, minIntervalMs: 2000 });
      }
    });
  }

  function registerPwa() {
    if (initAndroidBridge()) return;
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    const refreshNetStatus = () => {
      if (!navigator.onLine) {
        updateOfflineBadge('离线模式运行中', 'warning-soft');
      } else if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        updateOfflineBadge(isStandalone ? '主屏幕独立离线就绪' : '离线缓存已就绪', 'success-soft');
      }
    };

    window.addEventListener('online', refreshNetStatus);
    window.addEventListener('offline', refreshNetStatus);

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadController && !reloading) {
          reloading = true;
          window.location.reload();
        }
      });
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js', { scope: './' })
          .then((reg) => {
            reg.update().catch(() => {});
            if (reg.active || navigator.serviceWorker.controller) {
              updateOfflineBadge(isStandalone ? '主屏幕独立离线就绪' : '离线缓存已就绪', 'success-soft');
            } else {
              updateOfflineBadge('正在缓存离线资源…', 'primary-soft');
              reg.addEventListener('updatefound', () => {
                const nw = reg.installing;
                if (!nw) return;
                nw.addEventListener('statechange', () => {
                  if (nw.state === 'activated') {
                    updateOfflineBadge(isStandalone ? '主屏幕独立离线就绪' : '离线缓存已就绪', 'success-soft');
                  }
                });
              });
            }
          })
          .catch(() => {
            updateOfflineBadge('仅本地存储模式', 'surface-subtle text-[var(--muted-foreground)]');
          });
      });
    } else {
      updateOfflineBadge('需 HTTPS 开启离线缓存', 'surface-subtle text-[var(--muted-foreground)]');
    }
  }

  function bind() {
    document.getElementById('btn-prev-month').onclick = () => { const d=new Date(ui.year,ui.month-1,1); ui.year=d.getFullYear(); ui.month=d.getMonth(); ui.selectedCat=null; renderAll(); };
    document.getElementById('btn-next-month').onclick = () => { const d=new Date(ui.year,ui.month+1,1); ui.year=d.getFullYear(); ui.month=d.getMonth(); ui.selectedCat=null; renderAll(); };
    document.getElementById('btn-current-month').onclick = () => { const d=new Date(); ui.year=d.getFullYear(); ui.month=d.getMonth(); ui.selectedCat=null; renderAll(); };
    document.querySelectorAll('.nav-tab, .mob-tab').forEach(b=>b.onclick=()=>{ ui.activeTab=b.dataset.tab; renderAll(); window.scrollTo({top:0}); });
    document.getElementById('btn-open-add').onclick = () => openModal();
    document.getElementById('btn-mobile-add').onclick = () => openModal();
    document.getElementById('btn-smart-paste-header').onclick = () => triggerClipboardSmartPaste();
    document.getElementById('btn-smart-paste-home').onclick = () => triggerClipboardSmartPaste();
    document.getElementById('btn-smart-paste-modal').onclick = () => triggerClipboardSmartPaste();
    document.getElementById('btn-toggle-paste-box').onclick = () => {
      const panel = document.getElementById('smart-paste-panel');
      if (!panel) return;
      const willShow = panel.classList.contains('hidden');
      panel.classList.toggle('hidden', !willShow);
      if (willShow) setTimeout(() => document.getElementById('smart-paste-input')?.focus(), 30);
    };
    document.getElementById('btn-parse-paste-box').onclick = () => {
      const txt = document.getElementById('smart-paste-input')?.value || '';
      applySmartText(txt, false);
    };
    document.getElementById('smart-paste-input').addEventListener('paste', () => {
      setTimeout(() => {
        const txt = document.getElementById('smart-paste-input')?.value || '';
        if (txt.trim()) applySmartText(txt, false);
      }, 20);
    });
    document.getElementById('smart-paste-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        const txt = document.getElementById('smart-paste-input')?.value || '';
        applySmartText(txt, false);
      }
    });
    document.getElementById('btn-quick-budget').onclick = () => { ui.activeTab='budget'; renderAll(); };
    document.getElementById('btn-view-all-ledger').onclick = () => { ui.activeTab='ledger'; renderAll(); };
    document.getElementById('btn-banner-import').onclick = () => { ui.activeTab='import'; renderAll(); };
    document.getElementById('btn-clear-demo').onclick = () => { state.transactions=state.transactions.filter(t=>!t.demo); state.isDemo=false; ui.selectedCat=null; saveState(); renderAll(); toast(state.transactions.length?`示例已清空，保留 ${state.transactions.length} 笔真实记录`:'示例已清空'); };

    document.getElementById('kitty-steward').onclick = () => {
      ui.kittyTipIdx = (ui.kittyTipIdx + 1) % KITTY_TIPS.length;
      const el = document.getElementById('kitty-speech-text');
      el.textContent = KITTY_TIPS[ui.kittyTipIdx];
      el.classList.remove('kitty-pop'); void el.offsetWidth; el.classList.add('kitty-pop');
    };
    document.getElementById('input-custom-cover').onchange = e => {
      const f = e.target.files?.[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        const img = new Image();
        img.onload = () => {
          const s = Math.min(1, 900 / img.width), c = document.createElement('canvas');
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          state.customCover = c.toDataURL('image/jpeg', 0.8);
          applyCover(); saveState(); toast('已换成你的专属猫咪封面喵～');
        };
        img.src = String(r.result || '');
      };
      r.readAsDataURL(f); e.target.value = '';
    };
    document.getElementById('btn-reset-cover').onclick = () => { state.customCover = ''; applyCover(); saveState(); toast('已恢复默认雏菊小猫封面'); };

    document.querySelectorAll('.qa-type-btn').forEach(b=>b.onclick=()=>{ ui.qaType=b.dataset.type; ui.qaManual=false; renderQuickAdd(); });
    document.getElementById('qa-category').onchange = () => { ui.qaManual = true; };
    document.getElementById('qa-note').oninput = e => {
      if (ui.qaManual || !e.target.value.trim()) return;
      const cls = BillImporter.classify({ type:ui.qaType, merchant:e.target.value, note:e.target.value, categories:state.categories, customRules:state.customRules });
      if (cls.confidence !== 'low') document.getElementById('qa-category').value = cls.categoryId;
    };
    document.getElementById('quick-add-form').onsubmit = e => {
      e.preventDefault();
      const a = parseFloat(document.getElementById('qa-amount').value); if (!a||a<=0) return;
      const now = new Date();
      const dt = (ui.year===now.getFullYear()&&ui.month===now.getMonth()) ? fmtDate(now) : fmtDate(new Date(ui.year,ui.month,Math.min(now.getDate(),new Date(ui.year,ui.month+1,0).getDate())));
      addTx({ date:dt, type:ui.qaType, categoryId:document.getElementById('qa-category').value, amount:a, account:ui.lastAccount, note:document.getElementById('qa-note').value });
      document.getElementById('qa-amount').value=''; document.getElementById('qa-note').value=''; ui.qaManual=false;
    };

    document.querySelectorAll('.breakdown-type-btn').forEach(b=>b.onclick=()=>{ ui.breakdownType=b.dataset.btype; ui.selectedCat=null; renderBreakdown(monthTxsOf(ui.year,ui.month)); });
    document.querySelectorAll('.trend-mode-btn').forEach(b=>b.onclick=()=>{ ui.trendMode=b.dataset.tmode; renderTrend(); });

    document.getElementById('btn-toggle-filters').onclick = () => { const r=document.getElementById('ledger-filter-row'); r.classList.toggle('hidden'); r.classList.toggle('grid'); };
    document.getElementById('ledger-search').oninput = e => { ui.filters.search=e.target.value; renderLedger(); };
    ['scope','type','category','account','sort'].forEach(k=>document.getElementById(`filter-${k}`).onchange=e=>{ ui.filters[k]=e.target.value; renderLedger(); });
    document.getElementById('btn-ledger-reset').onclick = () => { ui.filters={search:'',scope:'month',type:'all',category:'all',account:'all',sort:'date_desc'}; renderLedger(); };

    const dz = document.getElementById('import-dropzone');
    document.getElementById('bill-file-input').onchange = e => { if(e.target.files?.[0]) handleBillFile(e.target.files[0]); e.target.value=''; };
    dz.ondragover = e => { e.preventDefault(); dz.classList.add('dragover'); };
    dz.ondragleave = () => dz.classList.remove('dragover');
    dz.ondrop = e => { e.preventDefault(); dz.classList.remove('dragover'); if(e.dataTransfer?.files?.[0]) handleBillFile(e.dataTransfer.files[0]); };
    document.getElementById('btn-cancel-preview').onclick = () => { ui.importPreview=null; renderImportHub(); };
    document.getElementById('btn-confirm-import').onclick = commitImport;
    document.querySelectorAll('.preview-filter-btn').forEach(b=>b.onclick=()=>{ ui.importFilter=b.dataset.pfilter; renderImportHub(); });
    document.getElementById('rule-type').onchange = renderImportHub;
    document.getElementById('add-rule-form').onsubmit = e => {
      e.preventDefault();
      const kw = document.getElementById('rule-keyword').value.trim(); if (!kw) return;
      const ty = document.getElementById('rule-type').value, cid = document.getElementById('rule-category').value;
      const ex = state.customRules.find(r=>r.keyword.toLowerCase()===kw.toLowerCase()&&r.type===ty);
      if (ex) ex.categoryId=cid; else state.customRules.unshift({ keyword:kw, categoryId:cid, type:ty });
      document.getElementById('rule-keyword').value=''; saveState(); renderImportHub(); scheduleCloudSync(); toast(`已保存规则「${kw}」`);
    };
    document.getElementById('btn-export-csv').onclick = () => exportCsv(state.transactions, `账单_全部_${fmtDate(new Date())}.csv`);
    document.getElementById('btn-export-month-csv').onclick = () => exportCsv(monthTxsOf(ui.year,ui.month), `账单_${monthKey(ui.year,ui.month)}.csv`);
    document.getElementById('btn-export-json').onclick = () => { downloadBlob(new Blob([JSON.stringify(state,null,2)],{type:'application/json;charset=utf-8;'}), `记账本备份_${fmtDate(new Date())}.json`); toast('已下载 JSON 备份'); };
    document.getElementById('input-import-json').onchange = e => {
      const f = e.target.files?.[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => { try { const p=JSON.parse(String(rd.result||'')); if(!Array.isArray(p.transactions)) throw 0; state={isDemo:false,currency:p.currency||'¥',customCover:p.customCover||'',monthlyBudget:Number(p.monthlyBudget)||0,categoryBudgets:p.categoryBudgets||{},customRules:p.customRules||[],categories:p.categories?.length?p.categories:DEFAULT_CATS.map(c=>({...c})),transactions:p.transactions,deletedIds:Array.isArray(p.deletedIds)?p.deletedIds:[],metaUpdatedAt:Date.now()}; saveState(); renderAll(); scheduleCloudSync(); toast(`已恢复 ${state.transactions.length} 笔账单`); } catch { toast('备份文件无效'); } };
      rd.readAsText(f,'utf-8'); e.target.value='';
    };

    document.getElementById('monthly-budget-form').onsubmit = e => { e.preventDefault(); const v=Number(document.getElementById('input-monthly-budget').value); state.monthlyBudget=v>0?Math.round(v):0; state.metaUpdatedAt=Date.now(); saveState(); renderAll(); scheduleCloudSync(); toast('月度预算已更新'); };
    document.getElementById('add-category-form').onsubmit = e => {
      e.preventDefault(); const n=document.getElementById('new-cat-name').value.trim(); if(!n) return;
      const ty=document.getElementById('new-cat-type').value, col=document.getElementById('new-cat-color').value;
      if(state.categories.some(c=>c.name===n&&c.type===ty)) { toast('分类已存在'); return; }
      state.categories.push({ id:'cat_'+Date.now().toString(36), name:n, type:ty, color:col, icon:'tag', builtin:false });
      state.metaUpdatedAt=Date.now();
      document.getElementById('new-cat-name').value=''; saveState(); renderAll(); scheduleCloudSync(); toast(`已新增「${n}」`);
    };
    document.getElementById('setting-currency').onchange = e => { state.currency=e.target.value; state.metaUpdatedAt=Date.now(); saveState(); renderAll(); scheduleCloudSync(); toast(`已切换为 ${state.currency}`); };
    document.getElementById('btn-load-demo').onclick = () => { state=buildDemo(); const d=new Date(); ui.year=d.getFullYear(); ui.month=d.getMonth(); ui.selectedCat=null; saveState(); renderAll(); toast('已载入示例账单'); };
    document.getElementById('btn-clear-all').onclick = () => {
      if (!Array.isArray(state.deletedIds)) state.deletedIds = [];
      state.transactions.forEach(t => { if (t && t.id && !t.demo && !state.deletedIds.includes(t.id)) state.deletedIds.push(t.id); });
      state.transactions=[]; state.isDemo=false; ui.selectedCat=null; saveState(); renderAll(); scheduleCloudSync(); toast('已清空全部记录');
    };

    // Cloud Sync controls
    const syncUrlInp = document.getElementById('cloud-sync-url');
    const syncTokInp = document.getElementById('cloud-sync-token');
    const syncChk = document.getElementById('chk-cloud-sync-enabled');
    const applyCloudInputs = () => {
      cloudCfg.url = normalizeSyncUrl(syncUrlInp?.value || '');
      cloudCfg.token = String(syncTokInp?.value || '').trim();
      cloudCfg.enabled = Boolean(syncChk?.checked);
      cloudCfg.lastError = '';
      saveCloudCfg();
      updateCloudUi();
    };
    if (syncChk) syncChk.onchange = () => {
      applyCloudInputs();
      if (cloudCfg.enabled && cloudCfg.url && cloudCfg.token) runCloudSync({ silent: false, minIntervalMs: 0 });
    };
    const btnSyncNow = document.getElementById('btn-cloud-sync-now');
    if (btnSyncNow) btnSyncNow.onclick = () => {
      const u = normalizeSyncUrl(syncUrlInp?.value || '');
      const t = String(syncTokInp?.value || '').trim();
      if (!u || !t) { toast('请先填好 Worker 地址和私有口令'); return; }
      if (syncChk) syncChk.checked = true;
      applyCloudInputs();
      runCloudSync({ silent: false, minIntervalMs: 0 });
    };
    const btnGuide = document.getElementById('btn-cloud-guide');
    if (btnGuide) btnGuide.onclick = () => {
      const panel = document.getElementById('cloud-guide-panel');
      if (panel) panel.classList.toggle('hidden');
      applyCloudInputs();
    };
    const btnCopyIngest = document.getElementById('btn-copy-ingest-url');
    if (btnCopyIngest) btnCopyIngest.onclick = async () => {
      applyCloudInputs();
      const iu = buildIngestUrl();
      if (!iu) { toast('请先在上方填写 Worker 地址和私有口令'); return; }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(iu);
          toast('已复制快捷指令 POST 地址，去快捷指令粘贴即可喵～');
          return;
        }
      } catch (e) {}
      const ta = document.createElement('textarea');
      ta.value = iu; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('已复制快捷指令 POST 地址喵～'); } catch (e) { toast(iu); }
      document.body.removeChild(ta);
    };

    document.getElementById('btn-close-tx-modal').onclick = closeModal;
    document.getElementById('btn-cancel-tx').onclick = closeModal;
    document.getElementById('tx-modal').onclick = e => { if(e.target.id==='tx-modal') closeModal(); };
    document.querySelectorAll('.modal-type-btn').forEach(b=>b.onclick=()=>{ ui.modalType=b.dataset.mtype; ui.modalManual=false; renderModalCats(); });
    document.querySelectorAll('.quick-amt-btn').forEach(b=>b.onclick=()=>{ document.getElementById('tx-amount').value=b.dataset.quickAmt; });
    document.getElementById('tx-note').oninput = e => {
      if (ui.modalManual || !e.target.value.trim()) return;
      const cls = BillImporter.classify({ type:ui.modalType, merchant:e.target.value, note:e.target.value, categories:state.categories, customRules:state.customRules });
      if (cls.confidence!=='low' && cls.categoryId!==ui.modalCat) { ui.modalCat=cls.categoryId; renderModalCats(); }
    };
    document.getElementById('btn-modal-delete').onclick = () => { const id=document.getElementById('tx-edit-id').value; if(id){ closeModal(); delTx(id); } };
    document.getElementById('tx-form').onsubmit = e => {
      e.preventDefault(); const a=parseFloat(document.getElementById('tx-amount').value); if(!a||a<=0) return;
      const p = { type:ui.modalType, amount:a, categoryId:ui.modalCat, date:document.getElementById('tx-date').value, account:document.getElementById('tx-account').value, note:document.getElementById('tx-note').value };
      const id = document.getElementById('tx-edit-id').value; closeModal();
      if (id) updTx(id, p); else addTx(p);
    };

    document.addEventListener('keydown', e => {
      if (e.key==='Escape') closeModal();
      const tag = document.activeElement?.tagName;
      if (tag!=='INPUT'&&tag!=='TEXTAREA'&&tag!=='SELECT'&&(e.key==='n'||e.key==='N')&&!e.metaKey&&!e.ctrlKey) { e.preventDefault(); openModal(); }
    });
    let rt; window.addEventListener('resize', ()=>{ clearTimeout(rt); rt=setTimeout(()=>{ if(ui.activeTab==='overview') renderTrend(); },120); });
    window.addEventListener('themechange', ()=>{ if(ui.activeTab==='overview') renderTrend(); });
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', ()=>{ if(ui.activeTab==='overview') renderTrend(); });
    }
  }

  function renderAll() {
    renderChrome(); renderQuickAdd();
    if (ui.activeTab==='overview') renderOverview();
    if (ui.activeTab==='ledger') renderLedger();
    if (ui.activeTab==='import') renderImportHub();
    if (ui.activeTab==='budget') renderBudget();
  }

  bind();
  renderAll();
  registerPwa();
  initCloudSync();
})();
