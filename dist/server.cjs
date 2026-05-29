var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
var import_dotenv = __toESM(require("dotenv"), 1);
var import_app = require("firebase/app");
var import_firestore = require("firebase/firestore");
import_dotenv.default.config();
var srcIconPath = import_path.default.join(process.cwd(), "src", "assets", "images", "h2o_logo_icon_1779821227082.png");
var publicDirPath = import_path.default.join(process.cwd(), "public");
if (!import_fs.default.existsSync(publicDirPath)) {
  import_fs.default.mkdirSync(publicDirPath, { recursive: true });
}
if (import_fs.default.existsSync(srcIconPath)) {
  try {
    import_fs.default.copyFileSync(srcIconPath, import_path.default.join(publicDirPath, "icon-192.png"));
    import_fs.default.copyFileSync(srcIconPath, import_path.default.join(publicDirPath, "icon-512.png"));
    console.log("Successfully copied PWA app launcher icons into static public folders.");
  } catch (err) {
    console.error("Failed copying static PWA launcher icons:", err);
  }
} else {
  console.warn("Source PWA icon not found at: ", srcIconPath);
}
var app = (0, import_express.default)();
var PORT = 3e3;
app.use(import_express.default.json());
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  next();
});
var ai = null;
if (process.env.GEMINI_API_KEY) {
  try {
    ai = new import_genai.GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
    console.log("Gemini API initialized successfully.");
  } catch (error) {
    console.error("Failed to initialize Gemini API:", error);
  }
} else {
  console.warn("GEMINI_API_KEY not found in environment variables. AI features will be unavailable.");
}
var firebaseConfigPath = import_path.default.join(process.cwd(), "firebase-applet-config.json");
var firebaseConfig = JSON.parse(import_fs.default.readFileSync(firebaseConfigPath, "utf-8"));
var firebaseApp = (0, import_app.initializeApp)(firebaseConfig);
var db = (0, import_firestore.getFirestore)(firebaseApp, firebaseConfig.firestoreDatabaseId);
async function testConnection() {
  try {
    await (0, import_firestore.getDocFromServer)((0, import_firestore.doc)(db, "test", "connection"));
    console.log("Firestore connection verified successfully.");
  } catch (error) {
    if (error instanceof Error && error.message.includes("offline")) {
      console.warn("Firestore appears offline. Check connectivity/config:", error.message);
    } else {
      console.log("Firestore initialization ping check completed.");
    }
  }
}
testConnection();
async function getCircleGroup(groupId) {
  try {
    const groupDocRef = (0, import_firestore.doc)(db, "groups", groupId);
    const groupDocSnap = await (0, import_firestore.getDoc)(groupDocRef);
    if (!groupDocSnap.exists()) {
      return null;
    }
    const groupData = groupDocSnap.data();
    const membersMap = {};
    const membersColRef = (0, import_firestore.collection)(db, "groups", groupId, "members");
    const membersSnap = await (0, import_firestore.getDocs)(membersColRef);
    membersSnap.forEach((docSnap) => {
      membersMap[docSnap.id] = docSnap.data();
    });
    const intakesList = [];
    const intakesColRef = (0, import_firestore.collection)(db, "groups", groupId, "intakes");
    const intakesSnap = await (0, import_firestore.getDocs)(intakesColRef);
    intakesSnap.forEach((docSnap) => {
      intakesList.push(docSnap.data());
    });
    intakesList.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    const activitiesList = [];
    const activitiesColRef = (0, import_firestore.collection)(db, "groups", groupId, "activities");
    const activitiesSnap = await (0, import_firestore.getDocs)(activitiesColRef);
    activitiesSnap.forEach((docSnap) => {
      activitiesList.push(docSnap.data());
    });
    activitiesList.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    const group = {
      id: groupId,
      name: groupData.name || "Untitled Circle",
      inviteCode: groupData.inviteCode || "",
      createdAt: groupData.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
      members: membersMap,
      intakes: intakesList,
      activities: activitiesList
    };
    return group;
  } catch (error) {
    console.error("Error retrieving circle details:", error);
    return null;
  }
}
function generateInviteCode() {
  const letters = "WTR";
  const num = Math.floor(1e3 + Math.random() * 9e3);
  return `${letters}-${num}`;
}
app.post("/api/groups", async (req, res) => {
  const { name, creatorName, creatorId, dailyTarget } = req.body;
  if (!name || !creatorName || !creatorId) {
    res.status(400).json({ error: "Missing required fields: name, creatorName, creatorId" });
    return;
  }
  const groupId = Math.random().toString(36).substring(2, 9);
  const inviteCode = generateInviteCode();
  const createdAt = (/* @__PURE__ */ new Date()).toISOString();
  try {
    await (0, import_firestore.setDoc)((0, import_firestore.doc)(db, "groups", groupId), {
      id: groupId,
      name,
      inviteCode,
      createdAt
    });
    await (0, import_firestore.setDoc)((0, import_firestore.doc)(db, "groups", groupId, "members", creatorId), {
      userId: creatorId,
      userName: creatorName,
      dailyTarget: Number(dailyTarget) || 2e3,
      currentIntake: 0,
      streakDays: 1,
      lastActive: createdAt
    });
    const actId = Math.random().toString(36).substring(2, 9);
    await (0, import_firestore.setDoc)((0, import_firestore.doc)(db, "groups", groupId, "activities", actId), {
      id: actId,
      type: "join",
      userId: creatorId,
      userName: creatorName,
      content: `created the Circle "${name}" and joined the hydration party!`,
      timestamp: createdAt
    });
    const fullGroup = await getCircleGroup(groupId);
    res.status(201).json(fullGroup);
  } catch (error) {
    console.error("Create circle error:", error);
    res.status(500).json({ error: "Failed to create group circle in Firestore database." });
  }
});
app.post("/api/groups/join", async (req, res) => {
  const { inviteCode, userId, userName, dailyTarget } = req.body;
  if (!inviteCode || !userId || !userName) {
    res.status(400).json({ error: "Missing inviteCode, userId, or userName" });
    return;
  }
  const searchCode = inviteCode.trim().toUpperCase();
  try {
    const groupsColRef = (0, import_firestore.collection)(db, "groups");
    const q = (0, import_firestore.query)(groupsColRef, (0, import_firestore.where)("inviteCode", "==", searchCode));
    const querySnapshot = await (0, import_firestore.getDocs)(q);
    if (querySnapshot.empty) {
      res.status(404).json({ error: "Circle not found. Check the invite code." });
      return;
    }
    const groupDoc = querySnapshot.docs[0];
    const groupId = groupDoc.id;
    const memberDocRef = (0, import_firestore.doc)(db, "groups", groupId, "members", userId);
    const memberSnap = await (0, import_firestore.getDoc)(memberDocRef);
    const timestamp = (/* @__PURE__ */ new Date()).toISOString();
    if (!memberSnap.exists()) {
      await (0, import_firestore.setDoc)(memberDocRef, {
        userId,
        userName,
        dailyTarget: Number(dailyTarget) || 2e3,
        currentIntake: 0,
        streakDays: 1,
        lastActive: timestamp
      });
      const actId = Math.random().toString(36).substring(2, 9);
      await (0, import_firestore.setDoc)((0, import_firestore.doc)(db, "groups", groupId, "activities", actId), {
        id: actId,
        type: "join",
        userId,
        userName,
        content: "joined the hydration circle!",
        timestamp
      });
    } else {
      await (0, import_firestore.updateDoc)(memberDocRef, {
        userName,
        dailyTarget: Number(dailyTarget) || 2e3,
        lastActive: timestamp
      });
    }
    const fullGroup = await getCircleGroup(groupId);
    res.json(fullGroup);
  } catch (error) {
    console.error("Join circle error:", error);
    res.status(500).json({ error: "Failed to join group circle in Firestore database." });
  }
});
app.get("/api/groups/:id", async (req, res) => {
  const groupId = req.params.id;
  try {
    const group = await getCircleGroup(groupId);
    if (!group) {
      res.status(404).json({ error: "Group Circle not found" });
      return;
    }
    res.json(group);
  } catch (error) {
    console.error("Get group error:", error);
    res.status(500).json({ error: "Failed to retrieve group circle details." });
  }
});
app.post("/api/groups/:id/intake", async (req, res) => {
  const groupId = req.params.id;
  const { userId, amount, type, notes } = req.body;
  if (!userId || !amount) {
    res.status(400).json({ error: "Missing userId or amount" });
    return;
  }
  try {
    const memberDocRef = (0, import_firestore.doc)(db, "groups", groupId, "members", userId);
    const memberDocSnap = await (0, import_firestore.getDoc)(memberDocRef);
    if (!memberDocSnap.exists()) {
      res.status(403).json({ error: "User is not a member of this Circle" });
      return;
    }
    const member = memberDocSnap.data();
    const intakeId = Math.random().toString(36).substring(2, 9);
    const timestamp = (/* @__PURE__ */ new Date()).toISOString();
    const newIntake = {
      id: intakeId,
      userId,
      userName: member.userName,
      amount: Number(amount),
      type: type || "water",
      timestamp,
      notes: notes || ""
    };
    await (0, import_firestore.setDoc)((0, import_firestore.doc)(db, "groups", groupId, "intakes", intakeId), newIntake);
    await (0, import_firestore.updateDoc)(memberDocRef, {
      lastActive: timestamp
    });
    const emojiMap = {
      water: "\u{1F4A7}",
      tea: "\u{1F375}",
      coffee: "\u2615",
      soda: "\u{1F964}",
      juice: "\u{1F9C3}",
      custom: "\u{1F379}"
    };
    const bevEmoji = emojiMap[newIntake.type] || "\u{1F964}";
    const actId = Math.random().toString(36).substring(2, 9);
    await (0, import_firestore.setDoc)((0, import_firestore.doc)(db, "groups", groupId, "activities", actId), {
      id: actId,
      type: "log",
      userId,
      userName: member.userName,
      content: `logged ${amount}ml of ${newIntake.type} ${bevEmoji}${notes ? ` ("${notes}")` : ""}`,
      timestamp
    });
    const fullGroup = await getCircleGroup(groupId);
    res.status(201).json({ group: fullGroup, intake: newIntake });
  } catch (error) {
    console.error("Add intake error:", error);
    res.status(500).json({ error: "Failed to log hydration item to cloud database." });
  }
});
app.delete("/api/groups/:id/intake/:intakeId", async (req, res) => {
  const { id: groupId, intakeId } = req.params;
  const { userId } = req.body;
  if (!userId) {
    res.status(400).json({ error: "Missing userId" });
    return;
  }
  try {
    const intakeDocRef = (0, import_firestore.doc)(db, "groups", groupId, "intakes", intakeId);
    const intakeSnap = await (0, import_firestore.getDoc)(intakeDocRef);
    if (!intakeSnap.exists()) {
      res.status(404).json({ error: "Intake log not found" });
      return;
    }
    const intake = intakeSnap.data();
    if (intake.userId !== userId) {
      res.status(403).json({ error: "Unauthorized to delete other members' logs" });
      return;
    }
    await (0, import_firestore.deleteDoc)(intakeDocRef);
    const actId = Math.random().toString(36).substring(2, 9);
    await (0, import_firestore.setDoc)((0, import_firestore.doc)(db, "groups", groupId, "activities", actId), {
      id: actId,
      type: "log",
      userId,
      userName: intake.userName,
      content: `removed a previous log of ${intake.amount}ml of ${intake.type}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    const fullGroup = await getCircleGroup(groupId);
    res.json({ success: true, group: fullGroup });
  } catch (error) {
    console.error("Delete intake error:", error);
    res.status(500).json({ error: "Failed to delete log entry." });
  }
});
app.post("/api/groups/:id/activity", async (req, res) => {
  const groupId = req.params.id;
  const { type, userId, targetUserId } = req.body;
  if (!type || !userId || !targetUserId) {
    res.status(400).json({ error: "Missing type, userId, or targetUserId" });
    return;
  }
  try {
    const senderDocRef = (0, import_firestore.doc)(db, "groups", groupId, "members", userId);
    const senderSnap = await (0, import_firestore.getDoc)(senderDocRef);
    const targetSnap = await (0, import_firestore.getDoc)((0, import_firestore.doc)(db, "groups", groupId, "members", targetUserId));
    if (!senderSnap.exists() || !targetSnap.exists()) {
      res.status(404).json({ error: "Sender or target user not found in this group" });
      return;
    }
    const sender = senderSnap.data();
    const target = targetSnap.data();
    const timestamp = (/* @__PURE__ */ new Date()).toISOString();
    const content = type === "cheer" ? `sent a high-five cheers to ${target.userName}! \u{1F389} "Keep hydrating!"` : `nudged ${target.userName} to drink some water! \u{1F4A6} "Stay fresh buddy!"`;
    const actId = Math.random().toString(36).substring(2, 9);
    await (0, import_firestore.setDoc)((0, import_firestore.doc)(db, "groups", groupId, "activities", actId), {
      id: actId,
      type,
      userId,
      userName: sender.userName,
      targetUserId,
      targetUserName: target.userName,
      content,
      timestamp
    });
    await (0, import_firestore.updateDoc)(senderDocRef, {
      lastActive: timestamp
    });
    const fullGroup = await getCircleGroup(groupId);
    res.status(201).json(fullGroup);
  } catch (error) {
    console.error("Activity send error:", error);
    res.status(500).json({ error: "Failed to dispatch activity interaction." });
  }
});
app.post("/api/ai/analyze-beverage", async (req, res) => {
  const { query: query2 } = req.body;
  if (!query2) {
    res.status(400).json({ error: "Missing query request body field" });
    return;
  }
  if (!ai) {
    res.status(503).json({
      error: "Gemini AI capability is not ready or configured. Please add your GEMINI_API_KEY in Settings > Secrets."
    });
    return;
  }
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `The user logged a beverage: "${query2}". Estimate the liquid portion in milliliters (ml) and output details. If you can't estimate, offer a fallback estimate (like 250ml) and explain clearly why.
Provide a logical hydration factor (e.g. 1.0 for plain water, 1.0 for herbal decaf tea, 0.85 for black coffee due to caffeine diuretic, 0.7 for sweet carbonated soda, 0.9 for soups/watermelon).`,
      config: {
        systemInstruction: "You are an intelligent hydration and nutrition analysis assistant. Your role is to parse descriptive beverage logs and provide estimated water volume in milliliters, beverage name, confidence level, hydration factor, and brief insights.",
        responseMimeType: "application/json",
        responseSchema: {
          type: import_genai.Type.OBJECT,
          properties: {
            amount: {
              type: import_genai.Type.INTEGER,
              description: "The estimated beverage volume strictly in milliliters (ml)."
            },
            beverageName: {
              type: import_genai.Type.STRING,
              description: "Standard name of the beverage identified (e.g., 'Herbal Green Tea', 'Watermelons', 'Espresso')."
            },
            confidence: {
              type: import_genai.Type.STRING,
              enum: ["high", "medium", "low"],
              description: "Level of confidence in estimated milliliters volume."
            },
            explanation: {
              type: import_genai.Type.STRING,
              description: "Brief (1 sentence) friendly explanation of how the volume was determined and quick advice (e.g. 'Caffeine in espresso counts, but keep drinking pure water!')."
            },
            hydrationFactor: {
              type: import_genai.Type.NUMBER,
              description: "How well this hydrates compared to pure water (0.0 to 1.0 scale)."
            }
          },
          required: ["amount", "beverageName", "confidence", "explanation", "hydrationFactor"]
        }
      }
    });
    const text = response.text;
    if (!text) {
      throw new Error("No response content from Gemini.");
    }
    const payload = JSON.parse(text.trim());
    res.json(payload);
  } catch (error) {
    console.error("Gemini AI API Error parsing drink context:", error);
    res.status(500).json({
      error: "Could not parse beverage with Gemini. Using manual hydration defaults.",
      details: error instanceof Error ? error.message : String(error)
    });
  }
});
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Water Tracker full-stack server running on http://0.0.0.0:${PORT}`);
  });
}
start();
//# sourceMappingURL=server.cjs.map
