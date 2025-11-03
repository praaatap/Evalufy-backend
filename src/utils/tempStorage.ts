interface TestData {
  testName: string;
  duration: number;
  questions: {
    question: string;
    options: string[];
    answer: string;
  }[];
  createdAt: number;
}

class TempStorageManager {
  private storage: Map<string, TestData> = new Map();
  private readonly EXPIRY_TIME = 5 * 60 * 1000;

  constructor() {
    setInterval(() => this.cleanupExpiredData(), 60 * 1000);
    console.log("TempStorage initialized with 5 minute expiry time");
  }

  // Get the number of items currently in storage
  get size(): number {
    return this.storage.size;
  }

  // Get remaining time in seconds for a stored item
  getRemainingTime(id: string): number | null {
    const data = this.storage.get(id);
    if (!data) return null;

    const elapsed = Date.now() - data.createdAt;
    const remaining = this.EXPIRY_TIME - elapsed;
    return remaining > 0 ? Math.floor(remaining / 1000) : 0;
  }

  generateId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }

  store(id: string, data: Omit<TestData, "createdAt">): void {
    this.storage.set(id, {
      ...data,
      createdAt: Date.now(),
    });
  }

  get(id: string): TestData | null {
    const data = this.storage.get(id);
    if (!data) return null;

    // Check if data is expired
    if (Date.now() - data.createdAt > this.EXPIRY_TIME) {
      this.storage.delete(id);
      return null;
    }

    return data;
  }

  private cleanupExpiredData(): void {
    const now = Date.now();
    let cleaned = 0;
    for (const [id, data] of this.storage.entries()) {
      if (now - data.createdAt > this.EXPIRY_TIME) {
        this.storage.delete(id);
        cleaned++;
      }
    }
    if (cleaned > 0) {
      console.log(`Cleaned up ${cleaned} expired items from temporary storage`);
    }
  }

  // Get all stored tests with their IDs
  getAll(): Array<{ id: string; data: TestData; createdAt: Date }> {
    const now = Date.now();
    const activeTests: Array<{ id: string; data: TestData; createdAt: Date }> = [];

    for (const [id, data] of this.storage.entries()) {
      if (now - data.createdAt <= this.EXPIRY_TIME) {
        activeTests.push({
          id,
          data,
          createdAt: new Date(data.createdAt)
        });
      }
    }

    return activeTests;
  }

  // Clear all data from storage
  clear(): void {
    this.storage.clear();
    console.log("Temporary storage cleared");
  }
}

export const tempStorage = new TempStorageManager();
