import { Router } from "express";
import { getAllExams } from "../controllers/exam.controller.js";

const router = Router();

// GET all exams
router.get("/", getAllExams);

export default router;
