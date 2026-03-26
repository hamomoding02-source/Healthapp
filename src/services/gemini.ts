import { GoogleGenAI, Modality, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const analyzeMalnutrition = async (base64Image: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          {
            text: "Analyze this photo of a child for signs of malnutrition (stunting, wasting, underweight, or specific nutrient deficiencies like kwashiorkor or marasmus). Provide: 1. Observed signs. 2. Potential diagnosis (disclaimer: for informational purposes). 3. Immediate medical advice. 4. Dietary recommendations. Format as Markdown.",
          },
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image,
            },
          },
        ],
      },
    ],
  });
  return response.text;
};

export const diagnoseSymptoms = async (symptoms: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `The following symptoms were recorded by a Community Health Volunteer: "${symptoms}". Provide a potential diagnosis, advice on how to handle these symptoms to reduce mortality risk, and immediate next steps. Format as Markdown.`,
  });
  return response.text;
};

export const findHealthCenters = async (lat: number, lng: number) => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: "Find the nearest health centers, clinics, or hospitals to my current location. For each facility, please provide its name, operating hours, contact information (phone number), and a brief list of services offered (e.g., emergency care, maternity, vaccinations, pediatrics). Format the response as a clear, scannable list with bold headings for each facility.",
    config: {
      tools: [{ googleMaps: {} }],
      toolConfig: {
        retrievalConfig: {
          latLng: {
            latitude: lat,
            longitude: lng,
          },
        },
      },
    },
  });
  
  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const mapLinks = groundingChunks
    .filter((chunk: any) => chunk.maps?.uri)
    .map((chunk: any) => ({
      title: chunk.maps.title,
      uri: chunk.maps.uri,
    }));

  return {
    text: response.text,
    links: mapLinks,
  };
};

export const getOutbreakAlerts = async () => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: "Search for real-time disease outbreak alerts and health emergencies from news outlets globally and locally. Provide a summary of active outbreaks and advice for health officials. Format as Markdown.",
    config: {
      tools: [{ googleSearch: {} }],
    },
  });
  
  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const sources = groundingChunks
    .filter((chunk: any) => chunk.web?.uri)
    .map((chunk: any) => ({
      title: chunk.web.title,
      uri: chunk.web.uri,
    }));

  return {
    text: response.text,
    sources: sources,
  };
};
