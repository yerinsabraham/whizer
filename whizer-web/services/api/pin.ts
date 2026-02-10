import { apiCall } from "./client";

export interface SetupPinResponse {
  success: boolean;
  message: string;
}

export interface HasPinResponse {
  success: boolean;
  hasPin: boolean;
}

export interface VerifyPinResponse {
  success: boolean;
  verified: boolean;
  message: string;
}

export const pinService = {
  async setupPin(pin: string): Promise<SetupPinResponse> {
    try {
      return await apiCall<SetupPinResponse>("/setupPin", {
        body: { pin },
      });
    } catch (error) {
      console.error("Setup PIN error:", error);
      throw new Error("Failed to setup PIN");
    }
  },

  async hasPin(): Promise<boolean> {
    try {
      const data = await apiCall<HasPinResponse>("/hasPin");
      return data.hasPin;
    } catch (error) {
      console.error("Check PIN error:", error);
      return false;
    }
  },

  async verifyPin(pin: string): Promise<boolean> {
    try {
      const data = await apiCall<VerifyPinResponse>("/verifyPin", {
        body: { pin },
      });

      if (!data.verified) {
        throw new Error(data.message || "Incorrect PIN");
      }

      return data.verified;
    } catch (error) {
      console.error("Verify PIN error:", error);
      throw error;
    }
  },
};
