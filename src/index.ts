import express, { urlencoded } from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const apilimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 100, 
  message: "Too many requests, please try again later."
});

// routes
import examRoutes from "./routes/exam.routes.js";
import testRoutes from "./routes/test.routes.js";
import userRoutes from "./routes/user.routes.js";


dotenv.config();
const app = express();

app.use(apilimiter);

app.use(helmet());

app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json());
app.use(urlencoded({ extended: false }));

// ✅ Routes
app.use("/api/exams", examRoutes);
app.use("/api/tests", testRoutes);
app.use("/api/users", userRoutes);

// ✅ Health check
app.get("/", (req, res) => res.send("🚀 EvalufyAI Backend is Live!"));

// ✅ Start server
app.listen(8080, () => {
  console.log(`✅ Server running on port http://localhost:8080`);
});
