const { WebSocketServer, WebSocket } = require("ws");
const jwt = require("jsonwebtoken");
const { JWT_SECRET, fetchUserById } = require("./auth");
const { runSql } = require("./db");

function setupWebSocket(server) {
  const wss = new WebSocketServer({ server, path: "/ws" });

  /** @type {Map<number, Set<WebSocket>>} */
  const userSockets = new Map();
  /** @type {Set<WebSocket>} */
  const adminSockets = new Set();
  /** @type {Map<number, WebSocket>} */
  const watchTargets = new Map();
  /** @type {Map<string, WebSocket>} */
  const locationRequests = new Map();

  function send(ws, payload) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  function broadcastAdmins(payload) {
    for (const aws of adminSockets) {
      send(aws, payload);
    }
  }

  function broadcastAll(payload) {
    for (const client of wss.clients) {
      send(client, payload);
    }
  }

  function sendToUser(userId, payload) {
    const set = userSockets.get(Number(userId));
    if (!set) return false;
    let delivered = false;
    for (const uws of set) {
      if (uws.readyState === WebSocket.OPEN) {
        send(uws, payload);
        delivered = true;
      }
    }
    return delivered;
  }

  function getFirstUserSocket(userId) {
    const set = userSockets.get(Number(userId));
    if (!set) return null;
    for (const uws of set) {
      if (uws.readyState === WebSocket.OPEN) return uws;
    }
    return null;
  }

  wss.on("connection", (ws, req) => {
    let me = null;
    let isAdmin = false;
    let authenticated = false;
    ws.isAlive = true;

    const pending = [];

    ws.on("pong", () => {
      ws.isAlive = true;
    });

    ws.on("message", (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!authenticated) {
        pending.push(msg);
        return;
      }
      handleMessage(msg, ws);
    });

    ws.on("close", () => {
      if (!me) return;
      if (isAdmin) {
        adminSockets.delete(ws);
        for (const [uid, aws] of watchTargets.entries()) {
          if (aws === ws) {
            watchTargets.delete(uid);
            sendToUser(uid, { type: "viewer-left", adminId: me.id });
          }
        }
        for (const [rid, aws] of locationRequests.entries()) {
          if (aws === ws) locationRequests.delete(rid);
        }
      } else {
        const set = userSockets.get(me.id);
        if (set) {
          set.delete(ws);
          if (set.size === 0) {
            userSockets.delete(me.id);
            const now = new Date().toISOString();
            runSql(
              "UPDATE users SET is_online = 0, last_seen_at = ? WHERE id = ?",
              [now, me.id]
            );
            broadcastAdmins({
              type: "presence-changed",
              userId: me.id,
              isOnline: false,
              lastSeenAt: now,
            });
            const aws = watchTargets.get(me.id);
            if (aws) {
              watchTargets.delete(me.id);
              send(aws, {
                type: "watch-unavailable",
                userId: me.id,
                reason: "offline",
              });
            }
          }
        }
      }
    });

    // Authenticate via query param ?token=<jwt>
    try {
      const url = new URL(req.url, "http://localhost");
      const token = url.searchParams.get("token");
      if (!token) {
        send(ws, { type: "auth-error", error: "Missing token" });
        ws.close(4001, "Missing token");
        return;
      }
      const payload = jwt.verify(token, JWT_SECRET);
      const user = fetchUserById(payload.sub);
      if (!user) {
        ws.close(4001, "User not found");
        return;
      }
      me = user;
      isAdmin = user.role === "admin" || user.role === "superadmin";
      authenticated = true;

      const now = new Date().toISOString();
      runSql("UPDATE users SET is_online = 1, last_seen_at = ? WHERE id = ?", [
        now,
        me.id,
      ]);

      if (isAdmin) {
        adminSockets.add(ws);
      } else {
        if (!userSockets.has(me.id)) userSockets.set(me.id, new Set());
        userSockets.get(me.id).add(ws);
        broadcastAdmins({
          type: "presence-changed",
          userId: me.id,
          isOnline: true,
          lastSeenAt: now,
        });
      }

      send(ws, { type: "connected", userId: me.id, role: me.role });

      while (pending.length > 0) {
        handleMessage(pending.shift(), ws);
      }
    } catch {
      send(ws, { type: "auth-error", error: "Invalid token" });
      ws.close(4001, "Invalid token");
    }

    function handleMessage(msg, socket) {
      if (!msg || typeof msg.type !== "string") return;

      if (msg.type === "ping") {
        send(socket, { type: "pong" });
        return;
      }

      // ---- ADMIN -> USER: Watch Live Support Camera/Mic/Screen ----
      if (msg.type === "watch" && isAdmin) {
        const targetId = Number(msg.userId);
        const targetUser = fetchUserById(targetId);
        if (!targetUser) {
          send(socket, {
            type: "watch-unavailable",
            userId: targetId,
            reason: "not-found",
          });
          return;
        }
        const canStream =
          Boolean(targetUser.camera_enabled) ||
          Boolean(targetUser.mic_enabled) ||
          Boolean(targetUser.screen_enabled);
        if (!canStream) {
          send(socket, {
            type: "watch-unavailable",
            userId: targetId,
            reason: "sharing-off",
          });
          return;
        }
        const uws = getFirstUserSocket(targetId);
        if (!uws) {
          send(socket, {
            type: "watch-unavailable",
            userId: targetId,
            reason: "offline",
          });
          return;
        }
        watchTargets.set(targetId, socket);
        send(socket, {
          type: "watch-accepted",
          userId: targetId,
          camera: Boolean(targetUser.camera_enabled),
          microphone: Boolean(targetUser.mic_enabled),
          screen: Boolean(targetUser.screen_enabled),
        });
        send(uws, {
          type: "watch-request",
          adminId: me.id,
          adminName: me.full_name,
          camera: Boolean(targetUser.camera_enabled),
          microphone: Boolean(targetUser.mic_enabled),
          screen: Boolean(targetUser.screen_enabled),
        });
        return;
      }

      // ---- USER -> ADMIN: WebRTC Offer ----
      if (msg.type === "offer" && !isAdmin) {
        const aws = watchTargets.get(me.id);
        if (aws) {
          send(aws, {
            type: "offer",
            userId: me.id,
            sdp: msg.sdp,
            camera: Boolean(msg.camera),
            microphone: Boolean(msg.microphone),
            screen: Boolean(msg.screen),
          });
        }
        return;
      }

      // ---- USER -> ADMIN: Watch Reject / Unavailable ----
      if (msg.type === "watch-rejected" && !isAdmin) {
        const aws = watchTargets.get(me.id);
        watchTargets.delete(me.id);
        if (aws) {
          send(aws, {
            type: "watch-rejected",
            userId: me.id,
            reason: msg.reason || "declined",
          });
        }
        return;
      }

      // ---- ADMIN -> USER: WebRTC Answer ----
      if (msg.type === "answer" && isAdmin) {
        const targetId = Number(msg.userId);
        sendToUser(targetId, {
          type: "answer",
          adminId: me.id,
          sdp: msg.sdp,
        });
        return;
      }

      // ---- BOTH: ICE Candidates ----
      if (msg.type === "ice") {
        if (isAdmin) {
          sendToUser(Number(msg.userId), {
            type: "ice",
            adminId: me.id,
            candidate: msg.candidate,
          });
        } else {
          const aws = watchTargets.get(me.id);
          if (aws) {
            send(aws, {
              type: "ice",
              userId: me.id,
              candidate: msg.candidate,
            });
          }
        }
        return;
      }

      // ---- ADMIN -> USER: Switch Camera ----
      if (msg.type === "switch-camera" && isAdmin) {
        sendToUser(Number(msg.userId), {
          type: "camera-switch",
          adminId: me.id,
        });
        return;
      }

      if (msg.type === "camera-switched" && !isAdmin) {
        const aws = watchTargets.get(me.id);
        if (aws) {
          send(aws, {
            type: "camera-switched",
            userId: me.id,
            facing: msg.facing,
          });
        }
        return;
      }

      // ---- BOTH: Hangup ----
      if (msg.type === "hangup") {
        if (isAdmin) {
          const targetId = Number(msg.userId);
          watchTargets.delete(targetId);
          sendToUser(targetId, { type: "viewer-left", adminId: me.id });
        } else {
          const aws = watchTargets.get(me.id);
          watchTargets.delete(me.id);
          if (aws) send(aws, { type: "hangup", userId: me.id });
        }
        return;
      }

      // ---- ADMIN -> USER: Request Fresh Location (Consent-Gated) ----
      if (msg.type === "location-request" && isAdmin) {
        const targetId = Number(msg.userId);
        const requestId = String(msg.requestId || `loc_${Date.now()}`);
        const targetUser = fetchUserById(targetId);
        if (!targetUser || !Boolean(targetUser.location_enabled)) {
          send(socket, {
            type: "location-unavailable",
            userId: targetId,
            requestId,
            reason: "sharing-off",
          });
          return;
        }
        const uws = getFirstUserSocket(targetId);
        if (!uws) {
          send(socket, {
            type: "location-unavailable",
            userId: targetId,
            requestId,
            reason: "offline",
          });
          return;
        }
        locationRequests.set(requestId, socket);
        send(uws, { type: "location-request", requestId });
        return;
      }

      // ---- USER -> ADMIN: Location Update ----
      if (msg.type === "location-update" && !isAdmin) {
        const lat = Number(msg.latitude);
        const lng = Number(msg.longitude);
        const acc = msg.accuracy != null ? Number(msg.accuracy) : null;
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

        const now = new Date().toISOString();
        runSql(
          "INSERT INTO user_locations (user_id, latitude, longitude, accuracy, source, created_at) VALUES (?, ?, ?, ?, 'live_gps', ?)",
          [me.id, lat, lng, acc, now]
        );

        const payload = {
          type: "location-update",
          userId: me.id,
          requestId: msg.requestId || null,
          latitude: lat,
          longitude: lng,
          accuracy: acc,
          updatedAt: now,
        };

        if (msg.requestId && locationRequests.has(msg.requestId)) {
          const aws = locationRequests.get(msg.requestId);
          locationRequests.delete(msg.requestId);
          send(aws, payload);
        } else {
          broadcastAdmins(payload);
        }
        return;
      }

      if (msg.type === "location-unavailable" && !isAdmin) {
        const aws = locationRequests.get(msg.requestId);
        if (aws) {
          locationRequests.delete(msg.requestId);
          send(aws, {
            type: "location-unavailable",
            userId: me.id,
            requestId: msg.requestId,
            reason: msg.reason || "unavailable",
          });
        }
      }
    }
  });

  // Heartbeat every 30s
  const interval = setInterval(() => {
    for (const ws of wss.clients) {
      if (ws.isAlive === false) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30000);

  wss.on("close", () => clearInterval(interval));

  return {
    broadcastAdmins,
    broadcastAll,
    sendToUser,
  };
}

module.exports = { setupWebSocket };
