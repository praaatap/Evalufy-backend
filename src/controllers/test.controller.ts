import type { Request, Response } from "express";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { tempStorage } from "../utils/tempStorage.js";

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export const getTestById = async (req: Request, res: Response) => {
  const { testId } = req.params;

  if (!testId) {
    return res.status(400).json({
      error: "Missing testId"
    });
  }
  
  const testData = tempStorage.get(testId);
  if (!testData) {
    return res.status(404).json({ 
      error: "Test not found or has expired. Generated tests are only available for 5 minutes."
    });
  }

  res.json(testData);
};

export const generateAITest = async (req: Request, res: Response) => {
  try {
    console.log("Received test generation request:", {
      ...req.body,
      apiKey: process.env.GEMINI_API_KEY ? "[REDACTED]" : "Missing"
    });

    // Validate input parameters
    const { testName, numQuestions, duration, description } = req.body;
    const { levelOfDifficulty }: { levelOfDifficulty: null | string } = req.body;

    const validationErrors = [];
    if (!testName) validationErrors.push("Missing test name");
    if (!description) validationErrors.push("Missing description");
    if (!numQuestions) validationErrors.push("Missing number of questions");
    if (!duration) validationErrors.push("Missing duration");
    
    if (validationErrors.length > 0) {
      console.error("Validation errors:", validationErrors);
      return res.status(400).json({ 
        error: "Invalid request parameters",
        details: validationErrors
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      console.error("Missing Gemini API key");
      return res.status(500).json({ 
        error: "Server configuration error",
        message: "API key not configured"
      });
    }

    console.log("Initializing Gemini model...");
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `
      Generate ${numQuestions} multiple-choice questions for a test named related to the topics of ${description}.
      The questions should be of ${levelOfDifficulty || "mixed"} difficulty.
      Each question should include:
      - "question" (string)
      - "options" (array of 4 options)
      - "answer" (the correct option)
      Duration of the test: ${duration || "not specified"} minutes.
      Return output strictly in JSON array format like:
      [
        {
          "question": "What is ...?",
          "options": ["A", "B", "C", "D"],
          "answer": "B"
        }
      ]
    `;

    console.log("Sending request to Gemini API...");
    const result = await model.generateContent(prompt);
    console.log("Received response from Gemini API");
    const text = result.response.text();

    // Try to safely parse JSON
    let questions;
    try {
      questions = JSON.parse(text);
      console.log(`Successfully parsed ${questions.length} questions`);
    } catch (parseError) {
      console.error("Failed to parse initial JSON response:", parseError);
      console.log("Attempting fallback JSON parsing...");
      
      try {
        // fallback: clean text before parsing if Gemini adds extra formatting
        const jsonStart = text.indexOf("[");
        const jsonEnd = text.lastIndexOf("]");
        if (jsonStart === -1 || jsonEnd === -1) {
          throw new Error("Could not find valid JSON array in response");
        }
        questions = JSON.parse(text.slice(jsonStart, jsonEnd + 1));
        console.log(`Successfully parsed ${questions.length} questions using fallback method`);
      } catch (fallbackError) {
        console.error("Fallback parsing failed:", fallbackError);
        console.error("Raw API response:", text);
        return res.status(500).json({
          error: "Failed to parse AI response",
          message: "The AI generated an invalid response format"
        });
      }
    }

    // Validate questions format
    if (!Array.isArray(questions) || questions.length === 0) {
      console.error("Invalid questions format:", questions);
      return res.status(500).json({
        error: "Invalid AI response format",
        message: "The AI did not generate valid questions"
      });
    }

    // Generate a unique ID and store the test data
    console.log("Storing test data in temporary storage...");
    const testId = tempStorage.generateId();
    tempStorage.store(testId, { testName, duration, questions });

    console.log(`Test generated successfully with ID: ${testId}`);
    res.json({ 
      testId,
      testName, 
      duration,
      numQuestions: questions.length,
      message: 'Test generated successfully. This data will be available for 5 minutes.'
    });
  } catch (err) {
    console.error("Error generating test:", err);
    const errorMessage = err instanceof Error ? err.message : "Failed to generate test";
    console.error("Detailed error:", errorMessage);
    if (err instanceof Error && err.stack) {
      console.error("Error stack:", err.stack);
    }
    res.status(500).json({ 
      error: "Failed to generate test",
      message: errorMessage,
      stack: process.env.NODE_ENV === 'development' ? err instanceof Error ? err.stack : undefined : undefined
    });
  }
};

export const getTestsInMemory = async (req: Request, res: Response) => {
  try {
    console.log('Fetching tests in memory...');
    const testsInfo = tempStorage.getAll();
    const testsStatus = testsInfo.map(test => {
      const expiresAt = new Date(test.createdAt.getTime() + 5 * 60 * 1000); // 5 minutes from creation
      return {
        testId: test.id,
        testName: test.data.testName,
        createdAt: test.createdAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
        timeRemaining: Math.max(
          0,
          Math.floor((expiresAt.getTime() - new Date().getTime()) / 1000)
        ).toString() + ' seconds',
        questionCount: test.data.questions.length,
        duration: test.data.duration
      };
    });

    res.json({
      totalTests: testsStatus.length,
      tests: testsStatus
    });

  } catch (error) {
    console.error('Error getting tests in memory:', error);
    res.status(500).json({
      error: 'Failed to get tests in memory',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};
