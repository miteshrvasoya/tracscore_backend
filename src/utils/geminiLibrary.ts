import {GoogleGenerativeAI} from "@google/generative-ai";

export class geminiLibrary {

  private base_url: string = "";

  constructor() {
  }

  async generateCommentary(ball_data: any) {
    let api_key: any = process.env.GEMINI_API_KEY;
    console.log("api_key: ", api_key);
    const genAI = new GoogleGenerativeAI(api_key);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    let words_limit: string = " in 30-40 words";

    let extra: string = " Don't includes fields like batter_id, bowler_id, nonstriker_id, fielder_id in the commentary."

    let prompt = "Create cricket commentary based on the following ball data:";

    let ball_data_prompt: string = "";
    for (const ball_data_key in ball_data) {
      console.log("Ball Data Key:", ball_data_key);
      ball_data_prompt += ball_data_key + ": " + ball_data[ball_data_key] + " ";
    }

    prompt += ball_data_prompt + words_limit;
    console.log("Prompt: ", prompt);
    const result = await model.generateContent(prompt);
    console.log(result.response.text());

    return result.response.text();

  }

}
