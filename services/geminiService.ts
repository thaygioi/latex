import { GoogleGenAI, Type } from "@google/genai";

const modelName = "gemini-2.5-flash";

export const convertLatexBatch = async (apiKey: string, latexStrings: string[]): Promise<string[]> => {
  if (latexStrings.length === 0) return [];
  if (!apiKey) {
      console.error("API Key is missing");
      throw new Error("Vui lòng nhập Gemini API Key để tiếp tục.");
  }

  const ai = new GoogleGenAI({ apiKey: apiKey });

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: `You are an expert scientific formatting engine for **Mathematics, Physics, and Chemistry**.
      
      Your task: Convert the provided array of strings (which contain LaTeX, Chemical formulas, or Physics units) into **Standard Unicode Text** suitable for a Vietnamese Word document.
      
      **CONTEXT:** 
      - The document contains Math (Algebra, Calculus), Physics (Vectors, Units), and Chemistry (Equations, Isotopes).
      - Target audience: Vietnamese students and teachers.
      
      **TRANSFORMATION RULES (VIETNAMESE STANDARD):**
      
      1. **GENERAL MATH:**
         - **Decimal Separator:** MUST use a **COMMA (, )** (e.g., 2.5 -> 2,5).
         - **Multiplication:** Use '×' or '.' (dot) depending on context, NEVER use '*'.
         - **Fractions:**
           - Simple fractions (1/2, 3/4): Use pre-composed characters if possible (½, ¾).
           - Complex/Algebraic fractions: Use the "Linear Format with Spacing". 
             *   Format: \`(numerator) / (denominator)\`
             *   Add spaces around the slash for readability.
             *   Example: \`\frac{x+1}{y}\` -> \`(x + 1) / y\`
             *   Example: \`\frac{4 \times 5}{2}\` -> \`(4 × 5) / 2\`
             *   **DO NOT** use the stacked superscript/subscript hack for complex formulas anymore, as it is hard to read for long expressions. Use clear linear format.
      
      2. **CHEMISTRY (CRITICAL):**
         - Detect chemical formulas even without \`\\ce{}\` tags (e.g., H2SO4, Fe3+).
         - **Subscripts:** Use Unicode Subscripts for atom counts. (H2 -> H₂).
         - **Ions/Charges:** Use Unicode Superscripts. (Fe^3+ -> Fe³⁺, SO4^2- -> SO₄²⁻).
         - **Arrows:** Convert reaction arrows: \`\\rightarrow\` -> →, \`\\leftrightarrow\` -> ↔.
         - Example: \`H_2SO_4\` -> **H₂SO₄**
         - Example: \`Cu^{2+}\` -> **Cu²⁺**
      
      3. **PHYSICS:**
         - **Units:** Keep units standard text but handle exponents. (m/s^2 -> m/s²).
         - **Vectors:** If possible, use combining arrow (v⃗) or bold text for vectors if the arrow looks bad. Ideally \`\\vec{a}\` -> **a⃗**.
         - **Constants:** \`\\lambda\` -> λ, \`\\omega\` -> ω.
      
      4. **CLEANLINESS:**
         - Keep normal text surrounding the formula intact.
         - If a string is purely text with no math, return it as is.
         - Remove LaTeX formatting commands like \`\\text{}\`, \`\\mathrm{}\`.
      
      Input Array:
      ${JSON.stringify(latexStrings)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.STRING
          }
        }
      }
    });

    const result = JSON.parse(response.text || "[]");
    
    if (Array.isArray(result) && result.length === latexStrings.length) {
      return result;
    } else {
      console.warn("Mismatch in conversion count, falling back to originals.");
      return latexStrings;
    }

  } catch (error) {
    console.error("Gemini conversion error:", error);
    // Re-throw if it's an API key error so the UI can catch it
    if (String(error).includes("API_KEY") || String(error).includes("403")) {
        throw new Error("API Key không hợp lệ hoặc đã hết hạn.");
    }
    return latexStrings;
  }
};