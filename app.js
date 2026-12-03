(() => {
  const state = {
    me: null,
    sessionPhone: null,
    activeChatId: null,
    tab: "chats",
    callTimer: null,
    callSeconds: 0,
    data: JSON.parse(JSON.stringify(SEED)),
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  function initials(name) {
    return (name || "?").trim().charAt(0);
  }

  function userById(id) {
    if (id === "me") return state.me;
    return state.data.users.find((u) => u.id === id);
  }

  function chatTitle(chat) {
    if (chat.type === "group") {
      const g = state.data.groups.find((x) => x.id === chat.groupId);
      return g ? g.name : t("group");
    }
    const u = userById(chat.peerId);
    return u ? u.name : "—";
  }

  function chatAvatar(chat) {
    if (chat.type === "group") {
      const g = state.data.groups.find((x) => x.id === chat.groupId);
      return g ? g.avatar : "م";
    }
    const u = userById(chat.peerId);
    return u ? u.avatar : "?";
  }

  function lastMessage(chat) {
    const m = chat.messages[chat.messages.length - 1];
    return m ? m.text : "";
  }

  function lastTime(chat) {
    const m = chat.messages[chat.messages.length - 1];
    return m ? m.time : "";
  }

  function statusTicks(status) {
    if (status === "read") return "✓✓";
    if (status === "delivered") return "✓✓";
    return "✓";
  }

  /* ---------- Views ---------- */
  function showView(id) {
    ["view-auth", "view-app", "view-admin"].forEach((v) => {
      $(`#${v}`).classList.toggle("hidden", v !== id);
    });
  }

  function openModal(id) {
    $(`#${id}`).classList.remove("hidden");
  }
  function closeModal(id) {
    $(`#${id}`).classList.add("hidden");
  }

  /* ---------- Auth ---------- */
  function startAuth() {
    showView("view-auth");
    $("#auth-phone-step").classList.remove("hidden");
    $("#auth-otp-step").classList.add("hidden");
    $("#auth-profile-step").classList.add("hidden");
  }

  function sendOtp() {
    const code = $("#country-code").value;
    const phone = $("#phone-input").value.replace(/\D/g, "");
    if (!phone || phone.length < 7) {
      toast(document.body.dataset.lang === "en" ? "Enter a valid phone number" : "أدخل رقم هاتف صحيح");
      return;
    }
    state.sessionPhone = `${code}${phone}`;
    $("#otp-sent-to").textContent = `${t("otp_sent")} ${state.sessionPhone}`;
    $("#auth-phone-step").classList.add("hidden");
    $("#auth-otp-step").classList.remove("hidden");
    $$(".otp").forEach((i) => (i.value = ""));
    $$(".otp")[0].focus();
  }

  function verifyOtp() {
    const code = $$(".otp").map((i) => i.value).join("");
    if (code !== "123456") {
      toast(t("invalid_otp"));
      return;
    }
    const existing = localStorage.getItem("d3_me");
    if (existing) {
      state.me = JSON.parse(existing);
      if (state.me.phone !== state.sessionPhone) {
        state.me.phone = state.sessionPhone;
      }
      enterApp();
      return;
    }
    $("#auth-otp-step").classList.add("hidden");
    $("#auth-profile-step").classList.remove("hidden");
    $("#display-name").value = "";
    $("#username").value = "";
  }

  function finishProfile() {
    const name = $("#display-name").value.trim() || "مستخدم D3";
    let username = $("#username").value.trim().replace(/^@/, "") || "user_" + Date.now().toString().slice(-4);
    state.me = {
      id: "me",
      name,
      username,
      phone: state.sessionPhone,
      online: true,
      avatar: initials(name),
      role: "admin",
      status: "active",
      privacy: { lastSeen: true, photo: true, phone: false },
    };
    localStorage.setItem("d3_me", JSON.stringify(state.me));
    enterApp();
  }

  function enterApp() {
    showView("view-app");
    $("#me-name").textContent = state.me.name;
    $("#me-avatar").textContent = state.me.avatar;
    renderLists();
    applyI18n();
  }

  /* ---------- Lists ---------- */
  function renderChats(filter = "") {
    const pane = $("#list-chats");
    const q = filter.trim().toLowerCase();
    const items = state.data.chats.filter((c) => {
      if (!q) return true;
      return chatTitle(c).toLowerCase().includes(q) || lastMessage(c).toLowerCase().includes(q);
    });
    if (!items.length) {
      pane.innerHTML = `<p class="muted" style="padding:16px;text-align:center">${t("no_results")}</p>`;
      return;
    }
    pane.innerHTML = items
      .map((c) => {
        const active = c.id === state.activeChatId ? "active" : "";
        const badge = c.unread ? `<span class="badge">${c.unread}</span>` : "";
        return `<div class="list-item ${active}" data-chat="${c.id}">
          <div class="avatar neon">${chatAvatar(c)}</div>
          <div class="meta">
            <strong>${chatTitle(c)}</strong>
            <div class="preview">${escapeHtml(lastMessage(c))}</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
            <span class="time">${lastTime(c)}</span>
            ${badge}
          </div>
        </div>`;
      })
      .join("");
    pane.querySelectorAll("[data-chat]").forEach((el) => {
      el.addEventListener("click", () => openChat(el.dataset.chat));
    });
  }

  function renderCalls() {
    const pane = $("#list-calls");
    pane.innerHTML = state.data.calls
      .map((cl) => {
        const u = userById(cl.peerId);
        const dir =
          cl.status === "missed"
            ? t("missed")
            : cl.direction === "incoming"
            ? t("incoming")
            : t("outgoing");
        const icon = cl.type === "video" ? "🎥" : "📞";
        return `<div class="list-item" data-call-peer="${cl.peerId}" data-call-type="${cl.type}">
          <div class="avatar neon">${u ? u.avatar : "?"}</div>
          <div class="meta">
            <strong>${u ? u.name : "—"}</strong>
            <div class="preview">${icon} ${dir}${cl.duration ? " · " + cl.duration : ""}</div>
          </div>
          <span class="time">${cl.time}</span>
        </div>`;
      })
      .join("");
    pane.querySelectorAll("[data-call-peer]").forEach((el) => {
      el.addEventListener("click", () => startOutgoingCall(el.dataset.callPeer, el.dataset.callType));
    });
  }

  function renderContacts(filter = "") {
    const pane = $("#list-contacts");
    const q = filter.trim().toLowerCase();
    const list = state.data.users.filter((u) => {
      if (u.status === "frozen") return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.phone.includes(q) || u.username.toLowerCase().includes(q);
    });
    pane.innerHTML = list
      .map(
        (u) => `<div class="list-item" data-contact="${u.id}">
          <div class="avatar neon">${u.avatar}</div>
          <div class="meta">
            <strong>${u.name}</strong>
            <div class="preview">${u.online ? t("online") : u.lastSeen || ""} · @${u.username}</div>
          </div>
        </div>`
      )
      .join("");
    pane.querySelectorAll("[data-contact]").forEach((el) => {
      el.addEventListener("click", () => openOrCreateDm(el.dataset.contact));
    });
  }

  function renderLists() {
    const q = $("#global-search").value || "";
    renderChats(q);
    renderCalls();
    renderContacts(q);
  }

  /* ---------- Chat ---------- */
  function openChat(id) {
    const chat = state.data.chats.find((c) => c.id === id);
    if (!chat) return;
    state.activeChatId = id;
    chat.unread = 0;
    $("#empty-chat").classList.add("hidden");
    $("#chat-panel").classList.remove("hidden");
    $("#chat-title").textContent = chatTitle(chat);
    $("#chat-avatar").textContent = chatAvatar(chat);

    if (chat.type === "dm") {
      const u = userById(chat.peerId);
      $("#chat-subtitle").textContent = u
        ? u.online
          ? t("online")
          : `${t("last_seen")} ${u.lastSeen || ""}`
        : "";
    } else {
      const g = state.data.groups.find((x) => x.id === chat.groupId);
      $("#chat-subtitle").textContent = g ? `${g.members.length} ${t("members")}` : t("group");
    }

    renderMessages(chat);
    renderChats($("#global-search").value || "");

    if (window.innerWidth <= 860) {
      $("#sidebar").classList.add("hide-mobile");
    }
  }

  function renderMessages(chat) {
    const box = $("#messages");
    box.innerHTML = chat.messages
      .map((m) => {
        const mine = m.from === "me";
        const ticks = mine ? `<span class="ticks">${statusTicks(m.status)}</span>` : "";
        return `<div class="msg ${mine ? "out" : "in"}">
          <div class="body">${escapeHtml(m.text)}</div>
          <div class="foot"><span>${m.time}</span>${ticks}</div>
        </div>`;
      })
      .join("");
    box.scrollTop = box.scrollHeight;
  }

  function sendMessage() {
    const input = $("#message-input");
    const text = input.value.trim();
    if (!text || !state.activeChatId) return;
    const chat = state.data.chats.find((c) => c.id === state.activeChatId);
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    chat.messages.push({
      id: "m" + Date.now(),
      from: "me",
      text,
      time,
      status: "sent",
    });
    // simulate delivery
    setTimeout(() => {
      const last = chat.messages[chat.messages.length - 1];
      if (last) last.status = "delivered";
      if (state.activeChatId === chat.id) renderMessages(chat);
    }, 600);
    setTimeout(() => {
      const last = chat.messages[chat.messages.length - 1];
      if (last) last.status = "read";
      if (state.activeChatId === chat.id) renderMessages(chat);
    }, 1600);
    input.value = "";
    renderMessages(chat);
    renderChats($("#global-search").value || "");
  }

  function openOrCreateDm(userId) {
    let chat = state.data.chats.find((c) => c.type === "dm" && c.peerId === userId);
    if (!chat) {
      chat = {
        id: "c" + Date.now(),
        type: "dm",
        peerId: userId,
        unread: 0,
        messages: [],
      };
      state.data.chats.unshift(chat);
    }
    switchTab("chats");
    openChat(chat.id);
    closeModal("modal-new-chat");
  }

  /* ---------- Calls ---------- */
  function startOutgoingCall(peerId, type) {
    const u = userById(peerId);
    if (!u) return;
    $("#active-call-avatar").textContent = u.avatar;
    $("#active-call-name").textContent = u.name;
    $("#call-active").classList.remove("hidden");
    state.callSeconds = 0;
    $("#call-timer").textContent = "00:00";
    clearInterval(state.callTimer);
    state.callTimer = setInterval(() => {
      state.callSeconds += 1;
      const m = String(Math.floor(state.callSeconds / 60)).padStart(2, "0");
      const s = String(state.callSeconds % 60).padStart(2, "0");
      $("#call-timer").textContent = `${m}:${s}`;
    }, 1000);
  }

  function simulateIncomingCall() {
    const u = state.data.users[0];
    $("#call-avatar").textContent = u.avatar;
    $("#call-name").textContent = u.name;
    $("#call-type").textContent = t("incoming_voice");
    $("#call-overlay").classList.remove("hidden");
  }

  function endCall() {
    clearInterval(state.callTimer);
    $("#call-active").classList.add("hidden");
    $("#call-overlay").classList.add("hidden");
    toast(t("call_ended"));
  }

  /* ---------- Profile ---------- */
  function openProfile() {
    $("#modal-avatar").textContent = state.me.avatar;
    $("#edit-name").value = state.me.name;
    $("#edit-username").value = state.me.username;
    $("#edit-phone").value = state.me.phone;
    const p = state.me.privacy || {};
    $("#priv-lastseen").checked = p.lastSeen !== false;
    $("#priv-photo").checked = p.photo !== false;
    $("#priv-phone").checked = !!p.phone;
    openModal("modal-profile");
  }

  function saveProfile() {
    state.me.name = $("#edit-name").value.trim() || state.me.name;
    state.me.username = $("#edit-username").value.trim().replace(/^@/, "") || state.me.username;
    state.me.avatar = initials(state.me.name);
    state.me.privacy = {
      lastSeen: $("#priv-lastseen").checked,
      photo: $("#priv-photo").checked,
      phone: $("#priv-phone").checked,
    };
    localStorage.setItem("d3_me", JSON.stringify(state.me));
    $("#me-name").textContent = state.me.name;
    $("#me-avatar").textContent = state.me.avatar;
    closeModal("modal-profile");
    toast(t("profile_saved"));
  }

  function logout() {
    localStorage.removeItem("d3_me");
    state.me = null;
    state.activeChatId = null;
    closeModal("modal-profile");
    startAuth();
    toast(t("logged_out"));
  }

  function deleteAccount() {
    localStorage.removeItem("d3_me");
    state.me = null;
    closeModal("modal-profile");
    startAuth();
    toast(t("account_deleted"));
  }

  /* ---------- New chat picker ---------- */
  function openNewChat() {
    const list = $("#new-chat-list");
    const render = (q = "") => {
      const items = state.data.users.filter((u) => {
        if (u.status === "frozen") return false;
        if (!q) return true;
        const s = q.toLowerCase();
        return u.name.toLowerCase().includes(s) || u.phone.includes(s) || u.username.toLowerCase().includes(s);
      });
      list.innerHTML = items
        .map(
          (u) => `<div class="list-item" data-pick="${u.id}">
            <div class="avatar neon">${u.avatar}</div>
            <div class="meta"><strong>${u.name}</strong><div class="preview">${u.phone}</div></div>
          </div>`
        )
        .join("");
      list.querySelectorAll("[data-pick]").forEach((el) => {
        el.addEventListener("click", () => openOrCreateDm(el.dataset.pick));
      });
    };
    $("#new-chat-search").value = "";
    $("#new-chat-search").oninput = (e) => render(e.target.value);
    render();
    openModal("modal-new-chat");
  }

  /* ---------- Admin ---------- */
  function openAdmin() {
    if (!state.me || (state.me.role !== "admin" && state.me.role !== "moderator")) {
      // demo: owner is always admin
      if (state.me) state.me.role = "admin";
    }
    showView("view-admin");
    switchAdmin("overview");
  }

  function switchAdmin(pane) {
    $$(".admin-link").forEach((b) => b.classList.toggle("active", b.dataset.admin === pane));
    ["overview", "users", "reports", "groups", "notify", "audit"].forEach((p) => {
      $(`#admin-${p}`).classList.toggle("hidden", p !== pane);
    });
    const titles = {
      overview: t("admin_overview"),
      users: t("admin_users"),
      reports: t("admin_reports"),
      groups: t("admin_groups"),
      notify: t("admin_notify"),
      audit: t("admin_audit"),
    };
    $("#admin-title").textContent = titles[pane] || pane;
    if (pane === "overview") renderAdminOverview();
    if (pane === "users") renderAdminUsers();
    if (pane === "reports") renderAdminReports();
    if (pane === "groups") renderAdminGroups();
    if (pane === "notify") renderAdminNotify();
    if (pane === "audit") renderAdminAudit();
  }

  function renderAdminOverview() {
    const s = state.data.stats;
    $("#admin-overview").innerHTML = `
      <div class="stats">
        <div class="stat"><div class="label">${t("total_users")}</div><div class="value">${s.totalUsers}</div></div>
        <div class="stat"><div class="label">${t("active_users")}</div><div class="value">${s.activeNow}</div></div>
        <div class="stat"><div class="label">${t("messages_today")}</div><div class="value">${s.messagesToday.toLocaleString()}</div></div>
        <div class="stat"><div class="label">${t("open_reports")}</div><div class="value">${s.openReports}</div></div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>${t("display_name")}</th><th>${t("phone_label")}</th><th>Status</th></tr></thead>
          <tbody>
            ${state.data.users
              .slice(0, 5)
              .map(
                (u) => `<tr>
                <td>${u.id}</td><td>${u.name}</td><td dir="ltr">${u.phone}</td>
                <td><span class="status-pill ${u.status}">${u.status === "frozen" ? t("frozen") : t("active")}</span></td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>`;
  }

  function renderAdminUsers() {
    $("#admin-users").innerHTML = `
      <div style="margin-bottom:12px">
        <input class="input" id="admin-user-search" type="search" placeholder="${t("search_users")}" style="max-width:320px" />
      </div>
      <div class="table-wrap" id="admin-users-table"></div>`;
    const draw = (q = "") => {
      const rows = state.data.users.filter((u) => {
        if (!q) return true;
        const s = q.toLowerCase();
        return u.name.toLowerCase().includes(s) || u.phone.includes(s) || u.id.includes(s);
      });
      $("#admin-users-table").innerHTML = `<table>
        <thead><tr><th>ID</th><th>${t("display_name")}</th><th>@</th><th>${t("phone_label")}</th><th>Role</th><th>Status</th><th></th></tr></thead>
        <tbody>
          ${rows
            .map(
              (u) => `<tr>
              <td>${u.id}</td><td>${u.name}</td><td>@${u.username}</td><td dir="ltr">${u.phone}</td>
              <td>${u.role}</td>
              <td><span class="status-pill ${u.status}">${u.status === "frozen" ? t("frozen") : t("active")}</span></td>
              <td>
                <button class="btn ghost sm" data-toggle-freeze="${u.id}">
                  ${u.status === "frozen" ? t("user_unfrozen").replace("تم ", "") : "تجميد"}
                </button>
              </td>
            </tr>`
            )
            .join("")}
        </tbody></table>`;
      $$("[data-toggle-freeze]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const u = state.data.users.find((x) => x.id === btn.dataset.toggleFreeze);
          if (!u) return;
          u.status = u.status === "frozen" ? "active" : "frozen";
          state.data.audit.unshift({
            id: "a" + Date.now(),
            actor: "admin",
            action: u.status === "frozen" ? `تجميد حساب ${u.id}` : `إلغاء تجميد ${u.id}`,
            time: "الآن",
          });
          toast(u.status === "frozen" ? t("user_frozen") : t("user_unfrozen"));
          draw($("#admin-user-search").value);
        });
      });
    };
    $("#admin-user-search").addEventListener("input", (e) => draw(e.target.value));
    draw();
  }

  function renderAdminReports() {
    $("#admin-reports").innerHTML = `<div class="table-wrap"><table>
      <thead><tr><th>ID</th><th>From</th><th>Against</th><th>Reason</th><th>Status</th><th>Time</th></tr></thead>
      <tbody>
        ${state.data.reports
          .map((r) => {
            const a = userById(r.from);
            const b = userById(r.against);
            return `<tr>
              <td>${r.id}</td><td>${a ? a.name : r.from}</td><td>${b ? b.name : r.against}</td>
              <td>${r.reason}</td>
              <td><span class="status-pill ${r.status === "open" ? "open" : "active"}">${r.status}</span></td>
              <td>${r.time}</td>
            </tr>`;
          })
          .join("")}
      </tbody></table></div>`;
  }

  function renderAdminGroups() {
    $("#admin-groups").innerHTML = `<div class="table-wrap"><table>
      <thead><tr><th>ID</th><th>${t("display_name")}</th><th>${t("members")}</th></tr></thead>
      <tbody>
        ${state.data.groups
          .map(
            (g) => `<tr>
            <td>${g.id}</td><td>${g.name}</td><td>${g.members.length}</td>
          </tr>`
          )
          .join("")}
      </tbody></table></div>`;
  }

  function renderAdminNotify() {
    $("#admin-notify").innerHTML = `
      <label class="field-label">${t("send_broadcast")}</label>
      <textarea id="broadcast-text" class="input" rows="4" style="width:100%;resize:vertical" placeholder="${t("broadcast_placeholder")}"></textarea>
      <button class="btn primary" id="btn-broadcast" style="margin-top:12px">${t("send")}</button>`;
    $("#btn-broadcast").onclick = () => {
      const text = $("#broadcast-text").value.trim();
      if (!text) return;
      state.data.audit.unshift({
        id: "a" + Date.now(),
        actor: "admin",
        action: `إرسال إشعار: ${text.slice(0, 40)}`,
        time: "الآن",
      });
      $("#broadcast-text").value = "";
      toast(t("notify_sent"));
    };
  }

  function renderAdminAudit() {
    $("#admin-audit").innerHTML = `<div class="table-wrap"><table>
      <thead><tr><th>ID</th><th>Actor</th><th>Action</th><th>Time</th></tr></thead>
      <tbody>
        ${state.data.audit
          .map(
            (a) => `<tr>
            <td>${a.id}</td><td>${a.actor}</td><td>${a.action}</td><td>${a.time}</td>
          </tr>`
          )
          .join("")}
      </tbody></table></div>`;
  }

  /* ---------- Tabs / theme / lang ---------- */
  function switchTab(tab) {
    state.tab = tab;
    $$(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    $("#list-chats").classList.toggle("hidden", tab !== "chats");
    $("#list-calls").classList.toggle("hidden", tab !== "calls");
    $("#list-contacts").classList.toggle("hidden", tab !== "contacts");
  }

  function toggleTheme() {
    const next = document.body.dataset.theme === "dark" ? "light" : "dark";
    document.body.dataset.theme = next;
    localStorage.setItem("d3_theme", next);
  }

  function toggleLang() {
    const next = document.body.dataset.lang === "ar" ? "en" : "ar";
    document.body.dataset.lang = next;
    document.documentElement.lang = next;
    document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    localStorage.setItem("d3_lang", next);
    $("#btn-lang").textContent = next === "ar" ? "EN" : "ع";
    applyI18n();
    renderLists();
    if (state.activeChatId) openChat(state.activeChatId);
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ---------- Wire events ---------- */
  function wire() {
    $("#btn-send-otp").onclick = sendOtp;
    $("#btn-verify-otp").onclick = verifyOtp;
    $("#btn-back-phone").onclick = () => {
      $("#auth-otp-step").classList.add("hidden");
      $("#auth-phone-step").classList.remove("hidden");
    };
    $("#btn-resend").onclick = () => toast(t("otp_sent") + " " + state.sessionPhone);
    $("#btn-finish-profile").onclick = finishProfile;
    $("#btn-change-avatar").onclick = () => {
      const name = $("#display-name").value || "أ";
      $("#profile-avatar-preview").textContent = initials(name);
    };
    $("#display-name").addEventListener("input", (e) => {
      $("#profile-avatar-preview").textContent = initials(e.target.value || "أ");
    });

    $$(".otp").forEach((input, idx, arr) => {
      input.addEventListener("input", () => {
        input.value = input.value.replace(/\D/g, "").slice(0, 1);
        if (input.value && arr[idx + 1]) arr[idx + 1].focus();
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !input.value && arr[idx - 1]) arr[idx - 1].focus();
      });
    });

    $$(".tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
    $("#global-search").addEventListener("input", () => renderLists());
    $("#btn-send").onclick = sendMessage;
    $("#message-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter") sendMessage();
    });
    $("#btn-new-chat").onclick = openNewChat;
    $("#btn-open-profile").onclick = openProfile;
    $("#btn-save-profile").onclick = saveProfile;
    $("#btn-logout").onclick = logout;
    $("#btn-delete-account").onclick = deleteAccount;
    $("#btn-theme").onclick = toggleTheme;
    $("#btn-lang").onclick = toggleLang;
    $("#btn-admin").onclick = openAdmin;
    $("#btn-exit-admin").onclick = () => showView("view-app");
    $$(".admin-link").forEach((b) => b.addEventListener("click", () => switchAdmin(b.dataset.admin)));
    $("#btn-voice-call").onclick = () => {
      const chat = state.data.chats.find((c) => c.id === state.activeChatId);
      if (chat && chat.type === "dm") startOutgoingCall(chat.peerId, "voice");
    };
    $("#btn-video-call").onclick = () => {
      const chat = state.data.chats.find((c) => c.id === state.activeChatId);
      if (chat && chat.type === "dm") startOutgoingCall(chat.peerId, "video");
    };
    $("#btn-hangup").onclick = endCall;
    $("#btn-decline").onclick = endCall;
    $("#btn-accept").onclick = () => {
      $("#call-overlay").classList.add("hidden");
      const name = $("#call-name").textContent;
      const u = state.data.users.find((x) => x.name === name) || state.data.users[0];
      startOutgoingCall(u.id, "voice");
    };
    $("#btn-back-list").onclick = () => {
      $("#sidebar").classList.remove("hide-mobile");
      $("#chat-panel").classList.add("hidden");
      $("#empty-chat").classList.remove("hidden");
      state.activeChatId = null;
    };
    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.getAttribute("data-close")));
    });
    $("#btn-attach").onclick = () => toast(document.body.dataset.lang === "en" ? "Attachments (demo)" : "المرفقات (تجريبي)");
    $("#btn-voice-note").onclick = () => toast(document.body.dataset.lang === "en" ? "Voice note (demo)" : "رسالة صوتية (تجريبي)");
  }

  function boot() {
    const theme = localStorage.getItem("d3_theme") || "dark";
    const lang = localStorage.getItem("d3_lang") || "ar";
    document.body.dataset.theme = theme;
    document.body.dataset.lang = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    applyI18n();
    wire();

    setTimeout(() => {
      $("#splash").classList.add("hidden");
      const saved = localStorage.getItem("d3_me");
      if (saved) {
        state.me = JSON.parse(saved);
        enterApp();
        // demo incoming call after a bit
        setTimeout(simulateIncomingCall, 8000);
      } else {
        startAuth();
      }
    }, 1200);
  }

  boot();
})();
