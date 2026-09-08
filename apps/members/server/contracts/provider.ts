import { assertDevelopment } from "./core";

// Replace the adapter explicitly when real SMS delivery is implemented.
// Phone and version binding belong to the domain service, never to browser input.
export interface OtpDelivery {
  send(input: { contractId: string; phone: string; code: string }): Promise<void>;
}

export const developmentDelivery: OtpDelivery = {
  async send({ contractId, code }) {
    assertDevelopment();
    console.info(`[contracts development OTP] contract=${contractId} code=${code}`);
  },
};
