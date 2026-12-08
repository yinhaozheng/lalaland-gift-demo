/* Lalaland 静态演示版 · 本机账号系统
   说明：GitHub Pages 上没有后端，这里用 localStorage 模拟「注册 / 登录 / 归属」。
   数据只存在当前浏览器里，换设备或清缓存就没了；正式版走 /api/auth/*。 */
(function () {
  "use strict";

  var USERS = "lala-demo-users-v1";
  var SESSION = "lala-demo-session-v1";
  var REVIEWS = "lala-demo-reviews-v1";
  var ORDERS = "lalaland-gift-demo-v1"; // 与 app.js 共用同一份本机订单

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

  function users() {
    var list = read(USERS, null);
    if (Array.isArray(list)) return list;
    /* 首次进入：预置两个演示账号，方便直接点进去看 */
    list = [
      { account: "LX8821", password: "123456", nickname: "林夏", game_id: "LX8821", role: "buyer", created: Date.now() },
      { account: "ZW6609", password: "123456", nickname: "周晚晚", game_id: "ZW6609", role: "buyer", created: Date.now() }
    ];
    write(USERS, list);
    return list;
  }

  function clean(v) {
    return String(v == null ? "" : v).trim();
  }

  function session() {
    var raw = read(SESSION, null);
    if (!raw || !raw.game_id) return null;
    return raw;
  }

  function login(account, password) {
    var key = clean(account).toUpperCase();
    if (!key) return { ok: false, error: "请输入账号或游戏 ID" };
    if (!password) return { ok: false, error: "请输入密码" };
    var hit = users().filter(function (u) {
      return clean(u.account).toUpperCase() === key || clean(u.game_id).toUpperCase() === key;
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
    var gameId = clean(input.gameId).toUpperCase();

    if (!/^[A-Za-z0-9_]{4,20}$/.test(account)) return { ok: false, error: "账号用 4-20 位字母或数字" };
    if (password.length < 6) return { ok: false, error: "密码至少 6 位" };
    if (!nickname || nickname.length > 12) return { ok: false, error: "昵称填 1-12 个字" };
    if (!/^[A-Za-z0-9]{4,12}$/.test(gameId)) return { ok: false, error: "游戏 ID 用 4-12 位字母或数字" };

    var list = users();
    if (list.some(function (u) { return clean(u.account).toUpperCase() === account.toUpperCase(); })) {
      return { ok: false, error: "这个账号已经注册过了" };
    }
    if (list.some(function (u) { return clean(u.game_id).toUpperCase() === gameId; })) {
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
    write(USERS, list);
    write(SESSION, user);
    return { ok: true, user: user };
  }

  function logout() {
    try { localStorage.removeItem(SESSION); } catch (e) {}
  }

  function orders() {
    var st = read(ORDERS, null);
    return st && Array.isArray(st.orders) ? st.orders : [];
  }

  function sentBy(gameId) {
    var id = clean(gameId).toUpperCase();
    return orders().filter(function (o) { return clean(o.senderId).toUpperCase() === id; });
  }

  function receivedBy(gameId) {
    var id = clean(gameId).toUpperCase();
    return orders().filter(function (o) { return clean(o.receiverId).toUpperCase() === id; });
  }

  /* 本机评价：结构对齐后端返回，商品页 / 评价页都会合并进来 */
  function allReviews() {
    var list = read(REVIEWS, []);
    return Array.isArray(list) ? list : [];
  }

  function reviewsOf(pid) {
    return allReviews().filter(function (r) { return String(r.pid) === String(pid); });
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
      /* 图片太大塞不进 localStorage：去掉图再存一次 */
      item.images = [];
      list[0] = item;
      write(REVIEWS, list.slice(0, 60));
    }
    return { ok: true, review: item };
  }

  function reviewedOrder(orderNo) {
    return allReviews().some(function (r) { return r.order_no === orderNo; });
  }

  function clearAll() {
    try {
      localStorage.removeItem(USERS);
      localStorage.removeItem(SESSION);
      localStorage.removeItem(REVIEWS);
      localStorage.removeItem(ORDERS);
      localStorage.removeItem("lalaland-catalog-v1");
      localStorage.removeItem("lalaland-aftersale-v1");
    } catch (e) {}
  }

  window.LalaDemo = {
    session: session,
    login: login,
    register: register,
    logout: logout,
    users: users,
    orders: orders,
    sentBy: sentBy,
    receivedBy: receivedBy,
    reviewsOf: reviewsOf,
    addReview: addReview,
    reviewedOrder: reviewedOrder,
    clearAll: clearAll
  };
})();