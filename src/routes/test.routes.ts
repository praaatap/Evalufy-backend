import { Router } from "express";
import { 
  generateAITest, 
  getTestById,
  getTestsInMemory 
} from "../controllers/test.controller.js";

const router = Router();

// GET /api/tests/in-memory - Get all tests currently in memory
router.get("/in-memory", getTestsInMemory);

// POST /api/tests/generate
router.post("/generate", generateAITest);

// GET /api/tests/:testId - Get a specific test
router.get("/:testId", getTestById);

// Catch-all 404 for this router
router.use((req, res) => {
  res.status(404).json({ error: "Not Found" });
});

export default router;
