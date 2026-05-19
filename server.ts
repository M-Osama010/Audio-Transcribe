import express from "express";
import path from "path";
import multer from "multer";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";
import fs from "fs";

// Initialize Gemini
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

const app = express();
const PORT = 3000;

// Configure Multer for file uploads
const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB limit
});

app.use(express.json());

// API Routes
app.post("/api/transcribe", upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const { path: filePath, mimetype } = req.file;
    const fileData = fs.readFileSync(filePath);
    const base64Data = fileData.toString('base64');

    // Use gemini-3-flash-preview for fast transcription and analysis
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimetype
          }
        },
        {
          text: `Please provide a verbatim transcription of this audio/video. 
          Then, provide a structured summary including:
          1. Key Talking Points
          2. Action Items
          3. Sentiment Analysis
          
          Format the output as follows:
          TRANSCRIPT_START
          [Transcription here]
          TRANSCRIPT_END
          SUMMARY_START
          [Summary here]
          SUMMARY_END`
        }
      ]
    });

    // Cleanup uploaded file
    fs.unlinkSync(filePath);

    const resultText = response.text || "";
    
    // Parse the structured response
    const transcript = resultText.match(/TRANSCRIPT_START([\s\S]*?)TRANSCRIPT_END/)?.[1]?.trim() || "Transcript not found.";
    const summary = resultText.match(/SUMMARY_START([\s\S]*?)SUMMARY_END/)?.[1]?.trim() || "Summary not found.";

    res.json({ transcript, summary, raw: resultText });
  } catch (error: any) {
    console.error("Transcription error:", error);
    res.status(500).json({ error: error.message || "Failed to process file" });
  }
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message, transcript } = req.body;
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          text: `Context (Transcript): ${transcript}\n\nUser Question: ${message}\n\nPlease answer the question based strictly on the provided transcript.`
        }
      ]
    });

    res.json({ response: response.text });
  } catch (error: any) {
    console.error("Chat error:", error);
    res.status(500).json({ error: error.message || "Failed to chat" });
  }
});

// Vite middleware for development
async function startServer() {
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
