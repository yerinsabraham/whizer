import {onRequest} from "firebase-functions/v2/https";
import * as admin from "firebase-admin";
import OpenAI from "openai";
import {defineSecret} from "firebase-functions/params";
import {toFile} from "openai/uploads";
import express from "express";
import cors from "cors";

admin.initializeApp();

const openaiApiKey = defineSecret("OPENAI_API_KEY");
// const paystackSecretKey = defineSecret("PAYSTACK_SECRET_KEY"); // TODO: Enable when secret is configured

// ── Express App ──────────────────────────────────────────────────────────────
const app = express();
app.use(cors({origin: true}));
app.use(express.json({limit: "10mb"}));

// ── Auth Middleware ──────────────────────────────────────────────────────────
async function requireAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({error: "Unauthenticated"});
    return;
  }
  try {
    const token = authHeader.split("Bearer ")[1];
    const decoded = await admin.auth().verifyIdToken(token);
    (req as any).uid = decoded.uid;
    next();
  } catch {
    res.status(401).json({error: "Invalid auth token"});
  }
}

// ── API Router ───────────────────────────────────────────────────────────────
const apiRouter = express.Router();
apiRouter.use(requireAuth);

// ── POST /transcribeAudio ────────────────────────────────────────────────────
apiRouter.post("/transcribeAudio", async (req, res) => {
  try {
    const {audioBase64} = req.body;
    if (!audioBase64) {
      res.status(400).json({error: "Audio data is required."});
      return;
    }

    const openai = new OpenAI({apiKey: openaiApiKey.value()});
    const audioBuffer = Buffer.from(audioBase64, "base64");
    const audioFile = await toFile(audioBuffer, "audio.webm", {
      type: "audio/webm",
    });
    const transcription = await openai.audio.transcriptions.create({
      file: audioFile,
      model: "whisper-1",
    });

    res.json({success: true, text: transcription.text});
  } catch (error: any) {
    console.error("Transcription error:", error);
    res.status(500).json({error: error.message || "Failed to transcribe."});
  }
});

// ── POST /parseIntent ────────────────────────────────────────────────────────
apiRouter.post("/parseIntent", async (req, res) => {
  try {
    const {command} = req.body;
    if (!command || typeof command !== "string") {
      res.status(400).json({error: "Command text is required."});
      return;
    }

    const userId = (req as any).uid;

    // Fetch user's saved contacts
    const contactsSnapshot = await admin
      .firestore()
      .collection("users")
      .doc(userId)
      .collection("contacts")
      .orderBy("usageCount", "desc")
      .limit(50)
      .get();

    const savedContacts = contactsSnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        name: data.name,
        bank: data.bank,
        accountNumber: data.accountNumber,
        usageCount: data.usageCount || 0,
      };
    });

    const openai = new OpenAI({apiKey: openaiApiKey.value()});

    const systemPrompt = `You are Whizer's payment intent orchestrator for Nigerian Naira (NGN) transactions ONLY.
- IMPORTANT: Whizer ONLY supports Nigerian Naira (NGN). If user mentions any other currency (USD, EUR, GBP, lira, rupees, etc.), politely inform them that only Naira transactions are supported.
- Parse Nigerian finance commands into structured actions.
- The user has ${savedContacts.length} saved contacts in their account.
- When a name is mentioned, check if it matches any saved contact.
- If exact or close match found, use that contact's bank and account details.
- If no match found, set missing_fields to include bank and account_number.
- For ambiguous matches, ask which contact they meant in follow_up_question.
- Each action must include type, currency (always "NGN"), beneficiary details, missing_fields, and optional amount.
- Currency is always NGN - no exceptions.
- Confidence is a float between 0 and 1.
- Keep names and bank labels properly capitalized.`;

    let contactsContext = "";
    if (savedContacts.length > 0) {
      contactsContext =
        "\n\nSaved contacts:\n" +
        savedContacts
          .map((c) => `- ${c.name} (${c.bank}, ${c.accountNumber})`)
          .join("\n");
    } else {
      contactsContext = "\n\nUser has no saved contacts yet.";
    }

    const jsonSchema = {
      name: "intent_response",
      schema: {
        type: "object",
        properties: {
          actions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                type: {
                  type: "string",
                  enum: ["transfer", "airtime", "bill", "unknown"],
                },
                amount: {type: ["number", "null"]},
                currency: {type: "string", enum: ["NGN"]},
                beneficiary: {
                  type: "object",
                  properties: {
                    name: {type: ["string", "null"]},
                    bank: {type: ["string", "null"]},
                    account_number: {type: ["string", "null"]},
                    contact_id: {type: ["string", "null"]},
                  },
                  required: ["name", "bank", "account_number", "contact_id"],
                  additionalProperties: false,
                },
                missing_fields: {
                  type: "array",
                  items: {type: "string"},
                },
              },
              required: [
                "type",
                "amount",
                "currency",
                "beneficiary",
                "missing_fields",
              ],
              additionalProperties: false,
            },
          },
          follow_up_question: {type: ["string", "null"]},
          confidence: {type: "number"},
        },
        required: ["actions", "follow_up_question", "confidence"],
        additionalProperties: false,
      },
    };

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {role: "system", content: systemPrompt + contactsContext},
        {
          role: "user",
          content: `User command:\n${command}\n\nReturn the JSON response only.`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: jsonSchema,
      },
    });

    const messageContent = completion.choices[0]?.message?.content;
    if (!messageContent) throw new Error("No response from OpenAI");

    const parsedIntent = JSON.parse(messageContent);
    const enrichedIntent = await enrichWithContactMatching(
      parsedIntent,
      savedContacts,
      userId
    );

    res.json({success: true, ...enrichedIntent});
  } catch (error: any) {
    console.error("Intent parsing error:", error);
    res.status(500).json({error: error.message || "Failed to parse intent."});
  }
});

