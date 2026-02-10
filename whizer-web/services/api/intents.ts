import { IntentResponse } from "@/types";
import { apiCall } from "./client";

export interface IIntentsService {
  parseIntent(command: string): Promise<IntentResponse>;
}

class IntentsService implements IIntentsService {
  async parseIntent(command: string): Promise<IntentResponse> {
    try {
      const data = await apiCall<IntentResponse & { success: boolean }>("/parseIntent", {
        body: { command },
      });

      if (!data.success) {
        throw new Error("Failed to parse intent");
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { success: _success, ...intentResponse } = data;
      return intentResponse as IntentResponse;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to parse intent";
      console.error("Intent parsing error:", error);
      throw new Error(errorMessage);
    }
  }
}

export const intentsService = new IntentsService();
