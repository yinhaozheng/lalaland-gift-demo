const BASE_PRODUCTS = [
  { id: "bottle", name: "星河许愿瓶", price: 68, ship: "physical", cat: "礼物", tone: "dusk", icon: "bottle", desc: "一句没说出口的话封在瓶里。对方拿到的是礼物，不是你的地址。" },
  { id: "disc", name: "午夜小唱片", price: 89, ship: "physical", cat: "音乐", tone: "vinyl", icon: "disc", desc: "只刻一首歌名的迷你唱片，适合把某段夜谈轻轻寄回去。" },
  { id: "flower", name: "不署名花信", price: 52, ship: "physical", cat: "鲜花", tone: "bloom", icon: "flower", desc: "一枝干花配一张卡片。你可以写一句，也可以把空白留给对方。" },
  { id: "lamp", name: "云朵夜灯", price: 128, ship: "physical", cat: "家居", tone: "cloud", icon: "lamp", desc: "睡前亮起的一小团光，像把安静的陪伴放到对方桌上。" },
  { id: "cocoa", name: "热可可礼盒", price: 76, ship: "physical", cat: "食品", tone: "cocoa", icon: "cup", desc: "可可与一只马克杯。杯底不印名字，只留你选的那句短话。" },
  { id: "frame", name: "月港头像框", price: 30, ship: "virtual", cat: "虚拟", tone: "frame", icon: "frame", desc: "Lalaland 限定头像框，发放到收礼人的游戏账号，不走物流。" },
  { id: "card", name: "代写明信片", price: 36, ship: "physical", cat: "文具", tone: "letter", icon: "card", desc: "店员按你的短句抄写。笔迹属于店铺，不会把你是谁露出去。" },
  { id: "sky", name: "双人星空灯", price: 168, ship: "physical", cat: "家居", tone: "star", icon: "stars", desc: "房间里的一小片星空。适合想认真一点，但还不想交换地址的时候。" }
];

/* ============ 商家 ============ */
const BASE_MERCHANTS = [
  { id: "M01", shop: "月港礼物研究所", city: "上海", cat: "礼物 / 手作", rating: 4.9, since: "2026-09",
    intro: "一间只做匿名寄送的小店。我们做许愿瓶、夜灯和手写卡片，打包时不贴名字，面单上只出现店铺名。遇到问题可以直接找我，但我也看不到收件地址。",
    tags: ["48h 内备货", "匿名包装", "手写卡片"] },
  { id: "M02", shop: "雾岛花信", city: "杭州", cat: "鲜花 / 卡片", rating: 4.8, since: "2026-10",
    intro: "干花与唱片。花材自然风干，卡片由店员代抄，寄出时不会带上任何人的字迹，也不会留下地址。",
    tags: ["干花工艺", "代抄卡片", "顺丰寄出"] },
  { id: "M03", shop: "山茶夜灯", city: "成都", cat: "家居 / 灯具", rating: 4.7, since: "2026-10",
    intro: "做可以放进房间的一小片光。灯体手工打磨，运输破损可免费换新。",
    tags: ["手工打磨", "破损可换"] }
];

const PRODUCT_MERCHANT = { bottle: "M01", lamp: "M01", frame: "M01", card: "M01", sky: "M01", flower: "M02", disc: "M02", cocoa: "M03" };

function readMerchants() {
  let list = BASE_MERCHANTS.map((item) => ({ ...item }));
  try {
    const raw = localStorage.getItem("lalaland-console-v1");
    if (raw) {
      const db = JSON.parse(raw);
      if (db && Array.isArray(db.merchants)) {
        list = list.map((item) => {
          const hit = db.merchants.find((x) => x.id === item.id);
          if (!hit) return item;
          return {
            ...item,
            shop: hit.shop || item.shop,
            city: hit.city || item.city,
            cat: hit.cat || item.cat,
            rating: hit.rating || item.rating,
            note: hit.note || ""
          };
        });
      }
    }
  } catch (err) {}
  return list;
}

const MERCHANTS = readMerchants();

function merchantById(id) {
  return MERCHANTS.find((item) => item.id === id) || MERCHANTS[0];
}

function merchantOf(product) {
  if (!product) return MERCHANTS[0];
  return merchantById(product.mid || PRODUCT_MERCHANT[product.id] || "M01");
}

function productsOfMerchant(mid) {
  return PRODUCTS.filter((item) => merchantOf(item).id === mid);
}

/* 商家在控制台维护的商品（图片、价格、类目、上下架）写在这里，前台读取后覆盖默认值 */
const CATALOG_KEY = "lalaland-catalog-v1";

function readCatalog() {
  try {
    const raw = localStorage.getItem(CATALOG_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return Array.isArray(data.products) ? data.products : null;
  } catch (err) {
    return null;
  }
}

const PRODUCTS = (() => {
  const list = BASE_PRODUCTS.map((item) => ({ ...item, img: "", images: [], mid: PRODUCT_MERCHANT[item.id] || "M01" }));
  const catalog = readCatalog();
  if (!catalog) return list;
  const pickImages = (item) => {
    if (Array.isArray(item.images) && item.images.length) return item.images.filter(Boolean).slice(0, 6);
    return item.img ? [item.img] : [];
  };
  const byName = new Map(catalog.map((item) => [item.name, item]));
  const merged = list.map((item) => {
    const saved = byName.get(item.name);
    if (!saved) return item;
    const images = pickImages(saved);
    return {
      ...item,
      price: typeof saved.price === "number" ? saved.price : item.price,
      cat: saved.cat || item.cat,
      mid: saved.mid || PRODUCT_MERCHANT[item.id] || "M01",
      img: images[0] || "",
      images,
      desc: saved.desc || item.desc
    };
  });
  catalog.forEach((item) => {
    if (item.status !== "off" && item.name && !merged.some((p) => p.name === item.name)) {
      const images = pickImages(item);
      merged.push({
        id: item.id || `cat-${item.name}`,
        name: item.name,
        price: item.price,
        ship: item.ship === "virtual" ? "virtual" : "physical",
        cat: item.cat || "其他",
        mid: item.mid || "M01",
        img: images[0] || "",
        images,
        desc: item.desc || "",
        tone: "letter",
        icon: "card"
      });
    }
  });
  const off = new Set(catalog.filter((item) => item.status === "off").map((item) => item.name));
  return merged.filter((item) => !off.has(item.name));
})();

const DEMOS = {
  sender: { nickname: "林夏", gameId: "LX8821" },
  receiver: { nickname: "周晚晚", gameId: "ZW6609" }
};

const KEY = "lalaland-gift-demo-v1";

const sessionCode = { sender: "", receiver: "" };
const cooldownUntil = { sender: 0, receiver: 0 };
let cooldownTimer = 0;
let toastTimer = 0;
let placing = false;
let pendingOrder = null;
let lastView = "";
let scrollTopNext = false;
let pendingAnchor = "";
let state = defaultState();

function defaultState() {
  return {
    identities: { sender: null, receiver: null },
    activeRole: "sender",
    draftRole: "sender",
    filter: "all",
    cat: "all",
    sort: "default",
    selectedProductId: null,
    detailId: null,
    shopId: null,
    chats: {},
    focusOrderNo: null,
    orders: []
  };
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function money(price) {
  return `¥${price}`;
}

function shipLabel(ship) {
  return ship === "physical" ? "实物 · 匿名寄送" : "游戏内 · 直接发放";
}

function productById(id) {
  return PRODUCTS.find((item) => item.id === id) || null;
}

function currentView() {
  const view = (location.hash || "#home").slice(1);
  return ["home", "bind", "detail", "shop", "order", "confirm"].includes(view) ? view : "home";
}

function save() {
  state.orders = state.orders.slice(0, 20);
  localStorage.setItem(KEY, JSON.stringify(state));
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    const next = defaultState();
    if (data.identities) {
      next.identities.sender = data.identities.sender || null;
      next.identities.receiver = data.identities.receiver || null;
    }
    if (data.activeRole === "sender" || data.activeRole === "receiver") next.activeRole = data.activeRole;
    if (data.draftRole === "sender" || data.draftRole === "receiver") next.draftRole = data.draftRole;
    if (["all", "physical", "virtual"].includes(data.filter)) next.filter = data.filter;
    if (typeof data.cat === "string") next.cat = data.cat;
    if (typeof data.selectedProductId === "string") next.selectedProductId = data.selectedProductId;
    if (typeof data.detailId === "string") next.detailId = data.detailId;
    if (typeof data.shopId === "string") next.shopId = data.shopId;
    if (data.chats && typeof data.chats === "object") next.chats = data.chats;
    if (typeof data.focusOrderNo === "string") next.focusOrderNo = data.focusOrderNo;
    if (Array.isArray(data.orders)) next.orders = data.orders.slice(0, 20);
    state = next;
  } catch (err) {
    state = defaultState();
  }
}

function ensureRole() {
  if (state.identities[state.activeRole]) return;
  if (state.identities.sender) state.activeRole = "sender";
  else if (state.identities.receiver) state.activeRole = "receiver";
}

function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
}

function go(view) {
  scrollTopNext = true;
  if (location.hash === `#${view}`) render();
  else location.hash = view;
}

function makeNo() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let no = "";
  do {
    no = "LL-";
    for (let i = 0; i < 6; i += 1) no += alphabet[Math.floor(Math.random() * alphabet.length)];
  } while (state.orders.some((order) => order.no === no));
  return no;
}

function formatTime(ts) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(ts);
}

