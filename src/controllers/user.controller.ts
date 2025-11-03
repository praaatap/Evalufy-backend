import type { Request, Response } from "express";

export const getProfile = (req: Request, res: Response) => {
  res.json({
    name: "John Doe",
    email: "john@example.com",
    plan: "Free",
    memberSince: "June 2024",
  });
};
