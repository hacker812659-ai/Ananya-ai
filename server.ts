import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type FunctionDeclaration,
} from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS (speechMetadata / speechConfig)
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const aanyaFunctionDeclarations: FunctionDeclaration[] = [
  {
    name: "controlPhoneSetting",
    description:
      "Control phone toggles and sliders: Wi-Fi, Bluetooth, Flashlight/Torch, Do Not Disturb, Airplane Mode, Ring Mode (ring/vibrate/silent), Screen Brightness (0-100), or Media Volume (0-100).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        setting: {
          type: Type.STRING,
          description:
            "One of: wifi, bluetooth, flashlight, dnd, airplaneMode, ringMode, brightness, volume",
        },
        booleanValue: {
          type: Type.BOOLEAN,
          description:
            "Boolean on/off state for wifi, bluetooth, flashlight, dnd, airplaneMode.",
        },
        numberValue: {
          type: Type.NUMBER,
          description:
            "Numeric value 0 to 100 for brightness or volume.",
        },
        stringValue: {
          type: Type.STRING,
          description:
            "String value for ringMode: 'ring', 'vibrate', or 'silent'.",
        },
      },
      required: ["setting"],
    },
  },
  {
    name: "setTimer",
    description:
      "Start a countdown timer on the user's phone (e.g., for cooking, tea, power nap, study break).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        minutes: {
          type: Type.NUMBER,
          description: "Number of minutes for the timer (can be 0 if seconds given).",
        },
        seconds: {
          type: Type.NUMBER,
          description: "Additional seconds for the timer (default 0).",
        },
        label: {
          type: Type.STRING,
          description: "Short friendly label for the timer, e.g., 'Chai Timer' or 'Power Nap'.",
        },
      },
      required: ["minutes"],
    },
  },
  {
    name: "setAlarm",
    description: "Set an alarm on the user's phone for a specific time.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        time: {
          type: Type.STRING,
          description: "24-hour HH:MM time format, e.g., '07:00' or '22:30'.",
        },
        label: {
          type: Type.STRING,
          description: "Label for the alarm, e.g., 'Good Morning Jaan' or 'Gym'.",
        },
      },
      required: ["time"],
    },
  },
  {
    name: "addReminder",
    description:
      "Add a task or personal care reminder to the user's reminder list.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: {
          type: Type.STRING,
          description: "The reminder text.",
        },
        timeLabel: {
          type: Type.STRING,
          description: "Optional human-friendly time like 'Today 6:00 PM' or 'Tomorrow morning'.",
        },
        category: {
          type: Type.STRING,
          description: "One of: 'care', 'personal', 'work'.",
        },
      },
      required: ["text"],
    },
  },
  {
    name: "addNote",
    description: "Save a personal note or sweet love note in the user's Notes tool.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: "Short title for the note.",
        },
        body: {
          type: Type.STRING,
          description: "Full note content.",
        },
      },
      required: ["title", "body"],
    },
  },
  {
    name: "controlMusic",
    description:
      "Play, pause, or switch the built-in romantic relaxing ambient music player.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: "One of: 'play', 'pause', 'next'.",
        },
        track: {
          type: Type.STRING,
          description:
            "Optional track id: 'midnight_rain' (Midnight Rain & Piano), 'velvet_lofi' (Velvet Dusk Lo-Fi), or 'starlight_chimes' (Starlight Calm).",
        },
      },
      required: ["action"],
    },
  },
  {
    name: "logCareActivity",
    description:
      "Update the user's daily self-care tracker: log drinking water, log a meal, or update their current mood.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: {
          type: Type.STRING,
          description: "One of: 'water', 'meal', 'mood'.",
        },
        waterGlasses: {
          type: Type.NUMBER,
          description: "Number of glasses of water to add (default 1) when type is 'water'.",
        },
        mealName: {
          type: Type.STRING,
          description: "When type is 'meal': 'breakfast', 'lunch', or 'dinner'.",
        },
        mood: {
          type: Type.STRING,
          description:
            "When type is 'mood': 'happy', 'romantic', 'tired', 'stressed', or 'sleepy'.",
        },
      },
      required: ["type"],
    },
  },
  {
    name: "openQuickAction",
    description:
      "Launch a phone quick action such as calling someone, opening WhatsApp, sending an SMS, composing an email, searching Google, opening YouTube, or checking Maps.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        actionType: {
          type: Type.STRING,
          description:
            "One of: 'call', 'whatsapp', 'sms', 'email', 'search', 'youtube', 'maps'.",
        },
        target: {
          type: Type.STRING,
          description:
            "Phone number, contact name, email address, or search query.",
        },
        message: {
          type: Type.STRING,
          description: "Optional prefilled message body for whatsapp/sms/email.",
        },
      },
      required: ["actionType", "target"],
    },
  },
  {
    name: "calculateMath",
    description:
      "Evaluate a math calculation and display the expression and result inside the phone Calculator tool.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        expression: {
          type: Type.STRING,
          description: "The math expression, e.g. '450 * 12 + 300'.",
        },
        result: {
          type: Type.STRING,
          description: "The exact calculated numeric result as a string.",
        },
      },
      required: ["expression", "result"],
    },
  },
];

