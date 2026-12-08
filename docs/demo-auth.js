/* Lalaland 静态演示版 · 本机数据层（账号 / 角色 / 订单流转 / 商品 / 开店审核）
   说明：GitHub Pages 上没有后端，这里用 localStorage 模拟。
   - 账号、订单、评价、商品改动都存在当前浏览器里，换设备或清缓存就没了
   - 正式版走 /api/auth/*、/api/orders、/api/products 等后端接口
   角色：buyer（用户） / merchant（商家） / admin（平台管理员） */
(function () {
  "use strict";

  var USERS = "lala-demo-users-v1";
  var SESSION = "lala-demo-session-v1";
  var REVIEWS = "lala-demo-reviews-v1";
  var ORDERS = "lalaland-gift-demo-v1"; // 与 app.js 共用同一份本机订单
  var CATALOG = "lalaland-catalog-v1"; // 与 app.js 共用同一份商品改动
  var APPLIES = "lala-demo-applies-v1";
  var APPLY_OLD = "lala-demo-shop-apply";

  /* 订单状态：商家接单 → 投递 → 完成。前端只认这四步，文案按商品类型区分 */
  var STEPS = [
    { key: "new", label: "待接单" },
    { key: "accepted", label: "商家已接单" },
    { key: "sent", label: "已匿名投递" },
    { key: "done", label: "已完成" }
  ];
  var LEGACY = { "待匿名投递": 0, "待发放到游戏内": 0, "待客服介入": 1 };

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function clean(v) {
    return String(v == null ? "" : v).trim();
  }

  function upper(v) {
    return clean(v).toUpperCase();
  }

  /* ---------------- 账号 ---------------- */

  function seedUsers() {
    return [
      { account: "LX8821", password: "123456", nickname: "林夏", game_id: "LX8821", role: "buyer", created: 1765180800000 },
      { account: "ZW6609", password: "123456", nickname: "周晚晚", game_id: "ZW6609", role: "buyer", created: 1765180900000 },
      { account: "MOON01", password: "123456", nickname: "月港礼物研究所", game_id: "MOON01", role: "merchant", merchant_id: "M01", shop: "月港礼物研究所", created: 1765181000000 },
      { account: "ADMIN", password: "123456", nickname: "平台管理员", game_id: "ADMIN01", role: "admin", created: 1765181100000 }
    ];
  }

  function users() {
    var list = read(USERS, null);
    if (!Array.isArray(list)) list = [];
    /* 预置账号补齐：老版本浏览器里只存了两个买家，升级后把商家/管理员账号补进去 */
    var added = false;
    seedUsers().forEach(function (s) {
      var dup = list.some(function (u) {
        return upper(u.account) === upper(s.account) || upper(u.game_id) === upper(s.game_id);
      });
      if (!dup) { list.push(s); added = true; }
    });
    if (added || !read(USERS, null)) saveUsers(list);
    return list;
  }

  function saveUsers(list) {
    return write(USERS, list);
  }

  function session() {
    var raw = read(SESSION, null);
    if (!raw || !raw.game_id) return null;
    return raw;
  }

  function roleOf(user) {
    var u = user || session();
    if (!u) return "guest";
    if (u.role === "admin") return "admin";
    if (u.role === "merchant") return "merchant";
    return "buyer";
  }

  function login(account, password) {
    var key = upper(account);
    if (!key) return { ok: false, error: "请输入账号或游戏 ID" };
    if (!password) return { ok: false, error: "请输入密码" };
    var hit = users().filter(function (u) {
      return upper(u.account) === key || upper(u.game_id) === key;
    })[0];
    if (!hit) return { ok: false, error: "没有这个账号，先注册一个" };
    if (String(hit.password) !== String(password)) return { ok: false, error: "密码不对" };
    write(SESSION, hit);
    return { ok: true, user: hit };
  }

  function register(input) {
    var account = clean(input.account);
    var password = String(input.password || "");
    var nickname = clean(input.nickname);
    var gameId = upper(input.gameId);

    if (!/^[A-Za-z0-9_]{4,20}$/.test(account)) return { ok: false, error: "账号用 4-20 位字母或数字" };
    if (password.length < 6) return { ok: false, error: "密码至少 6 位" };
    if (!nickname || nickname.length > 12) return { ok: false, error: "昵称填 1-12 个字" };
    if (!/^[A-Za-z0-9]{4,12}$/.test(gameId)) return { ok: false, error: "游戏 ID 用 4-12 位字母或数字" };

    var list = users();
    if (list.some(function (u) { return upper(u.account) === upper(account); })) {
      return { ok: false, error: "这个账号已经注册过了" };
    }
    if (list.some(function (u) { return upper(u.game_id) === gameId; })) {
      return { ok: false, error: "这个游戏 ID 已经被占用，换一个" };
    }
    var user = {
      account: account,
      password: password,
      nickname: nickname,
      game_id: gameId,
      role: "buyer",
      created: Date.now()
    };
    list.push(user);
    saveUsers(list);
    write(SESSION, user);
    return { ok: true, user: user };
  }

  function logout() {
    try { localStorage.removeItem(SESSION); } catch (e) {}
  }

  /* 登录后落到哪个首页：管理员/商家有后台，用户回店铺 */
  function homeFor(user) {
    var r = roleOf(user);
    if (r === "admin") return "admin.html";
    if (r === "merchant") return "console.html";
    return "index.html";
  }

  /* ---------------- 目录（商品 / 店铺）---------------- */

  function staticData() {
    if (typeof window === "undefined" || !window.LALA_STATIC) {
      return { products: [], merchants: [], reviews: {} };
    }
    var d = window.LALA_STATIC;
    return {
      products: d.products || [],
      merchants: d.merchants || [],
      reviews: d.reviews || {}
    };
  }

  function merchants() {
    return staticData().merchants;
  }

  function merchantById(mid) {
    var id = upper(mid);
    return merchants().filter(function (m) { return upper(m.id) === id; })[0] || null;
  }

  /* 商家在后台改过的商品（价格 / 库存 / 上下架 / 新增商品）都存在这里 */
  function catalogRaw() {
    var box = read(CATALOG, null);
    var list = box && Array.isArray(box.products) ? box.products : [];
    return list;
  }

  function saveCatalogRaw(list) {
    return write(CATALOG, { products: list, updated_at: Date.now() });
  }

  function catalogOf(name) {
    var key = clean(name);
    return catalogRaw().filter(function (p) { return clean(p.name) === key; })[0] || null;
  }

  /* 前台的完整商品表：内置商品 + 后台改动 + 商家新增 */
  function products() {
    var base = staticData().products;
    var cat = catalogRaw();
    var byName = {};
    cat.forEach(function (p) { byName[clean(p.name)] = p; });
    var out = base.map(function (p) {
      var saved = byName[clean(p.name)] || {};
      return {
        id: p.id,
        name: p.name,
        price: typeof saved.price === "number" ? saved.price : p.price,
        cat: saved.cat || p.cat,
        ship: saved.ship || p.ship,
        desc: saved.desc || p.desc,
        mid: saved.mid || p.merchant_id || p.mid,
        stock: typeof saved.stock === "number" ? saved.stock : (typeof p.stock === "number" ? p.stock : 999),
        status: saved.status === "off" ? "off" : "on",
        sales: p.sales || 0,
        review_count: p.review_count || 0,
        rating: p.rating || 0,
        base: true
      };
    });
    cat.forEach(function (p) {
      if (!p.name) return;
      if (base.some(function (b) { return clean(b.name) === clean(p.name); })) return;
      out.push({
        id: p.id || ("cat-" + p.name),
        name: p.name,
        price: Number(p.price) || 0,
        cat: p.cat || "其他",
        ship: p.ship === "virtual" ? "virtual" : "physical",
        desc: p.desc || "",
        mid: p.mid || "M01",
        stock: typeof p.stock === "number" ? p.stock : 999,
        status: p.status === "off" ? "off" : "on",
        sales: 0,
        review_count: 0,
        rating: 0,
        base: false
      });
    });
    return out;
  }

  function productOf(id) {
    var key = String(id == null ? "" : id);
    return products().filter(function (p) { return String(p.id) === key || p.name === key; })[0] || null;
  }

  function productsOfMerchant(mid) {
    var key = upper(mid);
    return products().filter(function (p) { return upper(p.mid) === key; });
  }

  /* 保存一件商品（改价 / 库存 / 上下架 / 新增都在这里落地） */
  function saveProduct(patch) {
    var name = clean(patch.name);
    if (!name) return { ok: false, error: "商品名称不能为空" };
    var price = Number(patch.price);
    if (!isFinite(price) || price <= 0) return { ok: false, error: "价格要大于 0" };
    var stock = patch.stock == null || patch.stock === "" ? 999 : Number(patch.stock);
    if (!isFinite(stock) || stock < 0) return { ok: false, error: "库存要填 0 或正整数" };

    var list = catalogRaw();
    var hit = null;
    for (var i = 0; i < list.length; i += 1) {
      if (clean(list[i].name) === name) { hit = list[i]; break; }
    }
    if (!hit) {
      hit = {
        id: patch.id || ("cat-" + Date.now().toString(36)),
        name: name,
        images: [],
        img: ""
      };
      list.push(hit);
    }
    hit.price = Math.round(price * 100) / 100;
    hit.stock = Math.floor(stock);
    hit.mid = upper(patch.mid) || hit.mid || "M01";
    hit.cat = clean(patch.cat) || hit.cat || "其他";
    hit.ship = patch.ship === "virtual" ? "virtual" : (hit.ship === "virtual" ? "virtual" : "physical");
    if (patch.desc != null) hit.desc = clean(patch.desc).slice(0, 120);
    hit.status = patch.status === "off" ? "off" : "on";
    hit.updated_at = Date.now();
    saveCatalogRaw(list);
    return { ok: true, product: hit };
  }

  function setProductStatus(name, status) {
    var hit = catalogOf(name);
    var mid = hit ? hit.mid : null;
    var base = staticData().products.filter(function (p) { return clean(p.name) === clean(name); })[0];
    return saveProduct({
      name: name,
      price: hit && typeof hit.price === "number" ? hit.price : (base ? base.price : 1),
      stock: hit && typeof hit.stock === "number" ? hit.stock : 999,
      mid: mid || (base ? (base.merchant_id || base.mid) : "M01"),
      cat: (hit && hit.cat) || (base && base.cat) || "其他",
      desc: (hit && hit.desc) || (base && base.desc) || "",
      ship: (hit && hit.ship) || (base && base.ship) || "physical",
      status: status
    });
  }

  /* ---------------- 订单 ---------------- */

  function orderState() {
    var st = read(ORDERS, null);
    return st && typeof st === "object" ? st : {};
  }

  function orders() {
    var st = orderState();
    return Array.isArray(st.orders) ? st.orders : [];
  }

  function saveOrders(list) {
    var st = orderState();
    st.orders = list;
    return write(ORDERS, st);
  }

  function sentBy(gameId) {
    var id = upper(gameId);
    return orders().filter(function (o) { return upper(o.senderId) === id; });
  }

  function receivedBy(gameId) {
    var id = upper(gameId);
    return orders().filter(function (o) { return upper(o.receiverId) === id; });
  }

  function stepOf(order) {
    if (!order) return 0;
    if (typeof order.step === "number" && order.step >= 0 && order.step < STEPS.length) return order.step;
    var s = clean(order.status);
    for (var i = 0; i < STEPS.length; i += 1) {
      if (STEPS[i].label === s) return i;
    }
    if (LEGACY[s] != null) return LEGACY[s];
    return 0;
  }

  function labelOfStep(step, ship) {
    var i = Math.max(0, Math.min(STEPS.length - 1, Number(step) || 0));
    if (i === 2) return ship === "virtual" ? "已发放到游戏内" : "已匿名投递";
    return STEPS[i].label;
  }

  function setOrderStep(no, step) {
    var list = orders();
    var hit = list.filter(function (o) { return o.no === no; })[0];
    if (!hit) return { ok: false, error: "找不到这一单" };
    var i = Math.max(0, Math.min(STEPS.length - 1, Number(step) || 0));
    hit.step = i;
    hit.status = labelOfStep(i, hit.ship);
    hit.statusAt = Date.now();
    saveOrders(list);
    return { ok: true, order: hit };
  }

  /* 商家侧：订单归属按商品所属店铺判断 */
  function ordersOfMerchant(mid) {
    var key = upper(mid);
    return orders().filter(function (o) {
      var p = productOf(o.productId);
      return p && upper(p.mid) === key;
    });
  }

  function money(n) {
    var v = Number(n) || 0;
    return "¥" + (Math.round(v * 100) / 100).toFixed(v % 1 === 0 ? 0 : 2);
  }

  function statsOfMerchant(mid) {
    var list = ordersOfMerchant(mid);
    var gmv = list.reduce(function (a, o) { return a + (Number(o.price) || 0); }, 0);
    var pending = list.filter(function (o) { return stepOf(o) === 0; }).length;
    var doing = list.filter(function (o) { var s = stepOf(o); return s > 0 && s < 3; }).length;
    var done = list.filter(function (o) { return stepOf(o) === 3; }).length;
    return { total: list.length, gmv: gmv, pending: pending, doing: doing, done: done };
  }

  /* ---------------- 评价 ---------------- */

  function allReviews() {
    var list = read(REVIEWS, []);
    return Array.isArray(list) ? list : [];
  }

  function reviewsOf(pid) {
    return allReviews().filter(function (r) { return String(r.pid) === String(pid); });
  }

  /* 内置评价（data.js 里那份）× 指定商品集合 */
  function baseReviewsOf(pid) {
    var box = staticData().reviews || {};
    var list = box[String(pid)];
    return Array.isArray(list) ? list : [];
  }

  function addReview(input) {
    var list = allReviews();
    if (input.order_no && list.some(function (r) { return r.order_no === input.order_no; })) {
      return { ok: false, error: "这一单已经评价过了" };
    }
    var me = session() || {};
    var item = {
      pid: input.pid,
      order_no: input.order_no || "",
      reviewer_game_id: me.game_id || input.reviewer_game_id || "匿名",
      rating: Number(input.rating) || 5,
      quality: Number(input.quality) || 0,
      value_score: Number(input.value_score) || 0,
      packaging: Number(input.packaging) || 0,
      body: clean(input.body).slice(0, 300),
      images: Array.isArray(input.images) ? input.images.slice(0, 3) : [],
      created_at: new Date().toISOString()
    };
    list.unshift(item);
    if (!write(REVIEWS, list.slice(0, 60))) {
      item.images = [];
      list[0] = item;
      write(REVIEWS, list.slice(0, 60));
    }
    return { ok: true, review: item };
  }

  function reviewedOrder(orderNo) {
    return allReviews().some(function (r) { return r.order_no === orderNo; });
  }

  /* 某个店铺所有商品的评价（含本机新写的） */
  function reviewsOfMerchant(mid) {
    var out = [];
    productsOfMerchant(mid).forEach(function (p) {
      baseReviewsOf(p.id).forEach(function (r) { out.push(Object.assign({ pid: p.id, product: p.name }, r)); });
      reviewsOf(p.id).forEach(function (r) { out.push(Object.assign({ pid: p.id, product: p.name }, r)); });
    });
    out.sort(function (a, b) {
      return String(b.created_at || "").localeCompare(String(a.created_at || ""));
    });
    return out;
  }

  function avgRating(list) {
    var vals = list.map(function (r) { return Number(r.rating) || 0; }).filter(function (v) { return v > 0; });
    if (!vals.length) return 0;
    return Math.round((vals.reduce(function (a, b) { return a + b; }, 0) / vals.length) * 10) / 10;
  }

  /* ---------------- 开店申请 ---------------- */

  function applies() {
    var list = read(APPLIES, null);
    if (!Array.isArray(list)) list = [];
    /* 兼容早期版本：只存了一条在 APPLY_OLD 里 */
    var old = read(APPLY_OLD, null);
    if (old && old.shop && !list.some(function (a) { return a.game_id === old.game_id && a.at === old.at; })) {
      list.push({
        id: "AP" + (old.at || Date.now()),
        game_id: old.game_id,
        nickname: old.nickname,
        shop: old.shop,
        city: old.city,
        cat: old.cat,
        intro: old.intro,
        at: old.at || Date.now(),
        status: "pending"
      });
      write(APPLIES, list);
    }
    return list;
  }

  function pushApply(data) {
    var list = applies();
    var hid = list.filter(function (a) { return upper(a.game_id) === upper(data.game_id); })[0];
    if (hid) {
      hid.shop = clean(data.shop);
      hid.city = clean(data.city);
      hid.cat = clean(data.cat);
      hid.intro = clean(data.intro);
      hid.at = Date.now();
      hid.status = "pending";
      write(APPLIES, list);
      return { ok: true, apply: hid, updated: true };
    }
    var item = {
      id: "AP" + Date.now(),
      game_id: upper(data.game_id),
      nickname: clean(data.nickname),
      shop: clean(data.shop),
      city: clean(data.city),
      cat: clean(data.cat),
      intro: clean(data.intro),
      at: Date.now(),
      status: "pending"
    };
    list.unshift(item);
    write(APPLIES, list);
    return { ok: true, apply: item };
  }

  function decideApply(id, approve) {
    var list = applies();
    var hit = list.filter(function (a) { return a.id === id; })[0];
    if (!hit) return { ok: false, error: "找不到这条申请" };
    hit.status = approve ? "approved" : "rejected";
    hit.decided_at = Date.now();
    write(APPLIES, list);
    if (!approve) return { ok: true, apply: hit };

    var list2 = users();
    var exist = list2.filter(function (u) { return upper(u.game_id) === upper(hit.game_id); })[0];
    if (exist) {
      exist.role = "merchant";
      exist.merchant_id = exist.merchant_id || ("M" + (90 + list2.length));
      exist.shop = hit.shop;
      exist.city = hit.city;
      exist.cat = hit.cat;
      saveUsers(list2);
      return { ok: true, apply: hit, account: exist.account, password: exist.password, created: false };
    }
    var account = "SHOP" + String(Math.floor(Math.random() * 9000) + 1000);
    while (list2.some(function (u) { return upper(u.account) === account; })) {
      account = "SHOP" + String(Math.floor(Math.random() * 9000) + 1000);
    }
    var user = {
      account: account,
      password: "123456",
      nickname: hit.shop,
      game_id: upper(hit.game_id),
      role: "merchant",
      merchant_id: "M" + (90 + list2.length),
      shop: hit.shop,
      city: hit.city,
      cat: hit.cat,
      created: Date.now()
    };
    list2.push(user);
    saveUsers(list2);
    return { ok: true, apply: hit, account: account, password: "123456", created: true };
  }

  /* ---------------- 平台侧汇总 ---------------- */

  function statsOfPlatform() {
    var os = orders();
    var gmv = os.reduce(function (a, o) { return a + (Number(o.price) || 0); }, 0);
    var us = users();
    var pendingApplies = applies().filter(function (a) { return a.status === "pending"; }).length;
    var reviewCount = Object.keys(staticData().reviews || {}).reduce(function (a, k) {
      var arr = staticData().reviews[k];
      return a + (Array.isArray(arr) ? arr.length : 0);
    }, 0) + allReviews().length;
    return {
      users: us.filter(function (u) { return roleOf(u) === "buyer"; }).length,
      merchants: Math.max(merchants().length, us.filter(function (u) { return roleOf(u) === "merchant"; }).length),
      orders: os.length,
      gmv: gmv,
      applies: pendingApplies,
      reviews: reviewCount,
      products: products().length,
      offShelf: products().filter(function (p) { return p.status === "off"; }).length
    };
  }

  function clearAll() {
    try {
      localStorage.removeItem(USERS);
      localStorage.removeItem(SESSION);
      localStorage.removeItem(REVIEWS);
      localStorage.removeItem(ORDERS);
      localStorage.removeItem(CATALOG);
      localStorage.removeItem("lalaland-aftersale-v1");
      localStorage.removeItem(APPLIES);
      localStorage.removeItem(APPLY_OLD);
    } catch (e) {}
  }

  window.LalaDemo = {
    /* 账号 */
    session: session,
    login: login,
    register: register,
    logout: logout,
    users: users,
    saveUsers: saveUsers,
    role: roleOf,
    homeFor: homeFor,
    /* 目录 */
    merchants: merchants,
    merchantById: merchantById,
    products: products,
    productOf: productOf,
    productsOfMerchant: productsOfMerchant,
    saveProduct: saveProduct,
    setProductStatus: setProductStatus,
    /* 订单 */
    orders: orders,
    sentBy: sentBy,
    receivedBy: receivedBy,
    ordersOfMerchant: ordersOfMerchant,
    stepOf: stepOf,
    labelOfStep: labelOfStep,
    setOrderStep: setOrderStep,
    statsOfMerchant: statsOfMerchant,
    statsOfPlatform: statsOfPlatform,
    STEPS: STEPS,
    /* 评价 */
    reviewsOf: reviewsOf,
    baseReviewsOf: baseReviewsOf,
    reviewsOfMerchant: reviewsOfMerchant,
    avgRating: avgRating,
    addReview: addReview,
    reviewedOrder: reviewedOrder,
    /* 开店 */
    applies: applies,
    pushApply: pushApply,
    decideApply: decideApply,
    /* 工具 */
    money: money,
    clearAll: clearAll
  };
})();