import * as admin from "firebase-admin";
import { setGlobalOptions } from "firebase-functions/v2";

if (!admin.apps.length) {
  admin.initializeApp();
}

// Optimize latency and cost: asia-south1 (Mumbai) is closest to Calicut, Kerala.
// Zero minInstances keeps Phase 1 & idle costs near zero.
setGlobalOptions({
  region: "asia-south1",
  memory: "256MiB",
  timeoutSeconds: 30,
  maxInstances: 20,
  minInstances: 0,
});

export {
  approveOrRejectUser,
} from "./modules/authAdmin.js";

export {
  verifyInvoiceAndCreditReward,
  requestCashRedemption,
  recordManualCashPayout,
} from "./modules/loyalty.js";

export {
  issueEmployeeQrCard,
  revokeEmployeeQrCard,
  verifyEmployeeQrPublic,
} from "./modules/staffQr.js";

export {
  createCloudinaryUploadSignature,
} from "./modules/cloudinary.js";
