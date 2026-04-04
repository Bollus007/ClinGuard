import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import axios from "axios";
import admin from "firebase-admin";
import fs from "fs";
import crypto from "crypto";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin
const firebaseConfigPath = path.join(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8'));

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.applicationDefault(), // This works in Cloud Run
    projectId: firebaseConfig.projectId,
  });
}

const db = admin.firestore();

// Initialize Paystack
const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY || "";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for Paystack Webhook
  app.post("/api/payments/webhook", async (req, res) => {
    const hash = crypto.createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET || "").update(JSON.stringify(req.body)).digest('hex');
    
    if (hash !== req.headers['x-paystack-signature']) {
      return res.status(400).send('Invalid signature');
    }

    const event = req.body;

    if (event.event === "charge.success") {
      const userId = event.data.metadata.userId;

      if (userId) {
        await db.collection("users").doc(userId).update({
          subscriptionStatus: "premium",
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        console.log(`User ${userId} upgraded to premium via Paystack`);
      }
    }

    res.json({ received: true });
  });

  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Create Paystack Checkout Session
  app.post("/api/payments/create-checkout-session", async (req, res) => {
    const { userId, email, plan = 'monthly' } = req.body;

    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    try {
      // ₦3,500/mo or ₦35,000/yr in kobo
      const amount = plan === 'yearly' ? 35000 * 100 : 3500 * 100; 
      
      const response = await axios.post(
        "https://api.paystack.co/transaction/initialize",
        {
          email,
          amount,
          callback_url: process.env.PAYSTACK_SUCCESS_URL || `${process.env.APP_URL}/dashboard?payment=success`,
          metadata: {
            userId,
            plan,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.data.status) {
        res.json({ id: response.data.data.reference, url: response.data.data.authorization_url });
      } else {
        throw new Error(response.data.message);
      }
    } catch (error: any) {
      console.error("Paystack Error:", error.response?.data || error.message);
      res.status(500).json({ error: error.response?.data?.message || error.message });
    }
  });

  // Drug Interaction Checker Proxy/Logic
  app.post("/api/drugs/check-interactions", async (req, res) => {
    const { drugNames } = req.body; // Array of drug names

    if (!drugNames || !Array.isArray(drugNames) || drugNames.length < 2) {
      return res.status(400).json({ error: "At least two drug names are required" });
    }

    try {
      // In a real app, we would query an interaction database or API.
      // OpenFDA doesn't have a direct interaction API, so we'd have to parse labels.
      // For this demo, we'll simulate a check by looking for keywords in labels.
      
      const interactions = [];
      
      // Mocking interaction results for demo purposes
      // In production, you'd use a service like DrugBank or similar.
      const mockInteractions = [
        { drugs: ["Aspirin", "Warfarin"], severity: "Severe", description: "Increased risk of bleeding." },
        { drugs: ["Sildenafil", "Nitroglycerin"], severity: "Severe", description: "Potentially fatal drop in blood pressure." },
        { drugs: ["Amoxicillin", "Methotrexate"], severity: "Moderate", description: "Amoxicillin may increase Methotrexate levels." }
      ];

      for (const interaction of mockInteractions) {
        const match = interaction.drugs.every(d => 
          drugNames.some(dn => dn.toLowerCase().includes(d.toLowerCase()))
        );
        if (match) {
          interactions.push(interaction);
        }
      }

      res.json({ interactions });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Fluid Insight Calculation Engine
  app.post("/api/fluid/calculate", (req, res) => {
    const { weight, condition, species, dehydrationLevel } = req.body;

    if (!weight || !condition) {
      return res.status(400).json({ error: "Weight and condition are required" });
    }

    // Basic rule-based logic as per PRD
    // Maintenance: 60ml/kg/day for dogs, 45ml/kg/day for cats (simplified)
    // Dehydration: weight * %dehydration * 10 (ml)
    
    let maintenanceRate = 60; // default
    if (species === "cat") maintenanceRate = 45;
    if (species === "human") maintenanceRate = 35; // simplified adult human

    const maintenance = weight * maintenanceRate;
    const dehydration = weight * (dehydrationLevel || 0) * 10;
    const total24h = maintenance + dehydration;

    res.json({
      maintenance,
      dehydration,
      total24h,
      ratePerHour: total24h / 24,
      recommendedFluid: "Lactated Ringer's Solution",
      guide: "Administer 1/4 of total volume over the first 4 hours if shock is present."
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
