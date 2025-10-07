
import { GoogleGenAI, Type } from "@google/genai";
import type { Vulnerability } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function generateVulnerabilityReport(url: string, vulnerabilities: string[]): Promise<Vulnerability[]> {
  const prompt = `
    Act as a world-class AI web vulnerability scanner. 
    Generate a simulated security scan report for the target URL: "${url}".
    The scan must check for the following vulnerabilities: ${vulnerabilities.join(', ')}.
    Create a realistic report with a plausible number of findings (between 3 and 7). 
    For each finding, create a realistic affected URL based on the target URL.
    Ensure the severity levels are varied.
  `;

  const responseSchema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: "The name of the vulnerability (e.g., 'SQL Injection')." },
        severity: { type: Type.STRING, description: "Severity level: 'Critical', 'High', 'Medium', or 'Low'." },
        url: { type: Type.STRING, description: "The full, plausible URL where the vulnerability was found, based on the target." },
        parameter: { type: Type.STRING, description: "The affected URL parameter, if applicable (e.g. 'id', 'q', 'redirect_to')." },
        description: { type: Type.STRING, description: "A brief, one-sentence description of the vulnerability and its potential impact." },
        poc: { type: Type.STRING, description: "A short, simple proof-of-concept payload that demonstrates the vulnerability." },
        remediation: { type: Type.STRING, description: "A concise, actionable recommendation for fixing the vulnerability." },
      },
      required: ["name", "severity", "url", "parameter", "description", "poc", "remediation"],
    },
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    // The response text should be a valid JSON string conforming to the schema.
    const reportJson = JSON.parse(response.text);
    return reportJson as Vulnerability[];
  } catch (error) {
    console.error("Error generating vulnerability report:", error);
    throw new Error("Failed to generate report from AI. Please check the console for details.");
  }
}
