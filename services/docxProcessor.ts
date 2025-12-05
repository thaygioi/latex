
import JSZip from 'jszip';
import { convertLatexBatch } from './geminiService';
import { ProcessingStatus } from '../types';

// XML Parser helper since we are in browser environment
const parser = new DOMParser();
const serializer = new XMLSerializer();

export const processDocxFile = async (
  file: File, 
  apiKey: string,
  onProgress: (status: string, progress?: number) => void
): Promise<Blob> => {
  
  if (!apiKey) {
      throw new Error("Thiếu API Key.");
  }

  onProgress('READING_FILE', 0);
  const arrayBuffer = await file.arrayBuffer();

  // CHECK MAGIC NUMBERS (File Signature)
  const uint8Array = new Uint8Array(arrayBuffer.slice(0, 4));
  let header = "";
  for (let i = 0; i < uint8Array.length; i++) {
    header += uint8Array[i].toString(16).padStart(2, '0').toUpperCase();
  }

  // 1. Check for Zip signature (504B0304) - Standard .docx
  if (!header.startsWith("504B0304")) {
      
      // Identify specific legacy formats to help the user
      if (header.startsWith("D0CF11E0")) {
        throw new Error(ProcessingStatus.LEGACY_DOC_DETECTED);
      }
      
      if (header.startsWith("3C3F786D")) {
         throw new Error(
             "Phát hiện định dạng Word XML. Vui lòng lưu file này dưới dạng .docx chuẩn trong Word trước khi tải lên."
         );
      }

      if (header.startsWith("7B5C7274")) {
         throw new Error(
             "Phát hiện định dạng RTF. Vui lòng lưu file này dưới dạng .docx trong Word."
         );
      }

      // If user uploaded a file ending in .doc but it's not a valid zip
      if (file.name.endsWith('.doc')) {
         throw new Error(ProcessingStatus.LEGACY_DOC_DETECTED);
      }
      
      throw new Error("Định dạng file không hợp lệ. Vui lòng đảm bảo bạn đang tải lên một file .docx hợp lệ.");
  }
  
  // 2. Unzip the docx
  let zip;
  try {
    zip = await JSZip.loadAsync(arrayBuffer);
  } catch (e) {
    throw new Error("Không thể đọc cấu trúc file. File có thể bị hỏng hoặc bị mã hóa.");
  }
  
  // 3. Load the main document XML
  const documentXmlContent = await zip.file("word/document.xml")?.async("string");
  
  if (!documentXmlContent) {
    throw new Error("Cấu trúc tài liệu Word không hợp lệ: không tìm thấy 'word/document.xml'. Hãy đảm bảo đây là file .docx chuẩn.");
  }

  // 4. Parse XML
  const doc = parser.parseFromString(documentXmlContent, "application/xml");
  const textNodes = doc.getElementsByTagName("w:t");
  
  // ULTRA AGGRESSIVE REGEX FOR MATH, PHYSICS, CHEMISTRY
  // Includes:
  // 1. Delimiters: $...$, \[...\], \(...\)
  // 2. Commands: \frac, \sum, \ce (Chemistry), \pu (Physical Units), \vec, etc.
  // 3. Loose Math/Chem: H_2O, x^2, a_i, Fe^{3+} (heuristic based on ^ and _)
  // 4. Operators: +, -, =, <, > surrounded by spaces or variables (contextual)
  // 5. Greek letters: \alpha, \beta...
  
  const latexPattern = new RegExp(
    // Group 1: Standard Delimiters ($...$, \[...\], \(...\))
    "(?:\\$\\$[\\s\\S]*?\\$\\$)|(?:\\\\[\\[][\\s\\S]*?\\\\[\\]])|(?:\\\\[\\(][\\s\\S]*?\\\\[\\)])|(?:\\$[^$]+\\$)|" +
    // Group 2: LaTeX Commands (starts with \, includes standard Math, Chemistry \ce, Physics \vec, \pu)
    "(?:\\\\[a-zA-Z]+(?:\\{.*?\\}|\\[.*?\\])*)|" +
    // Group 3: Subscripts/Superscripts (Loose format like x^2, H_2O, O_2, 10^{-5})
    "(?:[a-zA-Z0-9\\)]+\\^[a-zA-Z0-9\\+\\-\\(\\{\\}\\.]+(?:_[a-zA-Z0-9\\+\\-\\(\\{\\}\\.]+)?) |" + // Superscript first
    "(?:[a-zA-Z0-9\\)]+_[a-zA-Z0-9\\+\\-\\(\\{\\}\\.]+(?:\\^[a-zA-Z0-9\\+\\-\\(\\{\\}\\.]+)?) |" + // Subscript first
    // Group 4: Chemical Formulas heuristic (Capital letter followed by optional lower, then subscript number e.g. H2, Fe3)
    "(?:\\b[A-Z][a-z]?\\d+\\b)|" + 
    // Group 5: Common Symbols/Operators in context
    "(?:\\\\[a-zA-Z]+)|(?:\\d+\\/\\d+)" // Simple fractions 1/2 handled as math if needed
  );
  
  const nodesToProcess: { node: Element, text: string, index: number }[] = [];
  const stringsToConvert: string[] = [];

  onProgress('ANALYZING_CONTENT', 0);

  // 5. Identify nodes containing LaTeX
  for (let i = 0; i < textNodes.length; i++) {
    const node = textNodes[i];
    const text = node.textContent || "";
    
    // Check if the text matches our robust pattern
    if (text.trim().length > 0 && latexPattern.test(text)) {
      nodesToProcess.push({ node, text, index: i });
      stringsToConvert.push(text);
    }
  }

  if (stringsToConvert.length === 0) {
    return file; 
  }

  // 6. Send to Gemini in batches
  // Reduced batch size to 5 to prevent RPC 500 errors and improve stability
  const BATCH_SIZE = 5; 
  const convertedStrings: string[] = [];
  
  onProgress('CONVERTING_AI', 0);

  for (let i = 0; i < stringsToConvert.length; i += BATCH_SIZE) {
    const batch = stringsToConvert.slice(i, i + BATCH_SIZE);
    
    // Update progress
    const batchProgress = Math.round((i / stringsToConvert.length) * 100);
    onProgress('CONVERTING_AI', batchProgress);

    // Simple retry mechanism with delay
    let attempts = 0;
    let batchResult: string[] = [];
    
    while (attempts < 2) {
        try {
            // Add a small delay between batches to avoid rate limiting/congestion
            if (i > 0) await new Promise(r => setTimeout(r, 500));
            
            batchResult = await convertLatexBatch(apiKey, batch);
            break; // Success
        } catch (err) {
            attempts++;
            // Check if it's an API Key error, throw immediately
            if (String(err).includes("API Key") || String(err).includes("403")) {
                throw err;
            }

            console.warn(`Batch detection failed, retrying (${attempts}/2)...`);
            // Wait 1s before retry
            await new Promise(r => setTimeout(r, 1000));
            
            if (attempts === 2) {
                // If fail twice, keep original
                console.error("Batch failed permanently, keeping originals.");
                batchResult = batch; 
            }
        }
    }
    
    convertedStrings.push(...batchResult);
  }

  // 7. Replace text in XML
  onProgress('REBUILDING_DOC', 100);
  
  for (let k = 0; k < nodesToProcess.length; k++) {
    const { node } = nodesToProcess[k];
    const newText = convertedStrings[k];
    
    if (newText && newText !== nodesToProcess[k].text) {
       node.textContent = newText;
    }
  }

  // 8. Serialize back to XML
  const newDocumentXml = serializer.serializeToString(doc);
  
  // 9. Update zip
  zip.file("word/document.xml", newDocumentXml);
  
  // 10. Generate new blob
  const outBlob = await zip.generateAsync({ 
    type: "blob",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" 
  });
  
  return outBlob;
};