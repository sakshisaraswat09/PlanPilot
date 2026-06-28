import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

let aiClient: GoogleGenAI | null = null;

function getGoogleGenAI(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for body parsing
  app.use(express.json());

  // API HEALTH CHECK
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // ENDPOINT: Extract task from speech
  app.post("/api/gemini/extract-task", async (req, res) => {
    try {
      const { text, currentDateTime } = req.body;
      if (!text) {
        return res.status(400).json({ error: "Text is required" });
      }

      const ai = getGoogleGenAI();
      const prompt = `Analyze the spoken text to extract task details.
Reference current date/time: ${currentDateTime || new Date().toISOString()}

Text: "${text}"

Extract the following properties:
- title: The name of the task.
- deadline: The target deadline date and time formatted exactly as 'YYYY-MM-DDTHH:mm'. Convert relative terms like "tomorrow", "tonight", "next Monday at 2pm" using the reference current date/time.
- durationHours: The duration/effort in hours (e.g. 1.5, 2, 4).
- priority: Must be one of 'High', 'Medium', 'Low'.

CRITICAL: Return null for any property that is NOT explicitly or implicitly mentioned in the text. Do NOT fabricate or default any values.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              deadline: { type: Type.STRING },
              durationHours: { type: Type.NUMBER },
              priority: { type: Type.STRING }
            }
          }
        }
      });

      if (response.text) {
        return res.json(JSON.parse(response.text));
      }
      throw new Error("Empty response from Gemini");
    } catch (error: any) {
      console.error("Error in extract-task endpoint:", error);
      res.status(500).json({ error: error.message || "Failed to parse speech with Gemini" });
    }
  });

  // ENDPOINT: Adaptive Reschedule
  app.post("/api/gemini/adaptive-reschedule", async (req, res) => {
    try {
      const { user, tasks } = req.body;
      if (!user || !tasks) {
        return res.status(400).json({ error: "User and Tasks are required" });
      }

      const ai = getGoogleGenAI();
      const nowStr = new Date().toISOString();
      const prompt = `
        You are PlanPilot's Smart Recovery Engine, powered by Gemini.
        The user is facing a resource/planning deficit where remaining task effort exceeds available work hours before deadlines.
        
        User Context:
        - Available hours per day: ${user.dailyWorkHours}
        - Preferred working period: ${user.preferredWorkPeriod}
        - Current Time: ${nowStr}
        
        Current Tasks backlog:
        ${JSON.stringify(tasks.map((t: any) => ({
          id: t.id,
          title: t.title,
          description: t.description,
          deadline: t.deadline,
          durationHours: t.durationHours,
          priority: t.priority,
          status: t.status
        })))}
        
        Your job is to execute Smart Recovery:
        1. Redistribute remaining work. You can:
           - Compress the estimated effort (durationHours) of tasks slightly (within realistic limits, e.g. reducing a 4h task to 3h by narrowing scope, never to 0).
           - Recommend shifting deadlines outward for Low or Medium priority tasks to resolve the bottleneck.
           - Split large tasks into smaller focus milestones if appropriate.
           - Adjust priorities ('High', 'Medium', 'Low') or statuses ('Pending', 'In Progress', 'Overdue').
        2. Generate a clear, highly empathetic, human-readable explanation explaining exactly WHY the schedule was changed, which tasks were compressed/shifted, and how it secures their deadlines.
        3. Return structured log steps detailing each key recovery action.
        
        Do NOT change any task 'id' fields. Keep them identical.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recoveredTasks: {
                type: Type.ARRAY,
                description: "The list of tasks after applying Smart Recovery load adjustments. Maintain original task IDs.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    deadline: { type: Type.STRING, description: "ISO 8601 string of the adjusted deadline" },
                    durationHours: { type: Type.NUMBER },
                    priority: { type: Type.STRING, description: "'High', 'Medium', or 'Low'" },
                    status: { type: Type.STRING, description: "'Pending', 'In Progress', 'Completed', or 'Overdue'" },
                    tags: { type: Type.ARRAY, items: { type: Type.STRING } }
                  },
                  required: ["id", "title", "deadline", "durationHours", "priority", "status"]
                }
              },
              explanation: {
                type: Type.STRING,
                description: "An encouraging, clear, human-readable explanation of the recovery actions taken (e.g., shifts, compressions)."
              },
              recoverySteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Step-by-step logs of adjustments made."
              }
            },
            required: ["recoveredTasks", "explanation", "recoverySteps"]
          }
        }
      });

      if (response.text) {
        return res.json(JSON.parse(response.text));
      }
      throw new Error("Empty response from Gemini");
    } catch (error: any) {
      console.error("Error in adaptive-reschedule endpoint:", error);
      res.status(500).json({ error: error.message || "Failed to reschedule with Gemini" });
    }
  });

  // ENDPOINT: Generate Productivity Insights
  app.post("/api/gemini/insights", async (req, res) => {
    try {
      const { tasks } = req.body;
      if (!tasks) {
        return res.status(400).json({ error: "Tasks are required" });
      }

      const ai = getGoogleGenAI();
      const prompt = `
        Analyze the following user task backlog and return exactly 3 actionable, highly specific productivity insights.
        Backlog: ${JSON.stringify(tasks)}
        Return them in simple bullet points without prefix numbers, just plain sentences.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      if (response.text) {
        const lines = response.text
          .split("\n")
          .map(line => line.replace(/^[*\-\d.\s]+/, "").trim())
          .filter(line => line.length > 0)
          .slice(0, 3);
        return res.json({ insights: lines });
      }
      throw new Error("Empty response from Gemini");
    } catch (error: any) {
      console.error("Error in insights endpoint:", error);
      res.status(500).json({ error: error.message || "Failed to generate insights" });
    }
  });

  // ENDPOINT: Daily brief (time of day companion)
  app.post("/api/gemini/daily-brief", async (req, res) => {
    try {
      const { user, sessions, taskCount, totalHours, deadlinesTomorrow, onTrack, highestRiskTask, timeOfDay = "morning" } = req.body;
      const ai = getGoogleGenAI();
      
      let greetingExample = "Good Morning Name! 👋";
      if (timeOfDay === "afternoon") greetingExample = "Good Afternoon Name! 👋";
      else if (timeOfDay === "evening") greetingExample = "Good Evening Name! 👋";
      else if (timeOfDay === "night") greetingExample = "Good Night Name! 👋";

      const prompt = `
        You are PlanPilot AI companion. Generate a JSON dynamic time-of-day brief for the user.
        The user's local time of day is currently: ${timeOfDay}. Adjust your tone and greeting accordingly!
        User: ${user?.name}, daily capacity: ${user?.dailyWorkHours}h
        Today's sessions: ${JSON.stringify(sessions || [])}
        Active tasks: ${taskCount}, total hours today: ${totalHours}, deadlines tomorrow: ${deadlinesTomorrow}
        On track: ${onTrack}, highest risk task: ${highestRiskTask || 'none'}
        
        Return JSON format exactly: { "greeting": "${greetingExample}", "sessionLines": ["2h Task A", "1h Task B"], "statusLine": "You're on track.", "recommendation": "Start with X because..." }
        Keep recommendation under 120 chars. Be warm, empathetic, and specific.
      `;
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: { responseMimeType: "application/json" },
      });
      if (response.text) return res.json(JSON.parse(response.text));
      throw new Error("Empty response");
    } catch (error: any) {
      console.error("Error in daily-brief:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // ENDPOINT: AI proactive notifications
  app.post("/api/gemini/ai-notifications", async (req, res) => {
    try {
      const { user, tasks, todaySessions, risk } = req.body;
      const ai = getGoogleGenAI();
      const prompt = `
        Generate 1-3 proactive AI notifications (NOT generic reminders). Examples:
        - "⚠ You're likely to miss X. I found a 2-hour slot this afternoon."
        - "🎯 You're ahead of schedule. Finish today in one session."
        - "🚨 You skipped yesterday's session. I've replanned your week."
        User capacity: ${user?.dailyWorkHours}h/day. Risk: ${JSON.stringify(risk)}
        Tasks: ${JSON.stringify(tasks)}. Today sessions: ${JSON.stringify(todaySessions)}
        Return JSON: { "notifications": [{ "emoji": "⚠️", "title": "...", "message": "...", "type": "warning|success|alert|info" }] }
        Max 3 notifications. Be specific with task names and hours.
      `;
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: { responseMimeType: "application/json" },
      });
      if (response.text) return res.json(JSON.parse(response.text));
      throw new Error("Empty response");
    } catch (error: any) {
      console.error("Error in ai-notifications:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // ENDPOINT: Why this plan?
  app.post("/api/gemini/why-this-plan", async (req, res) => {
    try {
      const { user, tasks, sessions } = req.body;
      const ai = getGoogleGenAI();
      const prompt = `
        Explain in 2-3 sentences WHY this schedule was built. User focus: ${user?.preferredWorkPeriod}, ${user?.dailyWorkHours}h/day.
        Tasks: ${JSON.stringify(tasks)}. Sessions: ${JSON.stringify(sessions)}
        Mention deadline urgency, priority, and session splitting. Do NOT mention compressing effort.
        Return JSON: { "explanation": "..." }
      `;
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: { responseMimeType: "application/json" },
      });
      if (response.text) return res.json(JSON.parse(response.text));
      throw new Error("Empty response");
    } catch (error: any) {
      console.error("Error in why-this-plan:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // ENDPOINT: Weekly summary
  app.post("/api/gemini/weekly-summary", async (req, res) => {
    try {
      const { tasksCompleted, hoursWorked, completionRate } = req.body;
      const ai = getGoogleGenAI();
      const prompt = `
        Write a brief weekly productivity summary. Tasks completed: ${tasksCompleted}, hours: ${hoursWorked}, rate: ${completionRate}%.
        Return JSON: { "headline": "...", "productivityTrend": "You completed X% of planned work. Average productivity..." }
      `;
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: { responseMimeType: "application/json" },
      });
      if (response.text) return res.json(JSON.parse(response.text));
      throw new Error("Empty response");
    } catch (error: any) {
      console.error("Error in weekly-summary:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // ENDPOINT: Replan explanation
  app.post("/api/gemini/replan-explanation", async (req, res) => {
    try {
      const { user, trigger, tasks, beforeSessions, afterSessions } = req.body;
      const ai = getGoogleGenAI();
      const prompt = `
        You are PlanPilot's planning assistant. Write ONE short sentence (under 140 chars) explaining a schedule change.
        Trigger: ${trigger || "Schedule updated"}
        User daily capacity: ${user?.dailyWorkHours || 6}h, focus: ${user?.preferredWorkPeriod || "Afternoon"}
        Tasks: ${JSON.stringify(tasks || [])}
        Before sessions: ${JSON.stringify(beforeSessions || [])}
        After sessions: ${JSON.stringify(afterSessions || [])}
        Example: "I moved 2 hours of Interview Preparation to tomorrow because today's workload exceeded your daily capacity."
        Do NOT mention compressing or reducing effort. Only describe session moves and daily distribution.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      if (response.text) {
        return res.json({ explanation: response.text.trim().replace(/^["']|["']$/g, "") });
      }
      throw new Error("Empty response from Gemini");
    } catch (error: any) {
      console.error("Error in replan-explanation endpoint:", error);
      res.status(500).json({ error: error.message || "Failed to generate explanation" });
    }
  });

  // ENDPOINT: Generate Today's Mission Tagline
  app.post("/api/gemini/todays-mission", async (req, res) => {
    try {
      const { user, tasks } = req.body;
      if (!user || !tasks) {
        return res.status(400).json({ error: "User and tasks are required" });
      }

      const ai = getGoogleGenAI();
      const prompt = `
        You are PlanPilot's AI Mission Commander.
        Generate a single, extremely punchy, action-oriented, 1-sentence focus mission statement for today.
        User Context:
        - Work Hours: ${user.dailyWorkHours}h limit.
        - Preferred window: ${user.preferredWorkPeriod}.
        
        Backlog Tasks:
        ${JSON.stringify(tasks.slice(0, 3).map((t: any) => ({ title: t.title, priority: t.priority, duration: t.durationHours, deadline: t.deadline })))}
        
        Produce exactly one sentence under 120 characters that combines their highest priority tasks with today's focus window (e.g. "Mission: Conquer the Slide Deck by 2 PM, then dedicate 2 hours of afternoon energy to Planning Engine logic.").
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      if (response.text) {
        const tagline = response.text.trim().replace(/^["']|["']$/g, "");
        return res.json({ tagline });
      }
      throw new Error("Empty response from Gemini");
    } catch (error: any) {
      console.error("Error in todays-mission endpoint:", error);
      res.status(500).json({ error: error.message || "Failed to generate tagline" });
    }
  });

  // Vite middleware for development or serving compiled files in production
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
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