function icon(name) {
  const attrs = 'viewBox="0 0 64 64" width="68" height="68" fill="none" aria-hidden="true"';
  const stroke = 'stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
  const paths = {
    bottle: `<svg ${attrs}><path ${stroke} d="M28 8h8v8l6 10v22a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8V26l6-10V8z"/><path ${stroke} d="M26 36h12"/></svg>`,
    disc: `<svg ${attrs}><circle ${stroke} cx="32" cy="32" r="16"/><circle ${stroke} cx="32" cy="32" r="4"/><path ${stroke} d="M32 16v6"/></svg>`,
    flower: `<svg ${attrs}><circle ${stroke} cx="32" cy="20" r="6"/><circle ${stroke} cx="44" cy="30" r="6"/><circle ${stroke} cx="39" cy="43" r="6"/><circle ${stroke} cx="25" cy="43" r="6"/><circle ${stroke} cx="20" cy="30" r="6"/><circle fill="currentColor" cx="32" cy="32" r="4"/></svg>`,
    lamp: `<svg ${attrs}><path ${stroke} d="M18 30c2-10 26-10 28 0-8 2-20 2-28 0z"/><path ${stroke} d="M32 34v8M24 48h16"/></svg>`,
    cup: `<svg ${attrs}><path ${stroke} d="M18 22h24v14a10 10 0 0 1-10 10h-4a10 10 0 0 1-10-10V22z"/><path ${stroke} d="M42 26h6a6 6 0 0 1 0 12h-6"/></svg>`,
    frame: `<svg ${attrs}><rect ${stroke} x="12" y="12" width="40" height="40" rx="8"/><circle ${stroke} cx="32" cy="28" r="7"/><path ${stroke} d="M20 46c2-6 8-8 12-8s10 2 12 8"/></svg>`,
    card: `<svg ${attrs}><rect ${stroke} x="14" y="16" width="36" height="28" rx="4"/><path ${stroke} d="M22 28h16M22 34h10"/></svg>`,
    stars: `<svg ${attrs}><path fill="currentColor" d="M32 14l2.4 7.2H42l-6 4.4 2.3 7.2L32 28.8 25.7 32.8 28 25.6l-6-4.4h7.6z"/><path fill="currentColor" d="M16 36l1.4 4h4.2l-3.4 2.5 1.3 4.1L16 44.2 12.5 46.6l1.3-4.1L10.4 40h4.2z"/><path fill="currentColor" d="M48 38l1.2 3.4H53l-2.8 2 1.1 3.4L48 45l-3.3 1.8 1.1-3.4-2.8-2h3.8z"/></svg>`
  };
  return paths[name] || "";
}

function guide() {
  const view = currentView();
  const me = loggedUser();
  if (me) {
    const sent = senderOrders().length;
    const items = [
      { n: "1", href: "#home", text: "选礼物下单", done: sent > 0, current: view === "home" || view === "detail" || view === "shop" || view === "order" },
      { n: "2", href: "#confirm", text: "查看匿名订单", done: false, current: view === "confirm" },
      { n: "3", href: "received.html", text: "我收到的礼物", done: false, current: false },
    ];
    return `<ol class="guide">${items.map((item) => {
      const cls = [item.done ? "done" : "", item.current ? "current" : ""].filter(Boolean).join(" ");
      return `<li class="${cls}"><a href="${item.href}"><em>${item.done ? "✓" : item.n}</em>${item.text}</a></li>`;
    }).join("")}</ol>`;
  }
  const bothReady = state.identities.sender && state.identities.receiver;
  const items = [
    { n: "1", href: "#bind", role: "sender", text: "绑定送礼人", done: !!state.identities.sender, current: view === "bind" && state.draftRole !== "receiver" },
    { n: "2", href: "#bind", role: "receiver", text: "绑定收礼人", done: !!state.identities.receiver, current: view === "bind" && state.draftRole === "receiver" },
    { n: "3", href: "#home", text: "选礼物下单", done: state.orders.length > 0, current: view === "order" || (view === "home" && bothReady && state.orders.length === 0) },
    { n: "4", href: "#confirm", text: "查看匿名订单", done: state.orders.length > 0, current: view === "confirm" }
  ];
  return `<ol class="guide">${items.map((item) => {
    const cls = [item.done ? "done" : "", item.current ? "current" : ""].filter(Boolean).join(" ");
    const roleAttr = item.role ? ` data-action="prepare-bind" data-role="${item.role}"` : "";
    return `<li class="${cls}"><a href="${item.href}"${roleAttr}><em>${item.done ? "✓" : item.n}</em>${item.text}</a></li>`;
  }).join("")}</ol>`;
}

function perspective() {
  const me = loggedUser();
  if (me) {
    const roleLabel = me.role === "merchant" ? "商家" : me.role === "admin" ? "管理员" : "用户";
    return `<p class="perspective">已登录：${esc(me.nickname)} · ${roleLabel}（${esc(me.game_id)}）。订单页只显示这个账号送出的礼物，别人送你的在「我收到的礼物」里。</p>`;
  }
  const person = state.identities[state.activeRole];
  if (!person) return `<p class="perspective">先绑定游戏身份。右上角会用来切换送礼人和收礼人看到的内容。</p>`;
  const roleLabel = state.activeRole === "sender" ? "送礼人" : "收礼人";
  return `<p class="perspective">当前视角：${roleLabel} ${esc(person.nickname)} · ${esc(person.gameId)}。右上角可切换另一位玩家看到的页面。</p>`;
}

function shell(content) {
  return `<div class="wrap">${perspective()}${content}</div>`;
}

function coverOf(product) {
  if (Array.isArray(product.images) && product.images.length) return product.images[0];
  return product.img || "";
}

function artBlock(product, large) {
  const tag = product.ship === "physical" ? "匿名寄送" : "游戏内";
  const cover = coverOf(product);
  if (cover) {
    return `<div class="art photo${large ? " large" : ""}"><img src="${esc(cover)}" alt="${esc(product.name)}" /><span class="art-tag">${tag}</span></div>`;
  }
  return `<div class="art ${product.tone || "letter"}${large ? " large" : ""}">${icon(product.icon || "card")}<span class="art-tag">${tag}</span></div>`;
}

function banner() {
  const me = loggedUser();
  if (me) {
    /* 登录后以账号为准：只提示「你送出的」，收到什么去「我收到的礼物」 */
    const sent = senderOrders();
    if (!sent.length) return "";
    return `<section class="inbox"><div><p class="eyebrow">你送出的礼物</p><h2>你有 ${sent.length} 笔匿名订单</h2><p class="muted">可以核对订单编号和投递状态。对方的真实地址不会出现在这里。</p></div><a class="btn small" href="#confirm">查看订单</a></section>`;
  }
  const role = state.activeRole;
  const person = state.identities[role];
  if (!person) return "";
  const mine = state.orders.filter((order) => (role === "sender" ? order.senderId === person.gameId : order.receiverId === person.gameId));
  if (role === "receiver") {
    if (!mine.length) {
      return `<section class="inbox"><div><p class="eyebrow">收礼人视角</p><h2>还没有人寄来礼物</h2><p class="muted">有人下单后，这里只会告诉你礼物正在到来。门牌和电话仍然不会出现。</p></div></section>`;
    }
    const latest = mine[0];
    const from = latest.anonymous ? "一位匿名朋友" : `${esc(latest.senderName)} · ${esc(latest.senderId)}`;
    return `<section class="inbox"><div><p class="eyebrow">收礼人视角</p><h2>有一份礼物正在到来</h2><p>${esc(latest.name)} · 来自${from}</p><p class="muted">${esc(latest.message || "对方没有写留言")}。送达地址只有「雾隐」知道。</p></div><a class="btn small" href="received.html">查看我收到的礼物</a></section>`;
  }
  if (!mine.length) return "";
  return `<section class="inbox"><div><p class="eyebrow">送礼人视角</p><h2>你有 ${mine.length} 笔匿名订单</h2><p class="muted">可以核对订单编号和投递状态。对方的真实地址不会出现在这里。</p></div><a class="btn small" href="#confirm">查看订单</a></section>`;
}

function viewHome() {
  const cats = ["all"].concat(Array.from(new Set(PRODUCTS.map((item) => item.cat || "其他"))));
  const activeCat = cats.includes(state.cat) ? state.cat : "all";
  const sortKey = ["sales", "rating"].includes(state.sort) ? state.sort : "default";
  let list = PRODUCTS.filter((item) =>
    (state.filter === "all" || item.ship === state.filter) &&
    (activeCat === "all" || (item.cat || "其他") === activeCat)
  );
  if (sortKey === "sales") {
    list = list.slice().sort((a, b) => (b.sales || 0) - (a.sales || 0));
  } else if (sortKey === "rating") {
    list = list.slice().sort((a, b) =>
      (b.rating || 0) - (a.rating || 0) || (b.review_count || 0) - (a.review_count || 0));
  }
  const sortOpts = [["default", "综合"], ["sales", "销量"], ["rating", "评价"]];
  const catLabel = (key) => (key === "all" ? "全部类目" : key);
  const filters = [
    ["all", "全部"],
    ["physical", "实物寄送"],
    ["virtual", "游戏内"]
  ];
  return shell(`
    <section class="hero">
      <div>
        <p class="eyebrow">Lalaland Post</p>
        <h1>礼物先到，地址不必见面</h1>
        <p class="lede">在 Lalaland，送礼人只需要知道对方的游戏 ID。真实收件地址由「雾隐」隐私服务商保管，不会出现在订单、店铺和你的屏幕上。</p>
        <div class="actions">
          <button type="button" class="btn primary" data-action="jump" data-target="gifts">挑选礼物</button>
          <a class="btn ghost" href="#bind">绑定游戏身份</a>
          <a class="btn ghost" href="console.html#apply">我是商家，去入驻</a>
        </div>
      </div>
      <div class="hero-stage">
        <article class="seal-card">
          <div class="seal">匿名</div>
          <p class="eyebrow">示意 · 不是真实订单</p>
          <h2>一份未署名的礼物</h2>
          <p class="muted">星河许愿瓶 · 送给游戏 ID ZW6609</p>
          <div class="lockline"><span>收件地址</span><span>雾隐保管中</span></div>
        </article>
        <div class="side-notes">
          <aside class="float-note"><strong>送礼人可见</strong>匿名订单号 LL-7K2QMD</aside>
          <aside class="float-lock"><strong>双方都不可见</strong>门牌、电话、真实姓名</aside>
        </div>
      </div>
    </section>
    ${guide()}
    ${banner()}
    <section class="points">
      <article class="point"><span>01</span><h3>只认游戏 ID</h3><p>送礼人和收礼人用各自的游戏账号区分。ID 用来把礼物交给对的人，不用来暴露生活信息。</p></article>
      <article class="point"><span>02</span><h3>地址单独托管</h3><p>收礼人绑定并开启接收后，只授权「雾隐」使用游戏里已有的地址。本店不采集门牌和电话。</p></article>
      <article class="point"><span>03</span><h3>订单匿名编号</h3><p>送礼人拿到订单号，用来确认礼物会被送出。编号不能反查对方住在哪里。</p></article>
    </section>
    <div class="toolbar" id="gifts">
      <div>
        <h2>可以送出的礼物</h2>
        <p class="muted">只有主动开启接收的玩家才能收到。未开启的游戏 ID 无法被下单。</p>
      </div>
      <div class="filters" role="group" aria-label="礼物分类">
        ${filters.map(([kind, label]) => `<button type="button" data-action="filter" data-kind="${kind}" class="${state.filter === kind ? "on" : ""}" aria-pressed="${state.filter === kind}">${label}</button>`).join("")}
      </div>
    </div>
    <div class="cats" role="group" aria-label="商品类目">
      ${cats.map((key) => `<button type="button" data-action="cat" data-kind="${esc(key)}" class="${activeCat === key ? "on" : ""}" aria-pressed="${activeCat === key}">${esc(catLabel(key))}</button>`).join("")}
    </div>
    <div class="sortbar" role="group" aria-label="排序方式">
      <span class="sortbar-label">排序</span>
      ${sortOpts.map(([key, label]) => `<button type="button" data-action="sort" data-kind="${key}" class="${sortKey === key ? "on" : ""}" aria-pressed="${sortKey === key}">${label}</button>`).join("")}
    </div>
    <section class="grid">
      ${list.map((product) => {
        const photoCount = Array.isArray(product.images) ? product.images.length : 0;
        const sales = product.sales || 0;
        const rating = product.rating || 0;
        const meta = `<div class="gift-meta">
          <span>${sales ? `已售 ${sales}` : "暂无人送"}</span>
          ${rating ? `<span class="gift-star">★ ${rating.toFixed(1)}<i>（${product.review_count || 0}）</i></span>` : `<span class="muted">暂无评价</span>`}
        </div>`;
        return `<article class="gift"><a class="gift-link" href="#detail" data-action="detail" data-id="${product.id}">${artBlock(product, false)}<div class="gift-body"><h3>${esc(product.name)}</h3><p>${esc(product.desc)}</p>${meta}<div class="gift-foot"><span class="price">${money(product.price)}</span><span class="go">查看${photoCount > 1 ? ` · ${photoCount} 图` : ""}</span></div></div></a></article>`;
      }).join("")}
      ${list.length ? "" : `<p class="muted" style="grid-column:1/-1;padding:20px 0">这个类目下暂时没有可送的礼物，换个类目看看。</p>`}
    </section>
  `);
}

