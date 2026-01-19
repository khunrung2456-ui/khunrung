
import { GoogleGenAI } from "@google/genai";
import { VolunteerSummary, ParticipationStatus } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function analyzeVolunteerPerformance(summary: VolunteerSummary): Promise<string> {
  const { volunteer, attendanceRate, participationHistory } = summary;
  
  const historyString = participationHistory.map(p => {
    return `- วันที่: ${p.timestamp}, สถานะ: ${p.status}, หมายเหตุ: ${p.note || 'ไม่มี'}`;
  }).join('\n');

  const prompt = `
  คุณคือผู้เชี่ยวชาญด้านการจัดการอาสาสมัครสาธารณสุข (อสม.) 
  กรุณาสรุปและประเมินผลการปฏิบัติงานของอาสาสมัครคนนี้:
  
  ชื่อ: ${volunteer.name}
  หมู่บ้าน: ${volunteer.village}
  อัตราการเข้ากิจกรรม: ${attendanceRate}%
  
  ประวัติกิจกรรมที่ผ่านมา:
  ${historyString}
  
  กรุณาให้ข้อมูลดังนี้ในรูปแบบภาษาไทยที่เป็นกันเองและสร้างสรรค์:
  1. บทสรุปภาพรวมการปฏิบัติงาน
  2. จุดเด่นของการปฏิบัติงาน
  3. สิ่งที่ควรปรับปรุงหรือข้อเสนอแนะเพื่อพัฒนา
  4. คำกล่าวให้กำลังใจสั้นๆ
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.7,
        topP: 0.95,
      },
    });
    return response.text || "ไม่สามารถสรุปข้อมูลได้ในขณะนี้";
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return "เกิดข้อผิดพลาดในการวิเคราะห์ข้อมูลโดย AI";
  }
}