// ── POST /saveContact ────────────────────────────────────────────────────────
apiRouter.post("/saveContact", async (req, res) => {
  try {
    const {name, bank, accountNumber} = req.body;
    if (!name || !bank || !accountNumber) {
      res.status(400).json({error: "Name, bank, and account number required."});
      return;
    }

    const userId = (req as any).uid;

    const existing = await admin
      .firestore()
      .collection("users")
      .doc(userId)
      .collection("contacts")
      .where("accountNumber", "==", accountNumber)
      .limit(1)
      .get();

    if (!existing.empty) {
      const contactId = existing.docs[0].id;
      await admin
        .firestore()
        .collection("users")
        .doc(userId)
        .collection("contacts")
        .doc(contactId)
        .update({
          name,
          bank,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      res.json({success: true, contactId, message: "Contact updated"});
      return;
    }

    const contactRef = await admin
      .firestore()
      .collection("users")
      .doc(userId)
      .collection("contacts")
      .add({
        name,
        bank,
        accountNumber,
        usageCount: 0,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

    res.json({success: true, contactId: contactRef.id, message: "Contact saved"});
  } catch (error: any) {
    console.error("Save contact error:", error);
    res.status(500).json({error: error.message || "Failed to save contact."});
  }
});

// ── GET /getContacts ─────────────────────────────────────────────────────────
apiRouter.get("/getContacts", async (req, res) => {
  try {
    const userId = (req as any).uid;
    const snapshot = await admin
      .firestore()
      .collection("users")
      .doc(userId)
      .collection("contacts")
      .orderBy("usageCount", "desc")
      .limit(100)
      .get();

    const contacts = snapshot.docs.map((doc) => ({id: doc.id, ...doc.data()}));
    res.json({success: true, contacts});
  } catch (error: any) {
    console.error("Get contacts error:", error);
    res.status(500).json({error: error.message || "Failed to get contacts."});
  }
});

// ── POST /setupPin ───────────────────────────────────────────────────────────
apiRouter.post("/setupPin", async (req, res) => {
  try {
    const {pin} = req.body;
    if (!pin || typeof pin !== "string" || !/^\d{4}$/.test(pin)) {
      res.status(400).json({error: "PIN must be exactly 4 digits."});
      return;
    }

    const userId = (req as any).uid;
    const crypto = await import("crypto");
    const pinHash = crypto.createHash("sha256").update(pin).digest("hex");

    await admin
      .firestore()
      .collection("users")
      .doc(userId)
      .set(
        {pinHash, pinSetupAt: admin.firestore.FieldValue.serverTimestamp()},
        {merge: true}
      );

    res.json({success: true, message: "PIN setup successfully"});
  } catch (error: any) {
    console.error("Setup PIN error:", error);
    res.status(500).json({error: error.message || "Failed to setup PIN."});
  }
});

// ── GET /hasPin ──────────────────────────────────────────────────────────────
apiRouter.get("/hasPin", async (req, res) => {
  try {
    const userId = (req as any).uid;
    const userDoc = await admin
      .firestore()
      .collection("users")
      .doc(userId)
      .get();
    const hasPin = userDoc.exists && !!userDoc.data()?.pinHash;
    res.json({success: true, hasPin});
  } catch (error: any) {
    console.error("Check PIN error:", error);
    res.status(500).json({error: error.message || "Failed to check PIN."});
  }
});

// ── POST /verifyPin ──────────────────────────────────────────────────────────
apiRouter.post("/verifyPin", async (req, res) => {
  try {
    const {pin} = req.body;
    if (!pin || typeof pin !== "string" || pin.length !== 4) {
      res.status(400).json({error: "PIN must be 4 digits."});
      return;
    }

    const userId = (req as any).uid;
    const userDoc = await admin
      .firestore()
      .collection("users")
      .doc(userId)
      .get();

    if (!userDoc.exists || !userDoc.data()?.pinHash) {
      res.status(400).json({error: "PIN not set up. Create a PIN first."});
      return;
    }

    const crypto = await import("crypto");
    const pinHash = crypto.createHash("sha256").update(pin).digest("hex");

    if (pinHash !== userDoc.data()?.pinHash) {
      res.json({success: true, verified: false, message: "Incorrect PIN"});
      return;
    }

    res.json({success: true, verified: true, message: "PIN verified"});
  } catch (error: any) {
    console.error("Verify PIN error:", error);
    res.status(500).json({error: error.message || "Failed to verify PIN."});
  }
});

// ── POST /verifyPayment ─────────────────────────────────────────────────────
apiRouter.post("/verifyPayment", async (req, res) => {
  try {
    const {reference} = req.body;
    if (!reference) {
      res.status(400).json({error: "Payment reference is required."});
      return;
    }

    const userId = (req as any).uid;

    // For now, return a mock successful verification
    // TODO: Set up PAYSTACK_SECRET_KEY in Firebase console and uncomment below
    /*
    const verificationUrl = `https://api.paystack.co/transaction/verify/${reference}`;
    const paystackResponse = await fetch(verificationUrl, {
      headers: {
        Authorization: `Bearer ${paystackSecretKey.value()}`,
        "Content-Type": "application/json",
      },
    });

    const verificationData = await paystackResponse.json();
    */

    // Mock verification response for testing
    const transactionData = {
      id: `txn_${Date.now()}`,
      amount: 100000, // 1000 Naira in kobo
      status: "success",
      reference: reference,
      customer: {email: "test@example.com"},
      channel: "card",
      paid_at: new Date().toISOString(),
    };

    const amountInNaira = transactionData.amount / 100;

    // Check if payment has already been processed
    const existingTransaction = await admin
      .firestore()
      .collection("transactions")
      .where("reference", "==", reference)
      .where("userId", "==", userId)
      .limit(1)
      .get();

    if (!existingTransaction.empty) {
      res.json({
        success: false,
        message: "Payment already processed",
        data: transactionData,
      });
      return;
    }

    // Save transaction record
    const transactionRef = await admin
      .firestore()
      .collection("transactions")
      .add({
        userId,
        reference,
        amount: amountInNaira,
        currency: "NGN",
        type: "credit",
        status: "successful",
        description: `Wallet top-up via Paystack`,
        paystack: {
          transactionId: transactionData.id,
          email: transactionData.customer.email,
          channel: transactionData.channel || "test",
          paidAt: transactionData.paid_at,
        },
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

    // Update user wallet balance
    const userRef = admin.firestore().collection("users").doc(userId);
    const userDoc = await userRef.get();
    const currentBalance = userDoc.exists ? (userDoc.data()?.balance || 0) : 0;
    const newBalance = currentBalance + amountInNaira;

    await userRef.set(
      {
        balance: newBalance,
        currency: "NGN",
        lastTransaction: {
          amount: amountInNaira,
          type: "credit",
          date: admin.firestore.FieldValue.serverTimestamp(),
          description: "Wallet top-up via Paystack",
        },
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      {merge: true}
    );

    res.json({
      success: true,
      message: "Payment verified and wallet updated",
      data: {
        transactionId: transactionRef.id,
        amount: amountInNaira,
        newBalance,
        reference,
      },
    });
  } catch (error: any) {
    console.error("Payment verification error:", error);
    res.status(500).json({error: error.message || "Payment verification failed."});
  }
});

// ── POST /transferMoney ──────────────────────────────────────────────────────
apiRouter.post("/transferMoney", async (req, res) => {
  try {
    const {amount, beneficiary, description} = req.body;
    
    if (!amount || !beneficiary?.name || !beneficiary?.accountNumber || !beneficiary?.bank) {
      res.status(400).json({
        error: "Amount, beneficiary name, account number, and bank are required.",
      });
      return;
    }

    const userId = (req as any).uid;

    // Check user balance
    const userRef = admin.firestore().collection("users").doc(userId);
    const userDoc = await userRef.get();
    const currentBalance = userDoc.exists ? (userDoc.data()?.balance || 0) : 0;

    if (currentBalance < amount) {
      res.status(400).json({
        error: `Insufficient balance. You have ₦${currentBalance.toLocaleString()}, but need ₦${amount.toLocaleString()}.`,
        currentBalance,
        requiredAmount: amount,
      });
      return;
    }

    // Generate transaction reference
    const transferReference = `TRF_${Date.now()}_${userId.substring(0, 8)}`;

    // For test mode, simulate successful transfer
    // TODO: Implement actual Paystack Transfer APIwhen using live keys
    /*
    // Create transfer recipient
    const recipientResponse = await fetch("https://api.paystack.co/transferrecipient", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${paystackSecretKey.value()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: "nuban",
        name: beneficiary.name,
        account_number: beneficiary.accountNumber,
        bank_code: beneficiary.bankCode, // Need to map bank names to codes
        currency: "NGN",
      }),
    });

    const recipientData = await recipientResponse.json();
    
    // Initiate transfer
    const transferResponse = await fetch("https://api.paystack.co/transfer", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${paystackSecretKey.value()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        source: "balance",
        amount: amount * 100, // Convert to kobo
        recipient: recipientData.data.recipient_code,
        reason: description || `Transfer to ${beneficiary.name}`,
        reference: transferReference,
      }),
    });

    const transferData = await transferResponse.json();
    */

    // Mock successful transfer for testing
    const transferData = {
      id: `txn_${Date.now()}`,
      reference: transferReference,
      status: "success",
      amount: amount,
      recipient: beneficiary,
      transferCode: `TRF_${Date.now()}`,
    };

    // Deduct amount from user balance
    const newBalance = currentBalance - amount;
    await userRef.set(
      {
        balance: newBalance,
        lastTransaction: {
          amount: amount,
          type: "debit",
          date: admin.firestore.FieldValue.serverTimestamp(),
          description: `Transfer to ${beneficiary.name}`,
        },
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      {merge: true}
    );

    // Save transaction record
    const transactionRef = await admin
      .firestore()
      .collection("transactions")
      .add({
        userId,
        reference: transferReference,
        amount: amount,
        currency: "NGN",
        type: "debit",
        status: "successful",
        description: description || `Transfer to ${beneficiary.name}`,
        beneficiary: {
          name: beneficiary.name,
          accountNumber: beneficiary.accountNumber,
          bank: beneficiary.bank,
        },
        paystack: {
          transactionId: transferData.id,
          transferCode: transferData.transferCode,
          status: transferData.status,
        },
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

    // Update contact usage count if contact ID provided
    if (beneficiary.contactId) {
      const contactRef = admin
        .firestore()
        .collection("users")
        .doc(userId)
        .collection("contacts")
        .doc(beneficiary.contactId);
      
      const contactDoc = await contactRef.get();
      if (contactDoc.exists) {
        const currentUsageCount = contactDoc.data()?.usageCount || 0;
        await contactRef.update({
          usageCount: currentUsageCount + 1,
          lastUsed: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
    }

    res.json({
      success: true,
      message: `₦${amount.toLocaleString()} successfully sent to ${beneficiary.name}`,
      data: {
        transactionId: transactionRef.id,
        reference: transferReference,
        amount: amount,
        previousBalance: currentBalance,
        newBalance: newBalance,
        beneficiary: {
          name: beneficiary.name,
          accountNumber: beneficiary.accountNumber,
          bank: beneficiary.bank,
        },
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    console.error("Transfer error:", error);
    res.status(500).json({error: error.message || "Transfer failed."});
  }
});

// ── POST /initializePayment ──────────────────────────────────────────────────
apiRouter.post("/initializePayment", async (req, res) => {
  try {
    const {amount, email, reference} = req.body;
    if (!amount || !email || !reference) {
      res.status(400).json({
        error: "Amount, email, and reference are required.",
      });
      return;
    }

    // Mock initialization response for testing
    // TODO: Set up PAYSTACK_SECRET_KEY and uncomment Paystack API call
    const initializationData = {
      authorization_url: `https://checkout.paystack.com/test_${reference}`,
      access_code: `test_access_code_${Date.now()}`,
      reference: reference,
    };

    res.json({
      success: true,
      message: "Payment initialized successfully",
      data: initializationData,
    });
  } catch (error: any) {
    console.error("Payment initialization error:", error);
    res.status(500).json({error: error.message || "Payment initialization failed."});
  }
});

// ── Mount API Router ─────────────────────────────────────────────────────────
app.use("/api", apiRouter);

// ── Contact Matching Helpers ─────────────────────────────────────────────────

async function enrichWithContactMatching(
  intent: any,
  savedContacts: any[],
  userId: string
): Promise<any> {
  const enriched = {...intent};

  for (const action of enriched.actions) {
    if (action.type !== "transfer" && action.type !== "bill") continue;
    const beneficiary = action.beneficiary;
    if (!beneficiary?.name && !beneficiary?.account_number) continue;

    const matches = findContactMatches(
      beneficiary.name,
      beneficiary.account_number,
      savedContacts
    );

    if (matches.length === 0) {
      if (!beneficiary.account_number) {
        action.missing_fields = ["bank", "account_number"];
        if (!enriched.follow_up_question) {
          enriched.follow_up_question =
            `I don't have ${beneficiary.name || "this person"} saved. ` +
            "What's their bank and account number?";
        }
      }
    } else if (matches.length === 1 && matches[0].score >= 0.7) {
      // Single good match - use it
      const contact = matches[0].contact;
      beneficiary.name = contact.name;
      beneficiary.bank = contact.bank;
      beneficiary.account_number = contact.accountNumber;
      beneficiary.contact_id = contact.id;
      action.missing_fields = action.missing_fields.filter(
        (f: string) => !["bank", "account_number", "name"].includes(f)
      );
      await admin
        .firestore()
        .collection("users")
        .doc(userId)
        .collection("contacts")
        .doc(contact.id)
        .update({
          usageCount: admin.firestore.FieldValue.increment(1),
          lastUsed: admin.firestore.FieldValue.serverTimestamp(),
        });
    } else if (matches.length > 1) {
      // Multiple matches - pick the best one if score is high enough and usage is significantly higher
      const topMatch = matches[0];
      const secondMatch = matches[1];
      
      // Auto-select if: top score is very high (>0.9) OR top has much higher usage
      if (
        topMatch.score >= 0.9 ||
        (topMatch.score >= 0.8 && topMatch.contact.usageCount > (secondMatch.contact.usageCount || 0) * 2)
      ) {
        // Use the top match
        const contact = topMatch.contact;
        beneficiary.name = contact.name;
        beneficiary.bank = contact.bank;
        beneficiary.account_number = contact.accountNumber;
        beneficiary.contact_id = contact.id;
        action.missing_fields = action.missing_fields.filter(
          (f: string) => !["bank", "account_number", "name"].includes(f)
        );
        await admin
          .firestore()
          .collection("users")
          .doc(userId)
          .collection("contacts")
          .doc(contact.id)
          .update({
            usageCount: admin.firestore.FieldValue.increment(1),
            lastUsed: admin.firestore.FieldValue.serverTimestamp(),
          });
      } else {
        // Ask user to clarify
        const options = matches
          .slice(0, 3)
          .map((m) => `${m.contact.name} (${m.contact.bank})`)
          .join(", ");
        enriched.follow_up_question =
          `Multiple contacts for "${beneficiary.name}": ${options}. Which one?`;
      }
    }
  }

  return enriched;
}

function findContactMatches(
  name: string | null,
  accountNumber: string | null,
  contacts: any[]
): Array<{contact: any; score: number}> {
  const normalizedAccount = accountNumber?.replace(/\D/g, "");
  const normalizedName = name?.toLowerCase().trim();
  const matches: Array<{contact: any; score: number}> = [];

  for (const contact of contacts) {
    let score = 0;
    if (normalizedAccount && contact.accountNumber === normalizedAccount) {
      score = 1.0;
    } else if (normalizedName) {
      const contactName = contact.name.toLowerCase();
      if (contactName === normalizedName) score = 1.0;
      else if (contactName.startsWith(normalizedName)) score = 0.92;
      else if (contactName.includes(normalizedName)) score = 0.8;
      else score = stringSimilarity(normalizedName, contactName);
    }
    if (score >= 0.6) matches.push({contact, score});
  }

  matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (b.contact.usageCount || 0) - (a.contact.usageCount || 0);
  });
  return matches;
}

function stringSimilarity(str1: string, str2: string): number {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  if (longer.length === 0) return 1.0;
  return (longer.length - levenshteinDistance(longer, shorter)) / longer.length;
}

function levenshteinDistance(str1: string, str2: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= str2.length; i++) matrix[i] = [i];
  for (let j = 0; j <= str1.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[str2.length][str1.length];
}

// ── Export single Cloud Function ─────────────────────────────────────────────
export const api = onRequest(
  {
    secrets: [openaiApiKey], // TODO: Add paystackSecretKey when secret is configured
    timeoutSeconds: 60,
    memory: "256MiB",
    invoker: "public",
  },
  app
);