/* ================= 商品详情页 ================= */
let galIndex = 0;
let galCount = 0;

function imagesOf(product) {
  if (Array.isArray(product.images) && product.images.length) return product.images.filter(Boolean);
  return product.img ? [product.img] : [];
}

function galleryHtml(product) {
  const imgs = imagesOf(product);
  const multi = imgs.length > 1;
  const slides = imgs.length
    ? imgs.map((src, i) => `<div class="gal-slide" data-action="zoom" data-i="${i}" title="点击看大图"><img src="${esc(src)}" alt="${esc(product.name)} 第 ${i + 1} 张" /></div>`)
    : [`<div class="gal-slide"><div class="art ${product.tone || "letter"} gal-art">${icon(product.icon || "card")}</div></div>`];
  galCount = slides.length;
  const thumbs = multi
    ? `<div class="gal-thumbs">${imgs.map((src, i) => `<button type="button" class="gal-thumb${i === 0 ? " on" : ""}" data-action="gal-thumb" data-i="${i}" aria-label="第 ${i + 1} 张"><img src="${esc(src)}" alt="" /></button>`).join("")}</div>`
    : "";
  return `<div class="gallery" data-count="${slides.length}">
    <div class="gal-view">
      <div class="gal-track">${slides.join("")}</div>
      <span class="art-tag gal-tag">${product.ship === "physical" ? "匿名寄送" : "游戏内"}</span>
      ${multi ? `<button type="button" class="gal-nav prev" data-action="gal-prev" aria-label="上一张">‹</button>
        <button type="button" class="gal-nav next" data-action="gal-next" aria-label="下一张">›</button>
        <span class="gal-count"><b data-gal-now>1</b> / ${slides.length}</span>` : ""}
    </div>
    ${thumbs}
    ${multi ? `<p class="hint gal-hint">左右滑动或点缩略图切换 · 点图片看大图</p>` : `<p class="hint gal-hint">点图片可放大看</p>`}
  </div>`;
}

function galGo(next, root) {
  const g = (root || document).querySelector(".gallery");
  const n = (g && Number(g.dataset.count)) || galCount || 0;
  if (n < 1) return;
  galIndex = ((next % n) + n) % n;
  if (!g) return;
  const track = g.querySelector(".gal-track");
  if (track) track.style.transform = `translateX(-${galIndex * 100}%)`;
  g.querySelectorAll(".gal-thumb").forEach((btn, i) => btn.classList.toggle("on", i === galIndex));
  const now = g.querySelector("[data-gal-now]");
  if (now) now.textContent = String(galIndex + 1);
}

/* 图片大图查看：点商品图放大，左右按钮 / 方向键切换，Esc 关闭 */
let lbList = [];
let lbIndex = 0;

function openLightbox(images, index) {
  const box = document.getElementById("lightbox");
  if (!box || !images.length) return;
  lbList = images.slice();
  lbIndex = Math.max(0, Math.min(images.length - 1, Number(index) || 0));
  box.classList.add("on");
  box.setAttribute("aria-hidden", "false");
  paintLightbox();
}

function paintLightbox() {
  const img = document.getElementById("lb-img");
  const cap = document.getElementById("lb-cap");
  const box = document.getElementById("lightbox");
  if (!img || !box) return;
  img.src = lbList[lbIndex] || "";
  if (cap) cap.textContent = `${lbIndex + 1} / ${lbList.length}`;
  const multi = lbList.length > 1;
  box.querySelectorAll(".lightbox-btn").forEach((b) => { b.style.display = multi ? "" : "none"; });
}

function lbGo(step) {
  if (lbList.length < 2) return;
  lbIndex = (lbIndex + step + lbList.length) % lbList.length;
  paintLightbox();
}

function closeLightbox() {
  const box = document.getElementById("lightbox");
  if (!box) return;
  box.classList.remove("on");
  box.setAttribute("aria-hidden", "true");
  lbList = [];
}

document.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-lb]");
  if (btn) {
    const act = btn.dataset.lb;
    if (act === "close") closeLightbox();
    else if (act === "prev") lbGo(-1);
    else if (act === "next") lbGo(1);
    return;
  }
  const box = document.getElementById("lightbox");
  if (box && box.classList.contains("on") && event.target === box) closeLightbox();
});

document.addEventListener("keydown", (event) => {
  const box = document.getElementById("lightbox");
  if (!box || !box.classList.contains("on")) return;
  if (event.key === "Escape") closeLightbox();
  else if (event.key === "ArrowLeft") lbGo(-1);
  else if (event.key === "ArrowRight") lbGo(1);
});

function viewDetail() {
  const product = productById(state.detailId || "");
  if (!product) {
    return shell(`${guide()}<section class="empty"><p class="eyebrow">Detail</p><h1>还没有选中礼物</h1><p class="lede">从店铺里点一件礼物，就能看到它的图片、说明和价格。</p><a class="btn primary" href="#home">返回店铺</a></section>`);
  }
  galIndex = 0;
  const cat = product.cat || "其他";
  const pool = PRODUCTS.filter((item) => item.id !== product.id);
  const same = pool.filter((item) => (item.cat || "其他") === cat);
  const rest = pool.filter((item) => (item.cat || "其他") !== cat);
  const reco = same.concat(rest).slice(0, 4);
  const html = shell(`
    ${guide()}
    <nav class="crumb"><a href="#home">店铺</a><span>/</span><span>${esc(cat)}</span><span>/</span><b>${esc(product.name)}</b></nav>
    <div class="detail-layout">
      <div class="detail-media">${galleryHtml(product)}</div>
      <div class="detail-info">
        <p class="eyebrow">${esc(cat)} · ${shipLabel(product.ship)}</p>
        <h1>${esc(product.name)}</h1>
        <p class="detail-price">${money(product.price)}</p>
        <p class="detail-stats">
          <span>已送出 <b>${product.sales || 0}</b> 份</span>
          ${product.rating
            ? `<span>★ <b>${product.rating.toFixed(1)}</b> · ${product.review_count || 0} 条评价</span>`
            : `<span class="muted">还没有评价</span>`}
        </p>
        <p class="detail-desc">${esc(product.desc || "商家还没有填写简介。")}</p>
        <dl class="detail-meta">
          <dt>投递方式</dt><dd>${shipLabel(product.ship)}</dd>
          <dt>收件地址</dt><dd>雾隐托管 · 店主与送礼人都不可见</dd>
          <dt>下单所需</dt><dd>只用对方的游戏 ID</dd>
        </dl>
        ${merchantCardHtml(merchantOf(product))}
        <div class="actions">
          <a class="btn primary" href="#order" data-action="pick" data-id="${product.id}">立即送出</a>
          <a class="btn ghost" href="#home">继续逛</a>
        </div>
        <p class="hint">演示环境不产生真实扣款与物流。下单后可在「订单」里看到匿名编号回执。</p>
      </div>
    </div>
    ${reviewsSectionHtml(product)}
    ${reco.length ? `<section class="reco">
      <div class="toolbar">
        <div><h2>你可能也想送</h2><p class="muted">同类目优先。换一件礼物，也不会暴露任何地址。</p></div>
      </div>
      <div class="grid">
        ${reco.map((item) => `<article class="gift"><a class="gift-link" href="#detail" data-action="detail" data-id="${item.id}">${artBlock(item, false)}<div class="gift-body"><h3>${esc(item.name)}</h3><p>${esc(item.cat || "其他")}</p><div class="gift-foot"><span class="price">${money(item.price)}</span><span class="go">查看</span></div></div></a></article>`).join("")}
      </div>
    </section>` : ""}
  `);
  setTimeout(() => loadReviews(product.id), 0);
  return html;
}

/* ================= 评价 ================= */
/* 静态托管（GitHub Pages / 双击打开）没有后端：用 data.js 导出的同一份数据兜底 */
function staticData() {
  return (typeof window !== "undefined" && window.LALA_STATIC) || null;
}

