import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { CircleGroup, WaterIntake, CircleActivity } from "./src/types.js";

import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  getDocFromServer,
  collection, 
  getDocs, 
  updateDoc, 
  deleteDoc,
  query,
  where
} from "firebase/firestore";


dotenv.config();

// Ensure public assets folder exists and contains our copy-forward PWA logos at startup
const srcIconPath = path.join(process.cwd(), "src", "assets", "images", "h2o_logo_icon_1779821227082.png");
const publicDirPath = path.join(process.cwd(), "public");

if (!fs.existsSync(publicDirPath)) {
  fs.mkdirSync(publicDirPath, { recursive: true });
}

if (fs.existsSync(srcIconPath)) {
  try {
    fs.copyFileSync(srcIconPath, path.join(publicDirPath, "icon-192.png"));
    fs.copyFileSync(srcIconPath, path.join(publicDirPath, "icon-512.png"));
    console.log("Successfully copied PWA app launcher icons into static public folders.");
  } catch (err) {
    console.error("Failed copying static PWA launcher icons:", err);
  }
} else {
  console.warn("Source PWA icon not found at: ", srcIconPath);
}

const app = express();
const PORT = 3000;

app.use(express.json());

// Set Cache-Control headers to disable browser and proxy caching on all requests
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  next();
});

// Initialize Gemini Client safely
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  try {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    console.log("Gemini API initialized successfully.");
  } catch (error) {
    console.error("Failed to initialize Gemini API:", error);
  }
} else {
  console.warn("GEMINI_API_KEY not found in environment variables. AI features will be unavailable.");
}

// Initialize Firebase on Node backend using Web config parameters
const firebaseConfigPath = path.join(process.cwd(), "firebase-applet-config.json");
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, "utf-8"));
const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

// Validate Connection to Firestore on boot
async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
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

// Error Info interface & Handler conforming to Firebase integration rules
interface FirestoreErrorInfo {
  error: string;
  operationType: string;
  path: string | null;
  authInfo: {
    userId: string;
  };
}

function handleFirestoreError(error: unknown, operationType: string, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: "system-server"
    },
    operationType,
    path
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Function to fetch the entire CircleGroup payload from separate Firestore collections
async function getCircleGroup(groupId: string): Promise<CircleGroup | null> {
  try {
    const groupDocRef = doc(db, "groups", groupId);
    const groupDocSnap = await getDoc(groupDocRef);
    if (!groupDocSnap.exists()) {
      return null;
    }
    const groupData = groupDocSnap.data();

    // Fetch members subcollection
    const membersMap: { [userId: string]: any } = {};
    const membersColRef = collection(db, "groups", groupId, "members");
    const membersSnap = await getDocs(membersColRef);
    membersSnap.forEach((docSnap) => {
      membersMap[docSnap.id] = docSnap.data();
    });

    // Fetch intakes subcollection
    const intakesList: any[] = [];
    const intakesColRef = collection(db, "groups", groupId, "intakes");
    const intakesSnap = await getDocs(intakesColRef);
    intakesSnap.forEach((docSnap) => {
      intakesList.push(docSnap.data());
    });
    // Sort intakes ascending by timestamp (oldest first)
    intakesList.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    // Fetch activities subcollection
    const activitiesList: any[] = [];
    const activitiesColRef = collection(db, "groups", groupId, "activities");
    const activitiesSnap = await getDocs(activitiesColRef);
    activitiesSnap.forEach((docSnap) => {
      activitiesList.push(docSnap.data());
    });
    // Sort activities descending by timestamp
    activitiesList.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const group: CircleGroup = {
      id: groupId,
      name: groupData.name || "Untitled Circle",
      inviteCode: groupData.inviteCode || "",
      createdAt: groupData.createdAt || new Date().toISOString(),
      members: membersMap as any,
      intakes: intakesList as any[],
      activities: activitiesList as any[]
    };

    return group;
  } catch (error) {
    console.error("Error retrieving circle details:", error);
    return null;
  }
}

