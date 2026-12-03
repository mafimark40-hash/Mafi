const SEED = {
  users: [
    { id: "u1", name: "شروق", username: "shorouk", phone: "+201001112233", online: true, lastSeen: null, avatar: "ش", role: "user", status: "active" },
    { id: "u2", name: "أحمد حسن", username: "ahmed_h", phone: "+201112223344", online: false, lastSeen: "منذ 12 دقيقة", avatar: "أ", role: "user", status: "active" },
    { id: "u3", name: "نور محمد", username: "nour_m", phone: "+966501234567", online: true, lastSeen: null, avatar: "ن", role: "user", status: "active" },
    { id: "u4", name: "سارة علي", username: "sara_a", phone: "+971501112222", online: false, lastSeen: "أمس 21:40", avatar: "س", role: "user", status: "frozen" },
    { id: "u5", name: "فريق الدعم", username: "support", phone: "+201000000001", online: true, lastSeen: null, avatar: "د", role: "moderator", status: "active" },
    { id: "u6", name: "كريم يوسف", username: "karim_y", phone: "+201223334455", online: false, lastSeen: "منذ ساعة", avatar: "ك", role: "user", status: "active" },
  ],
  groups: [
    { id: "g1", name: "عائلة D3", members: ["u1", "u2", "u3", "me"], avatar: "ع" },
    { id: "g2", name: "مشروع العمل", members: ["u2", "u5", "u6", "me"], avatar: "م" },
  ],
  chats: [
    {
      id: "c1", type: "dm", peerId: "u1", unread: 2,
      messages: [
        { id: "m1", from: "u1", text: "صباح الخير 🌅", time: "09:12", status: "read" },
        { id: "m2", from: "me", text: "صباح النور! عامل إيه؟", time: "09:13", status: "read" },
        { id: "m3", from: "u1", text: "تمام الحمد لله. هنتقابل امتى؟", time: "09:15", status: "delivered" },
        { id: "m4", from: "u1", text: "بفكر نروح المكان الجديد", time: "09:16", status: "delivered" },
      ],
    },
    {
      id: "c2", type: "dm", peerId: "u2", unread: 0,
      messages: [
        { id: "m5", from: "me", text: "بعتلك الملف على الإيميل", time: "أمس", status: "read" },
        { id: "m6", from: "u2", text: "وصل، هراجعه الليلة", time: "أمس", status: "read" },
      ],
    },
    {
      id: "c3", type: "group", groupId: "g1", unread: 5,
      messages: [
        { id: "m7", from: "u3", text: "مين جاهز للخروج؟", time: "18:01", status: "read" },
        { id: "m8", from: "u1", text: "أنا جاهزة", time: "18:03", status: "read" },
        { id: "m9", from: "me", text: "بعد ساعة إن شاء الله", time: "18:05", status: "delivered" },
      ],
    },
    {
      id: "c4", type: "dm", peerId: "u3", unread: 0,
      messages: [
        { id: "m10", from: "u3", text: "شوفت التصميم الجديد؟ أسود وأزرق نيون 🔥", time: "14:22", status: "read" },
        { id: "m11", from: "me", text: "أيوه، شكله فخم جدًا", time: "14:25", status: "read" },
      ],
    },
    {
      id: "c5", type: "dm", peerId: "u5", unread: 1,
      messages: [
        { id: "m12", from: "u5", text: "مرحبًا بك في D3 Chat. لو محتاج مساعدة إحنا هنا.", time: "10:00", status: "delivered" },
      ],
    },
  ],
  calls: [
    { id: "cl1", peerId: "u1", type: "voice", direction: "incoming", status: "answered", time: "اليوم 11:20", duration: "04:12" },
    { id: "cl2", peerId: "u2", type: "video", direction: "outgoing", status: "answered", time: "أمس 19:05", duration: "12:40" },
    { id: "cl3", peerId: "u3", type: "voice", direction: "incoming", status: "missed", time: "أمس 08:15", duration: null },
    { id: "cl4", peerId: "u6", type: "video", direction: "outgoing", status: "missed", time: "الأحد", duration: null },
  ],
  reports: [
    { id: "r1", from: "u2", against: "u4", reason: "رسائل مزعجة", status: "open", time: "اليوم" },
    { id: "r2", from: "u3", against: "u6", reason: "محتوى غير لائق", status: "open", time: "أمس" },
    { id: "r3", from: "u1", against: "u4", reason: "انتحال شخصية", status: "closed", time: "قبل يومين" },
  ],
  audit: [
    { id: "a1", actor: "admin", action: "تجميد حساب u4", time: "اليوم 09:00" },
    { id: "a2", actor: "admin", action: "إرسال إشعار عام", time: "أمس 16:30" },
    { id: "a3", actor: "moderator", action: "إغلاق بلاغ r3", time: "أمس 12:10" },
    { id: "a4", actor: "admin", action: "ترقية u5 إلى مشرف", time: "قبل 3 أيام" },
  ],
  stats: {
    totalUsers: 1284,
    activeNow: 96,
    messagesToday: 18420,
    openReports: 2,
  },
};