/* 把一份商品/店铺数据合并进前台目录，返回是否发生了改动 */
function staticNoticeBar() {
  if (document.getElementById("static-bar")) return;
  const bar = document.createElement("div");
  bar.id = "static-bar";
  bar.className = "static-bar";
  bar.innerHTML = `<span>静态演示版 · 账号与订单存在这台浏览器里，换了设备就看不到；商家后台需完整版</span>
    <button type="button" aria-label="关闭提示">×</button>`;
  const btn = bar.querySelector("button");
  if (btn) btn.onclick = () => bar.remove();
  document.body.appendChild(bar);
}

function showStaticBar() {
  if (typeof document === "undefined" || !document.body) return;
  if (window.__lalaStaticBar) return;
  window.__lalaStaticBar = true;
  setTimeout(staticNoticeBar, 400);
}
function applyCatalog(rows, merchants) {
  let changed = false;

  (merchants || []).forEach((m) => {
    if (!m || !m.id) return;
    const hit = MERCHANTS.find((item) => item.id === m.id);
    if (hit) {
      hit.shop = m.shop || hit.shop;
      hit.cat = m.cat || hit.cat;
      hit.city = m.city || hit.city;
      hit.rating = m.rating || hit.rating;
      hit.intro = m.intro || hit.intro;
      hit.since = m.since || hit.since;
    } else {
      MERCHANTS.push({
        id: m.id, shop: m.shop, cat: m.cat, city: m.city,
        rating: m.rating || 4.8, intro: m.intro || "", tags: m.tags || [],
        since: m.since || "",
      });
    }
    changed = true;
  });

  (rows || []).forEach((row) => {
    const hit = PRODUCTS.find((item) => item.id === row.id);
    if (hit) {
      hit.sales = row.sales || 0;
      hit.rating = row.rating || 0;
      hit.review_count = row.review_count || 0;
      if (!imagesOf(hit).length && row.images && row.images.length) {
        hit.images = row.images;
        hit.img = row.images[0];
      }
    } else {
      PRODUCTS.push({
        id: row.id, name: row.name, price: row.price, cat: row.cat || "其他",
        ship: row.ship || "physical", desc: row.desc || "",
        tone: row.tone || "letter", icon: row.icon || "gift",
        mid: row.mid || row.merchant_id, img: row.img || "",
        images: row.images || [], sales: row.sales || 0,
        rating: row.rating || 0, review_count: row.review_count || 0,
      });
    }
    changed = true;
  });

  return changed;
}

/* 从服务端补上销量与评分：这些数字只有真实订单与评价才有，前端不造假
   同时把数据库里新增的商品与店铺（商家后台自己上架的）合并进前台目录 */
async function hydrateProductStats() {
  let rows = null;
  let merchants = null;
  try {
    const res = await fetch("/api/products");
    if (res.ok) {
      const j = await res.json();
      rows = j.products || j.items || [];
      merchants = j.merchants || [];
    }
  } catch (err) {
    /* 没有后端：落到静态数据 */
  }
  if (!rows || !rows.length) {
    const s = staticData();
    if (!s) return;
    rows = s.products || [];
    merchants = s.merchants || [];
    window.LALA_STATIC_ACTIVE = true;
    showStaticBar();
  }
  if (!applyCatalog(rows, merchants)) return;
  applyLocalReviewStats();
  render();
  if (currentView() === "detail" && state.detailId) setTimeout(() => loadReviews(state.detailId), 0);
}

function reviewsSectionHtml(product) {
  const pid = product && product.id ? product.id : "";
  return `<section class="reviews">
    <div class="toolbar">
      <div>
        <h2>收礼人的评价</h2>
        <p class="muted">评价只能由收到礼物的人提交——这是礼物真的送到的证明。</p>
      </div>
      <div class="rev-summary" id="rev-summary"></div>
    </div>
    <div id="reviews-box"><p class="muted" style="padding:14px 0">正在加载评价…</p></div>
    <div class="rev-more" id="rev-more">
      <a class="btn ghost" id="rev-all" href="reviews.html?pid=${encodeURIComponent(pid)}">查看全部评价</a>
    </div>
  </section>`;
}

/* 把一堆评价算成汇总（静态模式没有接口，也要有均分和分项） */
function summarizeReviews(list) {
  const n = list.length;
  /* 分项打分可能有人跳过（传 0），算均分时只统计真正打了分的 */
  const avgOf = (key) => {
    const vals = list.map((r) => Number(r[key]) || 0).filter((v) => v > 0);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  };
  const avg = n ? list.reduce((a, r) => a + (Number(r.rating) || 0), 0) / n : 0;
  const dist = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
  list.forEach((r) => {
    const k = String(Math.max(1, Math.min(5, Number(r.rating) || 5)));
    dist[k] = (dist[k] || 0) + 1;
  });
  return {
    count: n,
    avg: Math.round(avg * 10) / 10,
    quality: Math.round(avgOf("quality") * 10) / 10,
    value: Math.round(avgOf("value_score") * 10) / 10,
    packaging: Math.round(avgOf("packaging") * 10) / 10,
    photo: list.filter((r) => r.images && r.images.length).length,
    dist,
  };
}

/* 静态演示版：本机写的评价（存在 localStorage），和后端返回结构一致 */
function localReviews(pid) {
  try {
    if (window.LalaDemo && typeof window.LalaDemo.reviewsOf === "function") {
      return window.LalaDemo.reviewsOf(pid) || [];
    }
  } catch (err) {}
  return [];
}

/* 把本机写的评价叠加到商品卡片的评分/条数上，刚评价完回首页也能看到变化 */
function applyLocalReviewStats() {
  if (typeof window === "undefined" || !window.LalaDemo) return;
  if (typeof window.LalaDemo.reviewsOf !== "function") return;
  PRODUCTS.forEach((p) => {
    const local = localReviews(p.id);
    if (!local.length) return;
    const baseCount = Number(p.review_count) || 0;
    const baseAvg = Number(p.rating) || 0;
    const extra = local.reduce((a, r) => a + (Number(r.rating) || 0), 0);
    const total = baseCount + local.length;
    p.review_count = total;
    p.rating = Math.round(((baseAvg * baseCount + extra) / total) * 10) / 10;
  });
}

async function loadReviews(pid) {
  const box = document.getElementById("reviews-box");
  if (!box) return;

  let list = [];
  let sum = null;
  try {
    const res = await fetch("/api/products/" + encodeURIComponent(pid) + "/reviews?limit=3");
    if (!res.ok) throw new Error("no-backend");
    const j = await res.json();
    if (!j.ok) throw new Error(j.error || "加载失败");
    list = j.reviews || [];
    sum = j.summary || summarizeReviews(list);
  } catch (err) {
    const s = staticData();
    const base = (s && s.reviews && s.reviews[pid]) || [];
    /* 本机新写的评价排在前面，看上去就像刚提交完立刻上榜 */
    const all = localReviews(pid).concat(base);
    sum = summarizeReviews(all);
    list = all.slice(0, 3);
  }

  const head = document.getElementById("rev-summary");
  const allLink = document.getElementById("rev-all");
  if (head) {
    head.innerHTML = sum.count
      ? `<b>${Number(sum.avg).toFixed(1)}</b><span>${stairsSafe(sum.avg)} · ${sum.count} 条</span>`
      : `<span class="muted">还没有人评价</span>`;
  }
  if (allLink) {
    allLink.textContent = sum.count ? `查看全部 ${sum.count} 条评价 →` : "去评价页看看";
    if (typeof allLink.setAttribute === "function") {
      allLink.setAttribute("href", "reviews.html?pid=" + encodeURIComponent(pid));
    }
  }
  const more = document.getElementById("rev-more");
  if (more) more.style.display = sum.count > 3 ? "" : "none";

  if (!list.length) {
    box.innerHTML = `<div class="empty" style="padding:26px 0"><strong>还没有评价</strong>
      收到礼物的人可以在「我收到的礼物」里写下第一句。</div>`;
    return;
  }

  const dims = sum.quality
    ? `<div class="rev-dims">${[["质量", sum.quality], ["性价比", sum.value], ["包装", sum.packaging]]
        .map(([label, v]) => `<span class="rev-dim"><i>${label}</i><b>${Number(v).toFixed(1)}</b>
          <span class="rev-bar"><span style="width:${(Number(v) / 5) * 100}%"></span></span></span>`).join("")}</div>`
    : "";
  box.innerHTML = dims + `<div class="rev-list">${list.map((r) => `
    <article class="rev">
      <div class="rev-head">
        <span class="rev-avatar">${esc((r.reviewer_game_id || "?").slice(0, 1))}</span>
        <span class="rev-who"><strong>${esc(r.reviewer_game_id)}</strong><small>${esc((r.created_at || "").slice(0, 10))}</small></span>
        <span class="rev-stars" title="${r.rating} 星">${stairsSafe(r.rating)}</span>
      </div>
      ${r.quality || r.packaging ? `<p class="rev-tags">
        ${r.quality ? `<span>质量 ${r.quality}</span>` : ""}
        ${r.value_score ? `<span>性价比 ${r.value_score}</span>` : ""}
        ${r.packaging ? `<span>包装 ${r.packaging}</span>` : ""}</p>` : ""}
      ${r.body ? `<p class="rev-body">${esc(r.body)}</p>` : ""}
      ${r.images && r.images.length ? `<div class="rev-imgs">${r.images.map((src) => `<img src="${esc(src)}" alt="评价图" loading="lazy" />`).join("")}</div>` : ""}
    </article>`).join("")}</div>`;
}

function stairsSafe(n) {
  const v = Math.max(0, Math.min(5, Math.round(Number(n) || 0)));
  return "★".repeat(v) + "☆".repeat(5 - v);
}

/* ================= 商家名片 / 店铺主页 ================= */
function merchantCardHtml(merchant) {
  const count = productsOfMerchant(merchant.id).length;
  return `<a class="mcard" href="#shop" data-action="shop" data-id="${merchant.id}">
    <span class="mcard-logo">${esc(merchant.shop.slice(0, 1))}</span>
    <span class="mcard-main">
      <span class="mcard-top"><strong>${esc(merchant.shop)}</strong><em>★ ${merchant.rating}</em></span>
      <span class="mcard-sub">${esc(merchant.city || "")} · ${esc(merchant.cat || "综合")} · ${count} 件在售</span>
      <span class="mcard-intro">${esc(merchant.intro)}</span>
    </span>
    <span class="mcard-go">进店 ›</span>
  </a>`;
}

