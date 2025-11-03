import type{ Request, Response } from "express";

export const getAllExams = (req: Request, res: Response) => {
  const exams = [
    { title: "AWS Certified Solutions Architect", questions: 65, duration: "130 mins", category: "Cloud" },
    { title: "CompTIA Security+", questions: 90, duration: "90 mins", category: "Security" },
    { title: "Kubernetes CKA", questions: 20, duration: "120 mins", category: "DevOps" },
  ];
  res.json(exams);
};
