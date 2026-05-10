import { logger } from "@/lib/logger";

const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID!;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN!;
const TWILIO_VERIFY_SERVICE_SID = process.env.TWILIO_VERIFY_SERVICE_SID!;

// ─── DEV-BYPASS ──────────────────────────────────────────────────────────────
// In development, OTPs are NOT sent via SMS. A fixed OTP is printed to the
// terminal instead. Remove this block (and the checks below) when going live.
const IS_DEV = false;
const DEV_OTP = "123456";
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Normalizes a mobile number to E.164 format.
 * Twilio requires numbers to start with '+'
 */
function normalizeMobile(mobile: string): string {
  // If it already starts with +, leave it
  if (mobile.startsWith("+")) return mobile;
  // If it's just digits (e.g. 918886598665), prepend +
  return `+${mobile}`;
}

const getBasicAuth = () => {
  return "Basic " + Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString("base64");
};

/**
 * Sends an OTP to the specified mobile number using Twilio Verify API.
 */
export async function sendOtp(
  mobile: string,
): Promise<{ success: true } | { success: false; error: string }> {
  const normalizedMobile = normalizeMobile(mobile);

  // ── DEV-BYPASS ──
  if (IS_DEV) {
    logger.info(`[DEV-BYPASS] OTP for ${normalizedMobile} is: ${DEV_OTP}  <-- use this to verify`);
    return { success: true };
  }
  // ── END DEV-BYPASS ──

  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_VERIFY_SERVICE_SID) {
    logger.error("Twilio credentials are not configured");
    return { success: false, error: "OTP service is not configured." };
  }

  try {
    const params = new URLSearchParams({
      To: normalizedMobile,
      Channel: "sms",
    });

    const res = await fetch(
      `https://verify.twilio.com/v2/Services/${TWILIO_VERIFY_SERVICE_SID}/Verifications`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: getBasicAuth(),
        },
        body: params.toString(),
      },
    );

    const data = await res.json();
    logger.info(`Twilio sendOtp response for ${normalizedMobile}: ${JSON.stringify(data)}`);

    if (res.ok && data.status === "pending") {
      return { success: true };
    }

    return {
      success: false,
      error: data?.message ?? "Failed to send OTP. Please try again.",
    };
  } catch (err) {
    logger.error(`Twilio sendOtp error: ${err instanceof Error ? err.message : String(err)}`);
    return { success: false, error: "Failed to send OTP. Please try again." };
  }
}

/**
 * Verifies an OTP for the specified mobile number using Twilio Verify API.
 */
export async function verifyOtp(
  mobile: string,
  otp: string,
): Promise<{ success: true } | { success: false; error: string }> {
  const normalizedMobile = normalizeMobile(mobile);

  // ── DEV-BYPASS ──
  if (IS_DEV) {
    if (otp === DEV_OTP) {
      logger.info(`[DEV-BYPASS] OTP verified successfully for ${normalizedMobile}`);
      return { success: true };
    }
    logger.warn(`[DEV-BYPASS] Wrong OTP for ${normalizedMobile}. Expected: ${DEV_OTP}, got: ${otp}`);
    return { success: false, error: "Invalid OTP. (Dev mode: use 123456)" };
  }
  // ── END DEV-BYPASS ──

  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_VERIFY_SERVICE_SID) {
    logger.error("Twilio credentials are not configured");
    return { success: false, error: "OTP service is not configured." };
  }

  try {
    const params = new URLSearchParams({
      To: normalizedMobile,
      Code: otp,
    });

    const res = await fetch(
      `https://verify.twilio.com/v2/Services/${TWILIO_VERIFY_SERVICE_SID}/VerificationCheck`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: getBasicAuth(),
        },
        body: params.toString(),
      },
    );

    const data = await res.json();
    logger.info(`Twilio verifyOtp response for ${normalizedMobile}: ${JSON.stringify(data)}`);

    if (res.ok && data.status === "approved") {
      return { success: true };
    }

    // Do not expose raw Twilio error messages (like 404 resource not found) to the frontend
    return {
      success: false,
      error: "Invalid or expired OTP.",
    };
  } catch (err) {
    logger.error(`Twilio verifyOtp error: ${err instanceof Error ? err.message : String(err)}`);
    return { success: false, error: "Failed to verify OTP. Please try again." };
  }
}