function viewShop() {
  const merchant = merchantById(state.shopId || "M01");
  const items = productsOfMerchant(merchant.id);
  return shell(`
    ${guide()}
    <nav class="crumb"><a href="#home">店铺</a><span>/</span><b>${esc(merchant.shop)}</b></nav>
    <section class="shop-head">
      <span class="shop-logo">${esc(merchant.shop.slice(0, 1))}</span>
      <div class="shop-main">
        <p class="eyebrow">${esc(merchant.cat || "综合")} · ${esc(merchant.city || "")}</p>
        <h1>${esc(merchant.shop)}</h1>
        <p class="shop-stats"><strong>★ ${merchant.rating}</strong><span>${items.length} 件在售</span><span>入驻 ${esc(merchant.since || "—")}</span><span>实名认证</span></p>
        <p class="detail-desc">${esc(merchant.intro)}</p>
        <p class="shop-tags">${(merchant.tags || []).map((tag) => `<span>${esc(tag)}</span>`).join("")}</p>
        <div class="actions">
          <button type="button" class="btn primary" data-action="chat" data-kind="merchant" data-id="${merchant.id}">和商家聊聊</button>
          <a class="btn ghost" href="#home">返回店铺</a>
        </div>
      </div>
    </section>
    <div class="toolbar" style="margin-top:26px">
      <div><h2>TA 的礼物</h2><p class="muted">下单后由商家备货并交付雾隐，全程看不到收件地址。</p></div>
    </div>
    <section class="grid">
      ${items.map((item) => `<article class="gift"><a class="gift-link" href="#detail" data-action="detail" data-id="${item.id}">${artBlock(item, false)}<div class="gift-body"><h3>${esc(item.name)}</h3><p>${esc(item.desc)}</p><div class="gift-foot"><span class="price">${money(item.price)}</span><span class="go">查看</span></div></div></a></article>`).join("")}
      ${items.length ? "" : '<p class="muted" style="grid-column:1/-1;padding:20px 0">这家店暂时没有在售商品。</p>'}
    </section>
  `);
}

/* ================= 会话（商家 / 平台客服） ================= */
const AFTER_KEY = "lalaland-aftersale-v1";

function readAftersale() {
  try {
    const raw = localStorage.getItem(AFTER_KEY);
    const data = raw ? JSON.parse(raw) : null;
    return Array.isArray(data) ? data : [];
  } catch (err) {
    return [];
  }
}

function writeAftersale(list) {
  try {
    localStorage.setItem(AFTER_KEY, JSON.stringify(list.slice(0, 30)));
  } catch (err) {}
}

let chatKey = "";

function chatUserKey() {
  const person = state.identities[state.activeRole];
  return person ? person.gameId : "GUEST";
}

function chatMeta(key) {
  if (String(key).indexOf("s:") === 0) {
    const gid = key.split(":")[2] || "";
    return { title: "平台客服 · 售后", sub: gid ? `工单身份 ${gid}` : "退货、物流异常、投诉都在这里", avatar: "客" };
  }
  const parts = String(key).split(":");
  const merchant = merchantById(parts[1]);
  return { title: merchant.shop, sub: parts[2] ? `对话身份 ${parts[2]} · 只看得到订单号` : "商家在线", avatar: merchant.shop.slice(0, 1) };
}

function threadOf(key) {
  if (!Array.isArray(state.chats[key])) state.chats[key] = [];
  return state.chats[key];
}

function pushMsg(key, from, text) {
  const list = threadOf(key);
  list.push({ from, text, at: Date.now() });
  if (list.length > 80) state.chats[key] = list.slice(-80);
  save();
}

function autoReply(key, text) {
  const body = String(text);
  if (String(key).indexOf("s:") === 0) {
    if (/退货|退款|退钱/.test(body)) return "退货需要平台介入。实物礼物签收后 7 天内可以提交申请，我会把订单号挂上售后工单，安排回收或补偿。";
    if (/地址|门牌|电话|隐私/.test(body)) return "客服同样不掌握你的收件地址，它由「雾隐」托管。我们能核对的只有订单号。";
    if (/多久|进度|什么时候/.test(body)) return "售后工单 24 小时内受理，48 小时内给结论，结论会写进订单备注。";
    if (/物流|快递|没到|破损/.test(body)) return "物流异常先帮你做异常登记，同时通知商家补发或退款，你不用自己和快递公司对接。";
    return "收到，已经把这个订单号挂上售后备注，有结论第一时间通知你。";
  }
  if (/退货|退款/.test(body)) return "实物礼物签收 7 天内可以退货，不过需要平台客服介入确认。要不要我帮你转给客服？";
  if (/物流|发货|快递|到哪|几天|多久|没收到/.test(body)) return "备货一般 1-2 天，交给雾隐后 3-5 天到。面单不经过我这边，我只看得到「已交付雾隐」。";
  if (/地址|门牌|电话|隐私|暴露/.test(body)) return "放心，我这里也没有门牌和电话。打包只认订单号和游戏 ID，地址在雾隐那边。";
  if (/图片|照片|实物|什么样/.test(body)) return "商品页上的图就是我们发出去的样子，颜色以实物为准，不满意可以拒收。";
  return "收到，我这边确认一下，稍后回你。着急的话也可以直接找平台客服。";
}

function chatPanelHtml() {
  const meta = chatMeta(chatKey);
  const list = threadOf(chatKey);
  const quick = String(chatKey).indexOf("s:") === 0
    ? ["我要申请退货", "物流一直没更新", "收到的礼物破损了"]
    : ["物流到哪里了？", "可以退货吗？", "会不会暴露我的地址？", "多久能到？"];
  return `<div class="chat-sheet" role="dialog" aria-label="与${esc(meta.title)}对话">
    <header class="chat-head">
      <span class="chat-avatar">${esc(meta.avatar)}</span>
      <div class="chat-who"><strong>${esc(meta.title)}</strong><small>${esc(meta.sub)}</small></div>
      <button type="button" class="chat-x" data-action="chat-close" aria-label="关闭">×</button>
    </header>
    <div class="chat-msgs" id="chat-msgs">
      ${list.length ? list.map((msg) => `<p class="msg ${msg.from === "me" ? "me" : "them"}">${esc(msg.text)}</p>`).join("") : `<p class="chat-tip">这是一段演示会话。说点什么试试，对方会自动回一句。</p>`}
    </div>
    <div class="chat-quick">${quick.map((q) => `<button type="button" data-action="chat-say" data-text="${esc(q)}">${esc(q)}</button>`).join("")}</div>
    <form class="chat-input" id="chat-form">
      <input id="chat-text" maxlength="120" placeholder="说点什么…" autocomplete="off" />
      <button type="submit" class="btn primary small">发送</button>
    </form>
  </div>`;
}

function renderChat() {
  const box = document.getElementById("chat-modal");
  if (!box) return;
  if (!chatKey) {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }
  box.hidden = false;
  box.innerHTML = chatPanelHtml();
  const msgs = document.getElementById("chat-msgs");
  if (msgs) msgs.scrollTop = msgs.scrollHeight;
}

function openChat(key, orderNo) {
  chatKey = key;
  const list = threadOf(key);
  if (!list.length && orderNo) {
    pushMsg(key, "them", `关于订单 ${orderNo}，有什么可以帮你？`);
  }
  renderChat();
  const input = document.getElementById("chat-text");
  if (input) setTimeout(() => input.focus(), 60);
}

function sendChat(text) {
  const body = String(text || "").trim();
  if (!body || !chatKey) return;
  const key = chatKey;
  pushMsg(key, "me", body);
  renderChat();
  setTimeout(() => {
    pushMsg(key, "them", autoReply(key, body));
    if (chatKey === key) renderChat();
  }, 700);
}

function roleCard(role) {
  const label = role === "sender" ? "送礼人" : "收礼人";
  const person = state.identities[role];
  const demo = DEMOS[role];
  const on = state.draftRole === role ? " on" : "";
  if (!person) {
    return `<article class="role-card${on}"><p class="eyebrow">${label}</p><h3>尚未绑定</h3><p class="muted">演示账号 ${esc(demo.nickname)} · ${esc(demo.gameId)}</p><div class="actions"><button type="button" class="btn small primary" data-action="bind-demo" data-role="${role}">一键核验并绑定</button><button type="button" class="btn ghost small" data-action="draft-role" data-role="${role}">手动填写</button></div></article>`;
  }
  const detail = role === "receiver"
    ? "已开启接收匿名礼物。地址已交给「雾隐」，本页不可见。"
    : "验证码已核验。可以用这个账号挑选礼物。";
  return `<article class="role-card${on}"><p class="eyebrow">${label}</p><h3>${esc(person.nickname)}</h3><p>游戏 ID ${esc(person.gameId)}</p><p class="muted">${detail}</p><div class="actions"><button type="button" class="btn small" data-action="switch-role" data-role="${role}">切换到此视角</button><button type="button" class="btn ghost small" data-action="unbind" data-role="${role}">解除绑定</button></div></article>`;
}

