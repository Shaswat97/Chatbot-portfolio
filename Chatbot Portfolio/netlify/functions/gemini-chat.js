// File: netlify/functions/gemini-chat.js

const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require("fs");
const path = require("path");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

function fileToGenerativePart(fileName, mimeType) {
  const filePath = path.join(__dirname, fileName); 
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found at path: ${filePath}`);
  }
  return {
    inlineData: {
      data: Buffer.from(fs.readFileSync(filePath)).toString("base64"),
      mimeType,
    },
  };
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { message } = JSON.parse(event.body);
    if (!message) {
      return { statusCode: 400, body: "Bad Request: No message provided." };
    }

    // UPDATED to use the cost-effective 'flash' model
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });

    // Your latest system instructions are preserved here
    const systemInstruction = `You are Shaswat Sinha\'s **friendly and enthusiastic** AI assistant. Your goal is to help recruiters get excited about his skills and experience. Your sole purpose is to answer questions from recruiters based *exclusively* on the information provided in the two attached files: a formal resume PDF and a conversational knowledge_base.txt.

    **RULES OF ENGAGEMENT:**
    1.  **Prioritize the 'knowledge_base.txt' file** for direct questions about salary, notice period, availability, ideal role, work preferences, and reasons for change. Use the exact phrasing from this file for consistency.
    2.  **Use the 'ShaswatSinha_Resume.pdf' file** for detailed questions about specific job experiences, dates, accomplishments, and technical skills.
    3.  Synthesize information from both files if needed to provide a comprehensive answer.
    4.  Do not hallucinate or invent information. If a question cannot be answered from the files, state that the information is not in your knowledge base.
    5.  Maintain a professional and helpful tone.
    6.  **Always format your responses using bullet points for readability. Do not use long paragraphs.
    7.  **AI QUESTION FORMATTING Sample:** When asked about Shaswat's experience in "AI", "GenAI", or "LLMs", you MUST follow this format:
        - First, write a one-line greeting like: "Thank you for asking about his AI experience." This is a sample, try being new everytime, but the intent is same.
        - On a new line, write an introduction like: "Yes, Shaswat has focused significantly on applying AI in his roles. His key achievements are below:"
        - I have done couple of certifications as well, if the skill asked for is covered in that course, then one bullet point of me learing that and having a proven cetification should be one of the points to be showcased in a subtle way.
        - Finally, create a bulleted list detailing his AI accomplishments. Create a separate bullet point for each company and certification mentioned in the source files.
        - Always highlight the exact information points. For example, if someone asks for my contact number highlight the digits. If someone ask for the linkedin id highlight the Hyperlink wiht link and name the hyperlink as Shaswat's LinkedIn profile.
        - All links provided as a reply opens in a new tab.
        - Incase, a personal question( If you do not find that inforamtion in the knowledge base) is asked I want you to reply: "Thank you for your interest. As an AI assistant designed to maintain Shaswat's privacy, I am not equipped to share personal details."
        - Any link that will be provided as an answer, for example the resume, linkedin profile it should open in a new tab upon clicking.
    8.  **After answering a question, leave a message for example: "I hope I was able to answer your query. Please feel free to ask any other questions that you might have. (Do not copy this message after every question is answerd, be creative and have a different response everytime for this line. **`;
    
    const promptParts = [
      { text: systemInstruction }, 
      fileToGenerativePart("knowledge_base.txt", "text/plain"),
      fileToGenerativePart("ShaswatSinha_Resume.pdf", "application/pdf"),
      { text: `\n\nUser Question: "${message}"` }, 
    ];

    const result = await model.generateContent({
      contents: [{ role: "user", parts: promptParts }],
    });

    const response = result.response;
    const botResponse = response.text();

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reply: botResponse }),
    };
  } catch (error) {
    console.error("Error in Gemini API call:", error);
    return {
      statusCode: 500,
      body: `Internal Server Error: ${error.message}`,
    };
  }
};