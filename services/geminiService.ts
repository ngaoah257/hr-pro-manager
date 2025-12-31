
import { GoogleGenAI } from "@google/genai";
import { Employee } from "../types";

export const analyzeHRData = async (employees: Employee[]) => {
  if (employees.length === 0) return "Chưa có dữ liệu để phân tích.";

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = `Phân tích danh sách nhân sự sau và đưa ra bản tóm tắt ngắn gọn về cơ cấu trình độ, giới tính và khoa phòng (Dưới 150 từ):
    ${JSON.stringify(employees.map(e => ({
      name: e.fullName,
      dept: e.department,
      pos: e.position,
      qual: e.qualification,
      gender: e.gender
    })))}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Không thể thực hiện phân tích dữ liệu bằng AI lúc này.";
  }
};