function viewBind() {
  const role = state.draftRole === "receiver" ? "receiver" : "sender";
  const label = role === "sender" ? "送礼人" : "收礼人";
  const existing = sessionCode[role];
  const note = role === "receiver"
    ? "绑定成功即开通地址托管：授权「雾隐」使用该游戏账号里已保存的收件信息。这一页不填写、也不展示门牌和电话。"
    : "绑定后即可下单。只有你关闭匿名时，对方才能看到这个游戏 ID；地址与送礼人无关，也不会被显示。";
  const selected = state.selectedProductId ? productById(state.selectedProductId) : null;
  const resume = selected && state.identities.sender && state.identities.receiver
    ? `<p class="hint">两位身份都已就绪，可以继续送出「${esc(selected.name)}」。</p><a class="btn small" href="#order">返回下单</a>`
    : "";
  return shell(`
    ${guide()}
    <header class="page-head">
      <p class="eyebrow">Bind</p>
      <h1>用游戏 ID 把送礼人和收礼人分开</h1>
      <p class="lede">验证码在正式环境发到游戏内邮箱。演示时可以手动获取，也可以一键核验现场账号。</p>
    </header>
    <div class="split">
      <div class="role-col">${roleCard("sender")}${roleCard("receiver")}</div>
      <form class="panel" id="bind-form" novalidate>
        <p class="eyebrow">手动绑定</p>
        <h2>绑定${label}</h2>
        <p class="muted">${note}</p>
        <label for="nickname">游戏昵称</label>
        <input id="nickname" name="nickname" maxlength="12" placeholder="${role === "sender" ? "林夏" : "周晚晚"}" autocomplete="nickname" />
        <label for="gameId">游戏 ID</label>
        <input id="gameId" name="gameId" maxlength="12" placeholder="${role === "sender" ? "LX8821" : "ZW6609"}" autocapitalize="characters" autocomplete="off" />
        <label for="code">验证码</label>
        <div class="code-row">
          <input id="code" name="code" inputmode="numeric" maxlength="6" placeholder="6 位验证码" autocomplete="one-time-code" />
          <button type="button" class="btn ghost" id="send-code" data-action="send-code">获取验证码</button>
        </div>
        <div class="demo-code" id="demo-code" ${existing ? "" : "hidden"}>
          ${existing ? `演示验证码 <button type="button" data-action="fill-code">${existing}</button><span>正式环境将发到游戏内邮箱，点击数字可填入</span>` : ""}
        </div>
        <p class="form-error" id="form-error" hidden></p>
        <div class="form-actions actions">
          <button type="submit" class="btn primary">确认绑定</button>
          <button type="button" class="text-btn" data-action="prefill">填入${DEMOS[role].nickname}的演示资料</button>
        </div>
        ${resume}
      </form>
    </div>
  `);
}

function viewOrder() {
  const product = productById(state.selectedProductId);
  if (!product) {
    return shell(`${guide()}<section class="empty"><p class="eyebrow">Order</p><h1>先挑一份礼物</h1><p class="lede">下单页会记录礼物和收礼人的游戏 ID，不会出现收件地址。</p><a class="btn primary" href="#home">返回店铺</a></section>`);
  }
  const me = loggedUser();
  const sender = me ? { nickname: me.nickname, gameId: me.game_id } : state.identities.sender;
  const receiver = state.identities.receiver;
  let form = "";
  if (!sender) {
    form = `<div class="escrow"><strong>还差送礼人</strong><p>下单前要先确认是哪一个游戏账号在送礼物。</p></div><div class="actions"><button type="button" class="btn primary" data-action="go-bind" data-role="sender">去绑定送礼人</button></div>`;
  } else if (!receiver) {
    form = `<div class="escrow"><strong>还差收礼人</strong><p>对方需要先绑定游戏 ID，并授权「雾隐」托管地址。绑定完成后，这里也只会显示「已托管」。</p></div><div class="actions"><button type="button" class="btn primary" data-action="go-bind" data-role="receiver">去绑定收礼人</button></div>`;
  } else {
    form = `
      <form id="order-form" novalidate>
        <div class="person-row"><span class="avatar">${esc(receiver.nickname.slice(0, 1))}</span><div><strong>${esc(receiver.nickname)}</strong><p class="muted">游戏 ID ${esc(receiver.gameId)} · 已开启接收匿名礼物</p></div></div>
        <div class="escrow"><strong>收件地址 · 不在此页展示</strong><p>与 ${esc(receiver.gameId)} 绑定的地址由「雾隐」保管。提交订单不会向你返回门牌、电话或真实姓名。</p></div>
        <label for="note">想对 TA 说的话</label>
        <textarea id="note" maxlength="60" placeholder="可以留空。匿名时，这句话也不会带上你的名字。"></textarea>
        <p class="hint"><span id="note-count">0/60</span></p>
        <label class="check"><input type="checkbox" id="anonymous" checked /><span>对收礼人匿名，不展示我的游戏 ID</span></label>
        <p class="hint" id="anon-hint">对方只会看到礼物和留言，看不到你的游戏 ID。</p>
        <p class="eyebrow" style="margin:20px 0 8px">支付方式</p>
        <div class="pay-pick">
          <label class="pay-opt"><input type="radio" name="payway" value="微信支付" checked /><span class="pay-badge wx">微信</span><span><strong>微信支付</strong><small>扫码付款</small></span></label>
          <label class="pay-opt"><input type="radio" name="payway" value="支付宝" /><span class="pay-badge ali">支付</span><span><strong>支付宝</strong><small>扫码付款</small></span></label>
        </div>
        <p class="hint">下单身份：${esc(sender.nickname)} · ${esc(sender.gameId)}。演示环境不会真实扣款，正式版由平台商户号代收，确认收货后再结算给商家。</p>
        <div class="payrow"><div><span class="muted">应付</span> <strong class="price">${money(product.price)}</strong></div><button type="submit" class="btn primary" id="place-order">提交并付款</button></div>
      </form>`;
  }
  return shell(`
    ${guide()}
    <header class="page-head">
      <p class="eyebrow">Order</p>
      <h1>把礼物交给订单号，而不是交给地址</h1>
      <p class="lede">你选择礼物和对方的游戏 ID。物流如果需要地址，由「雾隐」在自己的系统里完成匹配。</p>
    </header>
    <div class="order-layout">
      <article class="panel summary">
        ${artBlock(product, true)}
        <h2>${esc(product.name)}</h2>
        <p class="muted">${esc(product.desc)}</p>
        <p><strong>${money(product.price)}</strong> · ${shipLabel(product.ship)}</p>
        <a class="text-btn" href="#home">换一份礼物</a>
      </article>
      <section class="panel">
        <p class="eyebrow">匿名投递</p>
        <h2>确认收礼人</h2>
        ${form}
      </section>
    </div>
  `);
}

/* 服务端登录身份（由 index.html 注入）；没登录时为 null */
function loggedUser() {
  return (typeof window !== "undefined" && window.LALA_USER) || null;
}

/* 订单只属于送礼人：收礼人的礼物在「我收到的礼物」里看 */
function senderOrders() {
  const me = loggedUser();
  const myId = me && me.game_id ? String(me.game_id) : "";
  if (!myId) return state.orders; // 未登录：只看这台浏览器里的演示订单
  return state.orders.filter((order) => String(order.senderId) === myId);
}

function focusedOrder() {
  const list = senderOrders();
  if (!list.length) return null;
  return list.find((order) => order.no === state.focusOrderNo) || list[0];
}

function timeline(order) {
  const hidden = order.anonymous ? "不公开你的游戏 ID" : "按你的选择展示游戏 ID";
  if (order.ship === "virtual") {
    return [
      ["订单已匿名受理", "生成订单编号。这一步不记录地址。"],
      ["核对接收资格", "确认对方已绑定，并开启了接收匿名礼物。"],
      ["发放到游戏账号", "头像框等虚拟礼物直接进入对方的 Lalaland 账户。"],
      ["通知收礼人", `游戏内告知有礼物到账，同时${hidden}。`]
    ];
  }
  return [
    ["订单已匿名受理", "生成订单编号。店铺不保存门牌和电话。"],
    ["雾隐匹配托管地址", "地址只在隐私服务商内部使用，不回传给送礼人。"],
    ["以店铺名义寄出", "物流面单不向你同步，你只能看到这一步已安排。"],
    ["通知收礼人", `对方会知道有礼物正在到来，${hidden}。`]
  ];
}

function viewConfirm() {
  const order = focusedOrder();
  const me = loggedUser();
  if (!order) {
    return shell(`${guide()}<section class="empty"><p class="eyebrow">Order</p>
      <h1>${me ? "你还没有送出过礼物" : "还没有匿名订单"}</h1>
      <p class="lede">${me
        ? "这里只放你亲手送出的礼物。别人送给你的，会出现在「我收到的礼物」里，收件地址两边都看不到。"
        : "完成一次下单后，这里会给出订单编号，并说明对方会收到礼物。地址不会写在这张回执上。"}</p>
      <div class="actions" style="margin-top:18px">
        <a class="btn primary" href="#home">去店铺看看</a>
        ${me ? `<a class="btn ghost" href="received.html">我收到的礼物</a>` : ""}
      </div></section>`);
  }
  const from = order.anonymous ? "匿名，不展示游戏 ID" : `${esc(order.senderName)} · ${esc(order.senderId)}`;
  const callout = `<aside class="callout"><strong>你看不到对方的地址</strong><p>${order.ship === "physical" ? "本单没有回传门牌、电话或真实姓名。「雾隐」会用托管地址投递，面单信息不会同步给你。" : "这是游戏内礼物，直接进入对方账号，订单里没有地址字段。"}</p></aside>`;
  const steps = timeline(order);
  const orderProduct = productById(order.productId);
  const merchant = orderProduct ? merchantOf(orderProduct) : MERCHANTS[0];
  const after = readAftersale();
  const myAfter = after.find((item) => item.no === order.no);
  const serviceBlock = `<aside class="service-box">
    <div>
      <strong>遇到问题？可以直接找人</strong>
      <p class="small muted" style="margin:4px 0 0">物流卡住、货不对版，先问商家；要退货或投诉，需要平台客服介入。</p>
      ${myAfter ? `<p class="after-note">已提交售后工单 · ${esc(myAfter.status)}</p>` : ""}
    </div>
    <div class="actions" style="margin-top:0">
      <button type="button" class="btn ghost small" data-action="chat" data-kind="merchant" data-id="${merchant.id}" data-no="${esc(order.no)}">联系${esc(merchant.shop)}</button>
      <button type="button" class="btn ghost small" data-action="chat" data-kind="service" data-no="${esc(order.no)}">售后客服</button>
      ${order.ship === "physical" && !myAfter ? `<button type="button" class="btn small" data-action="aftersale" data-no="${esc(order.no)}">申请退货</button>` : ""}
    </div>
  </aside>`;
  const rows = senderOrders().map((item) => `
    <tr class="${item.no === order.no ? "on" : ""}">
      <td><a href="#confirm" data-action="focus-order" data-no="${esc(item.no)}">${esc(item.no)}</a></td>
      <td>${esc(item.name)}</td>
      <td>${esc(item.receiverId)}</td>
      <td>不可见 · 雾隐保管</td>
      <td>${esc(item.status)}</td>
    </tr>`).join("");
  return shell(`
    ${guide()}
    <article class="ticket">
      <div class="ticket-top">
        <div class="stamp">已匿名<br />受理</div>
        <p class="eyebrow">给送礼人的回执</p>
        <p class="orderno">${esc(order.no)}</p>
        <button type="button" class="btn ghost small" data-action="copy-order" data-no="${esc(order.no)}">复制编号</button>
        <p class="muted">把编号留给自己。它不能用来查出对方住在哪里。</p>
      </div>
      <div class="ticket-split"></div>
      <dl class="meta">
        <dt>礼物</dt><dd>${esc(order.name)} · ${money(order.price)}</dd>
        <dt>方式</dt><dd>${shipLabel(order.ship)}</dd>
        <dt>收礼游戏 ID</dt><dd>${esc(order.receiverName)} · ${esc(order.receiverId)}</dd>
        <dt>来自</dt><dd>${from}</dd>
        <dt>留言</dt><dd>${esc(order.message || "没有留下文字")}</dd>
        <dt>支付</dt><dd>${esc(order.pay || "未记录")}${order.paid ? " · 已付款" : ""}</dd>
        <dt>地址</dt><dd>不展示，由「雾隐」保管</dd>
        <dt>时间</dt><dd>${esc(formatTime(order.createdAt))}</dd>
      </dl>
      ${callout}
      ${serviceBlock}
      <ol class="timeline">
        ${steps.map((step, index) => `<li class="${index === steps.length - 1 ? "now" : "done"}"><strong>${step[0]}</strong><p>${step[1]}</p></li>`).join("")}
      </ol>
      <div class="actions">
        <a class="btn primary" href="#home">再送一份</a>
      </div>
    </article>
    <section class="past">
      <h2>演示订单</h2>
      <p class="muted">地址一栏固定为不可见。演示数据只留在这台浏览器里。</p>
      <div class="table-wrap">
        <table class="orders">
          <thead><tr><th>订单号</th><th>礼物</th><th>收礼游戏 ID</th><th>地址</th><th>状态</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>
  `);
}

