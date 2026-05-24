import { serve } from "inngest/next";

import { inngest } from "@/lib/inngest";
import { processUpload } from "@/jobs/process-upload";
import { sendEmailJob } from "@/jobs/send-email";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [processUpload, sendEmailJob],
});