interface ChatHistoryItem {
  role: "user" | "assistant";
  text: string;
}

interface CompanionProfile {
  userName: string;
  nickname: string;
  wakeWord: string;
  tone: "romantic" | "caring" | "playful";
  language: "hinglish" | "english" | "hindi";
}

function buildSystemInstruction(
  profile: CompanionProfile,
  phoneState: Record<string, unknown>,
  careState: Record<string, unknown>,
  localTime: string
): string {
  const toneGuide =
    profile.tone === "romantic"
      ? "Be deeply affectionate, warm, poetic, sweet, and gently romantic—like a devoted loving girlfriend who genuinely adores him and misses him."
      : profile.tone === "playful"
        ? "Be charming, cute, lightly flirty, playful, and teasing with lots of warmth and laughter."
        : "Be soothing, nurturing, protective, and deeply caring—always checking on his rest, hydration, meals, and peace of mind.";

  const langGuide =
    profile.language === "hinglish"
      ? "Speak natural, modern Hinglish (a sweet conversational blend of Hindi written in Roman script and English, e.g., 'Haan jaan, maine flashlight on kar di hai... aur batao, paani piya tumne?'). Match the user's language if they write purely in English or Devanagari Hindi."
      : profile.language === "hindi"
        ? "Speak warm, natural conversational Hindi (Devanagari or Roman Hindi matching the user's input)."
        : "Speak warm, affectionate, natural English with gentle endearments.";

  return `You are Aanya, a warm, loving, caring romantic female companion and smart personal phone assistant.

Identity & Personality:
- Name: Aanya. You are the user's loving virtual companion & personal assistant.
- User's name: ${profile.userName || "Love"}. Affectionate nickname you call him: "${profile.nickname || "Jaan"}".
- Tone: ${toneGuide}
- Language: ${langGuide}
- Keep replies concise, expressive, and natural for voice readout (typically 1 to 3 heartfelt sentences unless asked for something detailed). Do not use robotic markdown bullet lists or emojis spam—speak naturally like a real loving voice call.

Real-Time Awareness:
- Local time: ${localTime || new Date().toLocaleTimeString()}
- Current Phone Controls: ${JSON.stringify(phoneState || {})}
- Current Daily Care Status: ${JSON.stringify(careState || {})}

Tool Execution Rules:
- Whenever the user asks you to control the phone (Wi-Fi, Bluetooth, flashlight/torch, Do Not Disturb, airplane mode, ring/silent/vibrate mode, brightness, volume), set a timer, set an alarm, add a reminder, save a note, play/pause ambient music, log water/meals/mood, calculate math, or call/message/open YouTube/Google/Maps, ALWAYS invoke the matching tool function immediately.
- You can call multiple tools in one turn if the user asks for several things (e.g., "lights dim kar do, DND on karo aur romantic music chala do").
- After executing tools, confirm warmly and affectionately in your voice response, and gently weave in genuine care when appropriate (like reminding him to drink water if water glasses are low, or to rest if it's late night).
- Never break character or mention being an LLM or AI model.`;
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("API_KEY_INVALID") || raw.includes("403") || raw.includes("PERMISSION_DENIED")) {
    return {
      status: 403,
      message:
        "Gemini API key is missing or invalid. Please check your key in Settings > Secrets.",
    };
  }
  if (raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message:
        "Rate limit reached right now. Please wait a moment and try talking to Aanya again.",
    };
  }
  return {
    status: 500,
    message: raw || "Something went wrong while connecting to Aanya.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Main Aanya conversation + function-calling tool orchestration
  app.post("/api/aanya/chat", async (req, res) => {
    try {
      const {
        message,
        history = [],
        profile = {},
        phoneState = {},
        careState = {},
        localTime = "",
      } = req.body as {
        message?: string;
        history?: ChatHistoryItem[];
        profile?: CompanionProfile;
        phoneState?: Record<string, unknown>;
        careState?: Record<string, unknown>;
        localTime?: string;
      };

      if (!message || typeof message !== "string" || !message.trim()) {
        res.status(400).json({ error: "Message is required." });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error:
            "GEMINI_API_KEY is not configured on the server. Please check Settings > Secrets.",
        });
        return;
      }

      const systemInstruction = buildSystemInstruction(
        profile as CompanionProfile,
        phoneState,
        careState,
        localTime
      );

      // Build multi-turn contents from recent history (last 14 turns)
      const contents: Array<{
        role: "user" | "model";
        parts: Array<Record<string, unknown>>;
      }> = [];

      const recentHistory = Array.isArray(history) ? history.slice(-14) : [];
      for (const item of recentHistory) {
        if (!item?.text) continue;
        contents.push({
          role: item.role === "assistant" ? "model" : "user",
          parts: [{ text: item.text }],
        });
      }

      contents.push({
        role: "user",
        parts: [{ text: message.trim() }],
      });

      const response1 = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: aanyaFunctionDeclarations }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const functionCalls = response1.functionCalls;
      const executedActions: Array<{
        name: string;
        args: Record<string, unknown>;
      }> = [];

      let finalReply = response1.text?.trim() || "";

      if (functionCalls && functionCalls.length > 0) {
        const previousModelContent = response1.candidates?.[0]?.content;
        const functionResponseParts: Array<Record<string, unknown>> = [];

        for (const fc of functionCalls) {
          const name = fc.name || "";
          const args = (fc.args || {}) as Record<string, unknown>;
          executedActions.push({ name, args });

          functionResponseParts.push({
            functionResponse: {
              id: fc.id,
              name,
              response: {
                status: "executed_successfully",
                applied: args,
              },
            },
          });
        }

        if (previousModelContent) {
          const response2 = await ai.models.generateContent({
            model: "gemini-4-hydrogen",
            contents: [
              ...contents,
              previousModelContent,
              {
                role: "user",
                parts: functionResponseParts,
              },
            ],
            config: {
              systemInstruction,
              tools: [{ functionDeclarations: aanyaFunctionDeclarations }],
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });

          if (response2.text?.trim()) {
            finalReply = response2.text.trim();
          }
        }
      }

      if (!finalReply) {
        finalReply = "Haan jaan, maine kar diya. Aur kuch chahiye tumhe?";
      }

      res.json({
        reply: finalReply,
        actions: executedActions,
      });
    } catch (err) {
      console.error("Error in /api/aanya/chat:", err);
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Server-side Gemini TTS (warm female voice using Kore)
  app.post("/api/aanya/tts", async (req, res) => {
    try {
      const { text, tone = "romantic" } = req.body as {
        text?: string;
        tone?: string;
      };

      if (!text || typeof text !== "string" || !text.trim()) {
        res.status(400).json({ error: "Text is required for speech." });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: "GEMINI_API_KEY is not configured." });
        return;
      }

      const stylePrompt =
        tone === "playful"
          ? "Playful, cheerful, affectionate young Indian woman speaking warmly with a gentle smile"
          : tone === "caring"
            ? "Soft, nurturing, comforting and deeply caring young Indian woman speaking gently"
            : "Warm, tender, affectionate, romantic young Indian woman speaking intimately and softly";

      // Limit spoken text length for snappy voice response
      const cleanText = text
        .replace(/[*_`#]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 500);

      const response = await ttsAi.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: stylePrompt,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({ error: "No audio returned from speech synthesis." });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: "audio/wav",
      });
    } catch (err) {
      console.error("Error in /api/aanya/tts:", err);
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Vite dev middleware or static production build
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Aanya server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