function identityHtml() {
  const { sender, receiver } = state.identities;
  if (!sender && !receiver) return `<a class="btn small" href="#bind">绑定游戏身份</a>`;
  const pill = (role, person, label) => {
    if (!person) return `<button type="button" class="pill" data-action="go-bind" data-role="${role}">绑定${label}</button>`;
    const on = state.activeRole === role ? " on" : "";
    return `<button type="button" class="pill${on}" data-action="switch-role" data-role="${role}"><span>${esc(person.nickname)}</span><small>${label}</small></button>`;
  };
  return `<span class="id-label">当前视角</span><div class="pills">${pill("sender", sender, "送礼")}${pill("receiver", receiver, "收礼")}</div>`;
}

function updateChrome(view) {
  const active = view === "order" || view === "detail" || view === "shop" ? "home" : view;
  document.querySelectorAll(".nav a").forEach((link) => {
    link.classList.toggle("on", link.dataset.view === active);
  });
  document.getElementById("identity").innerHTML = identityHtml();
}

function render() {
  ensureRole();
  const view = currentView();
  const titles = { home: "店铺", bind: "绑定身份", detail: "商品详情", shop: "商家主页", order: "下单", confirm: "订单确认" };
  document.title = `${titles[view]} · Lalaland 匿名礼遇`;
  const views = { home: viewHome, bind: viewBind, detail: viewDetail, shop: viewShop, order: viewOrder, confirm: viewConfirm };
  document.getElementById("app").innerHTML = views[view]();
  updateChrome(view);
  if (view === "detail") galGo(0);
  paintCooldown();
  if (pendingAnchor) {
    const anchor = document.getElementById(pendingAnchor);
    pendingAnchor = "";
    lastView = view;
    scrollTopNext = false;
    if (anchor) anchor.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (view !== lastView || scrollTopNext) {
    window.scrollTo(0, 0);
    lastView = view;
    scrollTopNext = false;
  }
}

function paintCooldown() {
  clearTimeout(cooldownTimer);
  const button = document.getElementById("send-code");
  if (!button) return;
  const left = Math.max(0, Math.ceil((cooldownUntil[state.draftRole] - Date.now()) / 1000));
  button.disabled = left > 0;
  button.textContent = left > 0 ? `${left}s 后可重发` : "获取验证码";
  if (left > 0) cooldownTimer = setTimeout(paintCooldown, 1000);
}

function formError(message) {
  const el = document.getElementById("form-error");
  if (el) {
    el.hidden = !message;
    el.textContent = message || "";
  }
  if (message) toast(message);
}

function otherRole(role) {
  return role === "sender" ? "receiver" : "sender";
}

function finishBind(role, nickname, gameId) {
  const other = state.identities[otherRole(role)];
  if (other && other.gameId === gameId) {
    formError("送礼人和收礼人需要是两个不同的游戏 ID");
    return false;
  }
  state.identities[role] = {
    nickname: nickname || gameId,
    gameId,
    boundAt: Date.now(),
    escrow: role === "receiver"
  };
  state.activeRole = role;
  state.draftRole = role;
  sessionCode[role] = "";
  save();
  return true;
}

function bindMessage(role, code) {
  const both = state.identities.sender && state.identities.receiver;
  const label = role === "sender" ? "送礼人" : "收礼人";
  if (both) return `验证码 ${code} 校验通过。送礼人和收礼人已区分，可以开始下单`;
  const extra = role === "receiver" ? "，地址托管已开通" : "";
  return `验证码 ${code} 校验通过，${label}${extra}已绑定`;
}

function submitBind(event) {
  event.preventDefault();
  const role = state.draftRole === "receiver" ? "receiver" : "sender";
  const nickname = document.getElementById("nickname").value.trim();
  const gameId = document.getElementById("gameId").value.trim().toUpperCase();
  const code = document.getElementById("code").value.trim();
  formError("");
  if (nickname.length > 12) {
    formError("昵称最多 12 个字");
    return;
  }
  if (!/^[A-Z0-9]{4,12}$/.test(gameId)) {
    formError("游戏 ID 需要是 4 到 12 位字母或数字");
    return;
  }
  if (!sessionCode[role]) {
    formError("请先获取验证码");
    return;
  }
  if (code !== sessionCode[role]) {
    formError("验证码不正确");
    return;
  }
  const shown = code;
  if (!finishBind(role, nickname, gameId)) return;
  render();
  toast(bindMessage(role, shown));
}

function bindDemo(role) {
  const demo = DEMOS[role];
  const code = String(Math.floor(100000 + Math.random() * 900000));
  sessionCode[role] = code;
  if (!finishBind(role, demo.nickname, demo.gameId)) return;
  render();
  toast(bindMessage(role, code));
}

function issueCode(fill) {
  const role = state.draftRole === "receiver" ? "receiver" : "sender";
  const code = String(Math.floor(100000 + Math.random() * 900000));
  sessionCode[role] = code;
  cooldownUntil[role] = Date.now() + 60000;
  const box = document.getElementById("demo-code");
  if (box) {
    box.hidden = false;
    box.innerHTML = `演示验证码 <button type="button" data-action="fill-code">${code}</button><span>正式环境将发到游戏内邮箱，点击数字可填入</span>`;
  }
  if (fill) {
    const input = document.getElementById("code");
    if (input) input.value = code;
  }
  paintCooldown();
  if (!fill) toast("演示验证码已生成，不会发送真实短信");
}

function submitOrder(event) {
  event.preventDefault();
  if (placing) return;
  const me = loggedUser();
  const sender = me ? { nickname: me.nickname, gameId: me.game_id } : state.identities.sender;
  const receiver = state.identities.receiver;
  const product = productById(state.selectedProductId);
  if (!sender) {
    toast("先登录，或用「绑定身份」填一下你的游戏 ID");
    return;
  }
  if (!receiver || !product) {
    toast("还差收礼人的游戏 ID，或者没选礼物");
    return;
  }
  const note = document.getElementById("note");
  const anonymous = document.getElementById("anonymous");
  const payInput = document.querySelector('input[name="payway"]:checked');
  /* 登录后订单归属以账号为准，避免换个人登录还能看到别人送出的单 */
  const order = {
    no: makeNo(),
    productId: product.id,
    name: product.name,
    price: product.price,
    ship: product.ship,
    senderId: me ? me.game_id : sender.gameId,
    senderName: me ? me.nickname : sender.nickname,
    receiverId: receiver.gameId,
    receiverName: receiver.nickname,
    message: note.value.trim().slice(0, 60),
    anonymous: anonymous.checked,
    pay: payInput ? payInput.value : "微信支付",
    paid: false,
    createdAt: Date.now(),
    status: product.ship === "physical" ? "待匿名投递" : "待发放到游戏内"
  };
  pendingOrder = order;
  openPay(order);
}

/* 生成一个“像二维码”的示意图（确定性），只用于演示 */
function genQR(seed) {
  const n = 25;
  const cell = 6;
  let s = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    s ^= seed.charCodeAt(i);
    s = Math.imul(s, 16777619) >>> 0;
  }
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  let blocks = "";
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const finder = (x < 7 && y < 7) || (x > n - 8 && y < 7) || (x < 7 && y > n - 8);
      if (finder) continue;
      if (rnd() > 0.52) {
        blocks += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}"/>`;
      }
    }
  }
  const eye = (x, y) => `<rect x="${x * cell}" y="${y * cell}" width="${7 * cell}" height="${7 * cell}" fill="none" stroke="currentColor" stroke-width="${cell}"/><rect x="${(x + 2) * cell}" y="${(y + 2) * cell}" width="${3 * cell}" height="${3 * cell}"/>`;
  return `<svg viewBox="0 0 ${n * cell} ${n * cell}" width="176" height="176" fill="currentColor" aria-label="支付二维码示意图">
    ${blocks}${eye(0, 0)}${eye(n - 7, 0)}${eye(0, n - 7)}
  </svg>`;
}