// Generate short code e.g. "DRINK-7890" or "WTR-4321"
function generateInviteCode() {
  const letters = "WTR";
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${letters}-${num}`;
}

// API Routes

// Create a new Circle
app.post("/api/groups", async (req, res) => {
  const { name, creatorName, creatorId, dailyTarget } = req.body;
  if (!name || !creatorName || !creatorId) {
    res.status(400).json({ error: "Missing required fields: name, creatorName, creatorId" });
    return;
  }

  const groupId = Math.random().toString(36).substring(2, 9);
  const inviteCode = generateInviteCode();
  const createdAt = new Date().toISOString();

  try {
    // Write group doc
    await setDoc(doc(db, "groups", groupId), {
      id: groupId,
      name,
      inviteCode,
      createdAt
    });

    // Write member doc
    await setDoc(doc(db, "groups", groupId, "members", creatorId), {
      userId: creatorId,
      userName: creatorName,
      dailyTarget: Number(dailyTarget) || 2000,
      currentIntake: 0,
      streakDays: 1,
      lastActive: createdAt
    });

    // Write activity doc
    const actId = Math.random().toString(36).substring(2, 9);
    await setDoc(doc(db, "groups", groupId, "activities", actId), {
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

// Join Group by Code
app.post("/api/groups/join", async (req, res) => {
  const { inviteCode, userId, userName, dailyTarget } = req.body;
  if (!inviteCode || !userId || !userName) {
    res.status(400).json({ error: "Missing inviteCode, userId, or userName" });
    return;
  }

  const searchCode = inviteCode.trim().toUpperCase();

  try {
    const groupsColRef = collection(db, "groups");
    const q = query(groupsColRef, where("inviteCode", "==", searchCode));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      res.status(404).json({ error: "Circle not found. Check the invite code." });
      return;
    }

    const groupDoc = querySnapshot.docs[0];
    const groupId = groupDoc.id;

    // Check if member already exists
    const memberDocRef = doc(db, "groups", groupId, "members", userId);
    const memberSnap = await getDoc(memberDocRef);

    const timestamp = new Date().toISOString();

    if (!memberSnap.exists()) {
      await setDoc(memberDocRef, {
        userId,
        userName,
        dailyTarget: Number(dailyTarget) || 2000,
        currentIntake: 0,
        streakDays: 1,
        lastActive: timestamp
      });

      const actId = Math.random().toString(36).substring(2, 9);
      await setDoc(doc(db, "groups", groupId, "activities", actId), {
        id: actId,
        type: "join",
        userId,
        userName,
        content: "joined the hydration circle!",
        timestamp
      });
    } else {
      await updateDoc(memberDocRef, {
        userName,
        dailyTarget: Number(dailyTarget) || 2000,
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

// Get a Specific Group details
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

// Add Water Intake
app.post("/api/groups/:id/intake", async (req, res) => {
  const groupId = req.params.id;
  const { userId, amount, type, notes } = req.body;

  if (!userId || !amount) {
    res.status(400).json({ error: "Missing userId or amount" });
    return;
  }

  try {
    const memberDocRef = doc(db, "groups", groupId, "members", userId);
    const memberDocSnap = await getDoc(memberDocRef);
    if (!memberDocSnap.exists()) {
      res.status(403).json({ error: "User is not a member of this Circle" });
      return;
    }

    const member = memberDocSnap.data();
    const intakeId = Math.random().toString(36).substring(2, 9);
    const timestamp = new Date().toISOString();

    const newIntake: WaterIntake = {
      id: intakeId,
      userId,
      userName: member.userName,
      amount: Number(amount),
      type: type || "water",
      timestamp,
      notes: notes || ""
    };

    // Store intake and update last active timestamp
    await setDoc(doc(db, "groups", groupId, "intakes", intakeId), newIntake);
    await updateDoc(memberDocRef, {
      lastActive: timestamp
    });

    const emojiMap: { [key: string]: string } = {
      water: "💧",
      tea: "🍵",
      coffee: "☕",
      soda: "🥤",
      juice: "🧃",
      custom: "🍹"
    };
    const bevEmoji = emojiMap[newIntake.type] || "🥤";

    const actId = Math.random().toString(36).substring(2, 9);
    await setDoc(doc(db, "groups", groupId, "activities", actId), {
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

// Delete Water Intake (Undo option)
app.delete("/api/groups/:id/intake/:intakeId", async (req, res) => {
  const { id: groupId, intakeId } = req.params;
  const { userId } = req.body;

  if (!userId) {
    res.status(400).json({ error: "Missing userId" });
    return;
  }

  try {
    const intakeDocRef = doc(db, "groups", groupId, "intakes", intakeId);
    const intakeSnap = await getDoc(intakeDocRef);
    if (!intakeSnap.exists()) {
      res.status(404).json({ error: "Intake log not found" });
      return;
    }

    const intake = intakeSnap.data();
    if (intake.userId !== userId) {
      res.status(403).json({ error: "Unauthorized to delete other members' logs" });
      return;
    }

    // Delete intake doc
    await deleteDoc(intakeDocRef);

    // Save removal activity log
    const actId = Math.random().toString(36).substring(2, 9);
    await setDoc(doc(db, "groups", groupId, "activities", actId), {
      id: actId,
      type: "log",
      userId,
      userName: intake.userName,
      content: `removed a previous log of ${intake.amount}ml of ${intake.type}`,
      timestamp: new Date().toISOString()
    });

    const fullGroup = await getCircleGroup(groupId);
    res.json({ success: true, group: fullGroup });
  } catch (error) {
    console.error("Delete intake error:", error);
    res.status(500).json({ error: "Failed to delete log entry." });
  }
});

// React Cheer / Nudge Activity
app.post("/api/groups/:id/activity", async (req, res) => {
  const groupId = req.params.id;
  const { type, userId, targetUserId } = req.body;

  if (!type || !userId || !targetUserId) {
    res.status(400).json({ error: "Missing type, userId, or targetUserId" });
    return;
  }

  try {
    const senderDocRef = doc(db, "groups", groupId, "members", userId);
    const senderSnap = await getDoc(senderDocRef);
    const targetSnap = await getDoc(doc(db, "groups", groupId, "members", targetUserId));

    if (!senderSnap.exists() || !targetSnap.exists()) {
      res.status(404).json({ error: "Sender or target user not found in this group" });
      return;
    }

    const sender = senderSnap.data();
    const target = targetSnap.data();
    const timestamp = new Date().toISOString();

    const content = type === "cheer"
      ? `sent a high-five cheers to ${target.userName}! 🎉 "Keep hydrating!"`
      : `nudged ${target.userName} to drink some water! 💦 "Stay fresh buddy!"`;

    const actId = Math.random().toString(36).substring(2, 9);
    await setDoc(doc(db, "groups", groupId, "activities", actId), {
      id: actId,
      type,
      userId,
      userName: sender.userName,
      targetUserId,
      targetUserName: target.userName,
      content,
      timestamp
    });

    await updateDoc(senderDocRef, {
      lastActive: timestamp
    });

    const fullGroup = await getCircleGroup(groupId);
    res.status(201).json(fullGroup);
  } catch (error) {
    console.error("Activity send error:", error);
    res.status(500).json({ error: "Failed to dispatch activity interaction." });
  }
});

// Gemini AI Helper Route
app.post("/api/ai/analyze-beverage", async (req, res) => {
  const { query } = req.body;
  if (!query) {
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
      contents: `The user logged a beverage: "${query}". Estimate the liquid portion in milliliters (ml) and output details. If you can't estimate, offer a fallback estimate (like 250ml) and explain clearly why.
Provide a logical hydration factor (e.g. 1.0 for plain water, 1.0 for herbal decaf tea, 0.85 for black coffee due to caffeine diuretic, 0.7 for sweet carbonated soda, 0.9 for soups/watermelon).`,
      config: {
        systemInstruction: "You are an intelligent hydration and nutrition analysis assistant. Your role is to parse descriptive beverage logs and provide estimated water volume in milliliters, beverage name, confidence level, hydration factor, and brief insights.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            amount: {
              type: Type.INTEGER,
              description: "The estimated beverage volume strictly in milliliters (ml)."
            },
            beverageName: {
              type: Type.STRING,
              description: "Standard name of the beverage identified (e.g., 'Herbal Green Tea', 'Watermelons', 'Espresso')."
            },
            confidence: {
              type: Type.STRING,
              enum: ["high", "medium", "low"],
              description: "Level of confidence in estimated milliliters volume."
            },
            explanation: {
              type: Type.STRING,
              description: "Brief (1 sentence) friendly explanation of how the volume was determined and quick advice (e.g. 'Caffeine in espresso counts, but keep drinking pure water!')."
            },
            hydrationFactor: {
              type: Type.NUMBER,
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

// Vite middleware for development
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Water Tracker full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

start();
