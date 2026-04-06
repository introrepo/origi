import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, serverTimestamp } from "firebase/firestore";

const firebaseConfig = JSON.parse(fs.readFileSync(path.join(process.cwd(), "firebase-applet-config.json"), "utf8"));

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize Firebase for the server
  const firebaseApp = initializeApp(firebaseConfig);
  const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // CORS Middleware for external requests
  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
    
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });

  // API endpoint to receive external requests
  app.all("/api/receive", async (req, res) => {
    try {
      const requestData = {
        method: req.method,
        headers: req.headers,
        body: typeof req.body === 'object' ? JSON.stringify(req.body) : String(req.body),
        origin: req.get('origin') || 'unknown',
        timestamp: serverTimestamp(),
      };

      await addDoc(collection(db, "requests"), requestData);

      res.status(200).json({
        status: "success",
        message: "Request received and stored",
        received: {
          method: req.method,
          origin: requestData.origin
        }
      });
    } catch (error) {
      console.error("Error storing request:", error);
      res.status(500).json({ status: "error", message: "Failed to store request" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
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
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