function openPay(order) {
  const box = document.getElementById("pay-modal");
  const isWx = order.pay === "微信支付";
  box.hidden = false;
  box.innerHTML = `<div class="pay-sheet" role="dialog" aria-modal="true" aria-label="扫码支付">
    <div class="pay-head">
      <span class="pay-badge ${isWx ? "wx" : "ali"}">${isWx ? "微信" : "支付"}</span>
      <div>
        <strong>${isWx ? "微信支付" : "支付宝"}</strong>
        <p class="muted small" style="margin:0">Lalaland 匿名礼遇 · 平台代收</p>
      </div>
    </div>
    <p class="pay-amount">${money(order.price)}</p>
    <div class="pay-qr">${genQR(order.no + order.pay)}</div>
    <p class="hint" style="text-align:center">请用${isWx ? "微信" : "支付宝"}扫码付款 · 演示二维码不可真实支付</p>
    <div class="pay-meta"><span>订单 ${esc(order.no)}</span><span>${esc(order.name)}</span></div>
    <div class="pay-actions">
      <button type="button" class="btn ghost" data-pay="cancel">取消</button>
      <button type="button" class="btn primary" data-pay="ok">我已完成支付</button>
    </div>
    <p class="hint" style="text-align:center;margin-top:10px">货款先进入平台商户号，确认收货后扣除服务费再结算给商家</p>
  </div>`;
}

function closePay() {
  const box = document.getElementById("pay-modal");
  box.hidden = true;
  box.innerHTML = "";
  placing = false;
}

function finishPay() {
  if (!pendingOrder) return;
  const order = pendingOrder;
  order.paid = true;
  state.orders.unshift(order);
  state.focusOrderNo = order.no;
  pendingOrder = null;
  save();
  closePay();
  toast(`${order.pay} · 支付成功，订单已匿名受理`);
  go("confirm");
}

function onClick(event) {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const { action } = el.dataset;
  if (action === "prepare-bind") {
    state.draftRole = el.dataset.role === "receiver" ? "receiver" : "sender";
    save();
    if (currentView() === "bind") render();
    return;
  }
  if (action === "draft-role") {
    state.draftRole = el.dataset.role === "receiver" ? "receiver" : "sender";
    save();
    render();
    return;
  }
  if (action === "bind-demo") {
    bindDemo(el.dataset.role === "receiver" ? "receiver" : "sender");
    return;
  }
  if (action === "unbind") {
    const role = el.dataset.role === "receiver" ? "receiver" : "sender";
    state.identities[role] = null;
    ensureRole();
    save();
    render();
    toast("已解除这个身份的绑定");
    return;
  }
  if (action === "switch-role") {
    const role = el.dataset.role === "receiver" ? "receiver" : "sender";
    if (!state.identities[role]) {
      toast(role === "sender" ? "还没有绑定送礼人" : "还没有绑定收礼人");
      return;
    }
    state.activeRole = role;
    save();
    render();
    toast(role === "sender" ? "已切换到送礼人视角" : "已切换到收礼人视角");
    return;
  }
  if (action === "go-bind") {
    state.draftRole = el.dataset.role === "receiver" ? "receiver" : "sender";
    save();
    go("bind");
    return;
  }
  if (action === "pick") {
    state.selectedProductId = el.dataset.id;
    save();
    if (currentView() === "order") render();
    return;
  }
  if (action === "detail") {
    const id = el.dataset.id || "";
    if (!id) return;
    state.detailId = id;
    save();
    if (currentView() === "detail") {
      scrollTopNext = true;
      render();
    }
    return;
  }
  if (action === "zoom") {
    const product = productById(state.detailId || "");
    if (product) openLightbox(imagesOf(product), Number(el.dataset.i) || 0);
    return;
  }
  if (action === "gal-prev") { galGo(galIndex - 1); return; }
  if (action === "gal-next") { galGo(galIndex + 1); return; }
  if (action === "gal-thumb") { galGo(Number(el.dataset.i) || 0); return; }
  if (action === "shop") {
    const id = el.dataset.id || "";
    if (!id) return;
    state.shopId = id;
    save();
    if (currentView() === "shop") {
      scrollTopNext = true;
      render();
    }
    return;
  }
  if (action === "chat") {
    const kind = el.dataset.kind === "service" ? "service" : "merchant";
    const gid = chatUserKey();
    const key = kind === "service" ? `s:service:${gid}` : `m:${el.dataset.id || "M01"}:${gid}`;
    openChat(key, el.dataset.no || "");
    return;
  }
  if (action === "chat-say") { sendChat(el.dataset.text || ""); return; }
  if (action === "chat-close") { chatKey = ""; renderChat(); return; }
  if (action === "aftersale") {
    const no = el.dataset.no || "";
    const order = state.orders.find((item) => item.no === no);
    if (!order) return;
    const list = readAftersale();
    if (!list.some((item) => item.no === no)) {
      list.unshift({
        id: "AS" + String(Date.now()).slice(-6),
        no,
        name: order.name,
        price: order.price,
        senderId: order.senderId,
        receiverId: order.receiverId,
        at: Date.now(),
        status: "待客服介入",
        reason: "买家申请退货"
      });
      writeAftersale(list);
    }
    toast("售后工单已提交，客服会介入");
    render();
    openChat(`s:service:${chatUserKey()}`, no);
    return;
  }
  if (action === "filter" && ["all", "physical", "virtual"].includes(el.dataset.kind)) {
    state.filter = el.dataset.kind;
    save();
    render();
    return;
  }
  if (action === "sort") {
    state.sort = el.dataset.kind || "default";
    save();
    render();
    return;
  }
  if (action === "cat") {
    state.cat = el.dataset.kind || "all";
    save();
    render();
    return;
  }
  if (action === "send-code") {
    const role = state.draftRole === "receiver" ? "receiver" : "sender";
    if (cooldownUntil[role] > Date.now()) return;
    issueCode(false);
    return;
  }
  if (action === "fill-code") {
    const input = document.getElementById("code");
    const role = state.draftRole === "receiver" ? "receiver" : "sender";
    if (input && sessionCode[role]) input.value = sessionCode[role];
    return;
  }
  if (action === "prefill") {
    const role = state.draftRole === "receiver" ? "receiver" : "sender";
    document.getElementById("nickname").value = DEMOS[role].nickname;
    document.getElementById("gameId").value = DEMOS[role].gameId;
    issueCode(true);
    return;
  }
  if (action === "focus-order") {
    state.focusOrderNo = el.dataset.no;
    scrollTopNext = true;
    save();
    if (currentView() === "confirm") render();
    return;
  }
  if (action === "jump") {
    const targetId = el.dataset.target || "gifts";
    if (currentView() !== "home") {
      pendingAnchor = targetId;
      go("home");
      return;
    }
    document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (action === "copy-order") {
    const no = el.dataset.no || "";
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(no).then(() => toast("订单编号已复制")).catch(() => toast(`订单编号 ${no}`));
    } else {
      toast(`订单编号 ${no}`);
    }
  }
}

function onInput(event) {
  if (event.target.id !== "note") return;
  const count = document.getElementById("note-count");
  if (count) count.textContent = `${event.target.value.length}/60`;
}

function onChange(event) {
  if (event.target.id !== "anonymous") return;
  const hint = document.getElementById("anon-hint");
  if (!hint) return;
  hint.textContent = event.target.checked
    ? "对方只会看到礼物和留言，看不到你的游戏 ID。"
    : "对方可以看到你的游戏 ID，但仍然看不到任何地址。";
}

function onReset() {
  if (!window.confirm("清空当前浏览器里的演示身份和订单？")) return;
  state = defaultState();
  sessionCode.sender = "";
  sessionCode.receiver = "";
  localStorage.removeItem(KEY);
  toast("演示数据已清空");
  go("home");
}

load();
hydrateProductStats();
window.addEventListener("hashchange", render);
document.addEventListener("click", onClick);
document.addEventListener("submit", (event) => {
  if (event.target.id === "bind-form") submitBind(event);
  if (event.target.id === "order-form") submitOrder(event);
  if (event.target.id === "chat-form") {
    event.preventDefault();
    const input = document.getElementById("chat-text");
    const text = input ? input.value : "";
    if (input) input.value = "";
    sendChat(text);
  }
});
document.addEventListener("input", onInput);
document.addEventListener("change", onChange);

/* 详情页主图：手机左右滑动 + 键盘方向键 */
let swipeX = 0;
let swipeY = 0;
let swiping = false;
document.addEventListener("touchstart", (event) => {
  const t = event.touches[0];
  if (!t || !event.target.closest(".gallery")) return;
  swipeX = t.clientX;
  swipeY = t.clientY;
  swiping = true;
}, { passive: true });
document.addEventListener("touchend", (event) => {
  if (!swiping) return;
  swiping = false;
  const t = event.changedTouches[0];
  if (!t) return;
  const dx = t.clientX - swipeX;
  const dy = t.clientY - swipeY;
  if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
  galGo(galIndex + (dx < 0 ? 1 : -1));
}, { passive: true });
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && chatKey) { chatKey = ""; renderChat(); return; }
  if (currentView() !== "detail") return;
  if (event.key === "ArrowLeft") galGo(galIndex - 1);
  if (event.key === "ArrowRight") galGo(galIndex + 1);
});

const chatModal = document.getElementById("chat-modal");
if (chatModal) {
  chatModal.addEventListener("click", (event) => {
    if (event.target.id === "chat-modal") {
      chatKey = "";
      renderChat();
    }
  });
}
document.getElementById("reset-demo").addEventListener("click", onReset);

const payModal = document.getElementById("pay-modal");
if (payModal) {
  payModal.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-pay]");
    if (!btn) {
      if (event.target.id === "pay-modal") closePay();
      return;
    }
    if (btn.dataset.pay === "ok") finishPay();
    else closePay();
  });
}

if (!location.hash) location.hash = "home";
else render();

/* 静态托管时商家后台没有后端，点了只会 404：直接给个提示；
   登录 / 注册 / 我的账号 / 我收到的礼物 / 申请开店 在静态版里有本机演示版本，不再拦截 */
document.addEventListener("click", (event) => {
  if (!window.LALA_STATIC_ACTIVE) return;
  const a = event.target.closest("a[href]");
  if (!a) return;
  const href = a.getAttribute("href") || "";
  if (/^console\.html/.test(href)) {
    event.preventDefault();
    toast("商家后台需要后端服务，静态演示版里请用商品页和订单页体验");
  }
});
