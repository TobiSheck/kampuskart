import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";

const INSTRUCTIONS = `You draft WhatsApp replies for the owner of KAMPUS KART, a campus marketplace in Nigeria, to send to a student who asked a question.
Rules:
- Use only the facts given. Never invent prices, times, products, places or promises.
- If the facts do not answer the question, say you will confirm and get back to them.
- At most 60 words. Warm, plain Nigerian English, no slang overload, no hashtags, at most one emoji.
- Write only the reply text, ready to paste. No greeting line like "Dear student", no sign-off, no quotation marks.`;

export async function draftReply(
  facts: string,
  question: string,
): Promise<{ reply: string; error: string | null }> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6.1-sol",
      instructions: INSTRUCTIONS,
      input: `FACTS\n${facts}\n\nSTUDENT'S QUESTION\n${question}`,
    });
    let reply = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") reply += event.delta;
    }
    reply = reply.trim();
    if (!reply) return { reply: "", error: "No reply came back. Please try again." };
    return { reply, error: null };
  } catch (error) {
    if (!(error instanceof GatewayError)) throw error;
    console.error("Reply helper failed", error.code, error.httpStatus, error.ids);
    const error_ =
      error.httpStatus === 402
        ? "The AI allowance for this workspace has run out. Top up, then try again."
        : error.httpStatus === 429
          ? "Too many requests just now. Wait a minute and try again."
          : "The reply helper is not available right now. Please try again.";
    return { reply: "", error: error_ };
  }
}
