export type Category = "strength" | "cardio" | "mobility" | "core";
export type Equipment = "none" | "dumbbell" | "band" | "kettlebell";
export type Level = "beginner" | "intermediate";
export type Mode = "reps" | "time";

export interface Exercise {
  id: string;
  name: string;
  nameEn: string;
  muscle: string;
  category: Category;
  equipment: Equipment;
  level: Level;
  mode: Mode;
  defaultSets: number;
  /** reps for "reps" mode, seconds for "time" mode */
  defaultReps: number;
  defaultRest: number;
  /** seconds per rep (reps mode) */
  secPerRep: number;
  /** eccentric-pause-concentric seconds, e.g. [2,1,2] */
  tempo: [number, number, number];
  cue: string;
  /** easier alternatives, used by Swap Exercise */
  alternatives: string[];
}

export const CATEGORY_LABEL: Record<Category, string> = {
  strength: "เวท/แรงต้าน",
  cardio: "คาร์ดิโอ",
  mobility: "ยืดเหยียด",
  core: "แกนกลาง",
};

export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  none: "ไม่ใช้อุปกรณ์",
  dumbbell: "ดัมเบล",
  band: "ยางยืด",
  kettlebell: "เคตเทิลเบล",
};

export const LEVEL_LABEL: Record<Level, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
};

const ex = (e: Exercise) => e;

export const EXERCISES: Exercise[] = [
  ex({ id: "bw-squat", name: "สควอท", nameEn: "Bodyweight Squat", muscle: "ขา · ก้น", category: "strength", equipment: "none", level: "beginner", mode: "reps", defaultSets: 3, defaultReps: 12, defaultRest: 45, secPerRep: 4, tempo: [2, 1, 1], cue: "หลังตรง ดันสะโพกไปด้านหลังเหมือนนั่งเก้าอี้", alternatives: ["box-squat", "wall-sit"] }),
  ex({ id: "box-squat", name: "สควอทนั่งเก้าอี้", nameEn: "Box Squat", muscle: "ขา · ก้น", category: "strength", equipment: "none", level: "beginner", mode: "reps", defaultSets: 3, defaultReps: 10, defaultRest: 45, secPerRep: 4, tempo: [2, 1, 1], cue: "แตะก้นที่เก้าอี้เบาๆ แล้วลุกขึ้น", alternatives: ["wall-sit"] }),
  ex({ id: "wall-sit", name: "นั่งพิงผนัง", nameEn: "Wall Sit", muscle: "ต้นขาหน้า", category: "strength", equipment: "none", level: "beginner", mode: "time", defaultSets: 3, defaultReps: 30, defaultRest: 45, secPerRep: 1, tempo: [0, 0, 0], cue: "เข่าทำมุม 90 องศา หลังแนบผนัง", alternatives: [] }),
  ex({ id: "goblet-squat", name: "โกเบล็ตสควอท", nameEn: "Goblet Squat", muscle: "ขา · ก้น", category: "strength", equipment: "dumbbell", level: "beginner", mode: "reps", defaultSets: 3, defaultReps: 10, defaultRest: 60, secPerRep: 4, tempo: [3, 1, 1], cue: "ถือดัมเบลชิดอก ศอกชี้ลง", alternatives: ["bw-squat", "box-squat"] }),
  ex({ id: "push-up", name: "วิดพื้น", nameEn: "Push-up", muscle: "อก · แขนหลัง", category: "strength", equipment: "none", level: "intermediate", mode: "reps", defaultSets: 3, defaultReps: 10, defaultRest: 60, secPerRep: 3, tempo: [2, 0, 1], cue: "ลำตัวตรงเป็นแผ่นไม้ ศอกทำมุม 45 องศา", alternatives: ["knee-push-up", "incline-push-up"] }),
  ex({ id: "knee-push-up", name: "วิดพื้นคุกเข่า", nameEn: "Knee Push-up", muscle: "อก · แขนหลัง", category: "strength", equipment: "none", level: "beginner", mode: "reps", defaultSets: 3, defaultReps: 10, defaultRest: 45, secPerRep: 3, tempo: [2, 0, 1], cue: "วางเข่าบนพื้น ลำตัวตรงจากเข่าถึงศีรษะ", alternatives: ["incline-push-up"] }),
  ex({ id: "incline-push-up", name: "วิดพื้นมือวางโต๊ะ", nameEn: "Incline Push-up", muscle: "อก · ไหล่", category: "strength", equipment: "none", level: "beginner", mode: "reps", defaultSets: 3, defaultReps: 12, defaultRest: 45, secPerRep: 3, tempo: [2, 0, 1], cue: "ยิ่งมือสูง ยิ่งง่าย", alternatives: [] }),
  ex({ id: "db-row", name: "ดัมเบลโรว์", nameEn: "Dumbbell Row", muscle: "หลัง · แขนหน้า", category: "strength", equipment: "dumbbell", level: "beginner", mode: "reps", defaultSets: 3, defaultReps: 10, defaultRest: 60, secPerRep: 3, tempo: [1, 1, 2], cue: "ดึงศอกเข้าหาสะโพก บีบสะบัก", alternatives: ["band-row"] }),
  ex({ id: "band-row", name: "ยางยืดดึงหลัง", nameEn: "Band Row", muscle: "หลัง", category: "strength", equipment: "band", level: "beginner", mode: "reps", defaultSets: 3, defaultReps: 12, defaultRest: 45, secPerRep: 3, tempo: [1, 1, 2], cue: "อกเปิด ดึงยางเข้าหาลำตัว", alternatives: ["band-pull-apart"] }),
  ex({ id: "band-pull-apart", name: "ยางยืดกางแขน", nameEn: "Band Pull-apart", muscle: "หลังส่วนบน · ไหล่", category: "strength", equipment: "band", level: "beginner", mode: "reps", defaultSets: 3, defaultReps: 15, defaultRest: 30, secPerRep: 2, tempo: [1, 0, 1], cue: "แขนตรง กางยางออกจนแตะอก", alternatives: [] }),
  ex({ id: "db-press", name: "ดัมเบลดันไหล่", nameEn: "Shoulder Press", muscle: "ไหล่", category: "strength", equipment: "dumbbell", level: "beginner", mode: "reps", defaultSets: 3, defaultReps: 10, defaultRest: 60, secPerRep: 3, tempo: [2, 0, 1], cue: "เกร็งท้อง อย่าแอ่นหลัง", alternatives: ["band-pull-apart"] }),
  ex({ id: "lunge", name: "ลันจ์", nameEn: "Reverse Lunge", muscle: "ขา · ก้น", category: "strength", equipment: "none", level: "beginner", mode: "reps", defaultSets: 3, defaultReps: 10, defaultRest: 45, secPerRep: 4, tempo: [2, 0, 1], cue: "ก้าวถอยหลัง เข่าหลังเกือบแตะพื้น", alternatives: ["box-squat", "glute-bridge"] }),
  ex({ id: "glute-bridge", name: "ยกสะโพก", nameEn: "Glute Bridge", muscle: "ก้น · หลังขา", category: "strength", equipment: "none", level: "beginner", mode: "reps", defaultSets: 3, defaultReps: 15, defaultRest: 30, secPerRep: 3, tempo: [1, 1, 1], cue: "บีบก้นค้างไว้ด้านบน 1 วินาที", alternatives: [] }),
  ex({ id: "db-rdl", name: "โรมาเนียนเดดลิฟต์", nameEn: "Romanian Deadlift", muscle: "หลังขา · ก้น", category: "strength", equipment: "dumbbell", level: "intermediate", mode: "reps", defaultSets: 3, defaultReps: 10, defaultRest: 75, secPerRep: 4, tempo: [3, 0, 1], cue: "พับสะโพก หลังตรง ดัมเบลชิดขา", alternatives: ["glute-bridge"] }),
  ex({ id: "kb-swing", name: "เคตเทิลเบลสวิง", nameEn: "Kettlebell Swing", muscle: "สะโพก · ทั้งตัว", category: "strength", equipment: "kettlebell", level: "intermediate", mode: "reps", defaultSets: 3, defaultReps: 15, defaultRest: 60, secPerRep: 2, tempo: [1, 0, 1], cue: "ส่งแรงจากสะโพก ไม่ใช่แขน", alternatives: ["glute-bridge", "db-rdl"] }),
  ex({ id: "jumping-jack", name: "กระโดดตบ", nameEn: "Jumping Jack", muscle: "ทั้งตัว", category: "cardio", equipment: "none", level: "beginner", mode: "time", defaultSets: 3, defaultReps: 40, defaultRest: 20, secPerRep: 1, tempo: [0, 0, 0], cue: "ลงน้ำหนักที่ปลายเท้าเบาๆ", alternatives: ["step-jack"] }),
  ex({ id: "step-jack", name: "ก้าวตบ (ไม่กระโดด)", nameEn: "Step Jack", muscle: "ทั้งตัว", category: "cardio", equipment: "none", level: "beginner", mode: "time", defaultSets: 3, defaultReps: 40, defaultRest: 20, secPerRep: 1, tempo: [0, 0, 0], cue: "ก้าวเท้าออกข้างสลับกัน แขนตบเหนือหัว", alternatives: ["march"] }),
  ex({ id: "high-knees", name: "ยกเข่าสูง", nameEn: "High Knees", muscle: "ขา · หัวใจ", category: "cardio", equipment: "none", level: "beginner", mode: "time", defaultSets: 3, defaultReps: 30, defaultRest: 30, secPerRep: 1, tempo: [0, 0, 0], cue: "ยกเข่าถึงระดับสะโพก", alternatives: ["march"] }),
  ex({ id: "march", name: "ย่ำเท้าอยู่กับที่", nameEn: "March in Place", muscle: "ขา · หัวใจ", category: "cardio", equipment: "none", level: "beginner", mode: "time", defaultSets: 3, defaultReps: 45, defaultRest: 15, secPerRep: 1, tempo: [0, 0, 0], cue: "แกว่งแขนตามจังหวะ", alternatives: [] }),
  ex({ id: "burpee", name: "เบอร์พี", nameEn: "Burpee", muscle: "ทั้งตัว", category: "cardio", equipment: "none", level: "intermediate", mode: "reps", defaultSets: 3, defaultReps: 8, defaultRest: 60, secPerRep: 4, tempo: [1, 0, 1], cue: "ลงพื้น ดันตัว กระโดดขึ้น", alternatives: ["squat-thrust", "step-jack"] }),
  ex({ id: "squat-thrust", name: "สควอทถีบขา", nameEn: "Squat Thrust", muscle: "ทั้งตัว", category: "cardio", equipment: "none", level: "beginner", mode: "reps", defaultSets: 3, defaultReps: 8, defaultRest: 45, secPerRep: 4, tempo: [1, 0, 1], cue: "ก้าวขาออกทีละข้างได้", alternatives: ["step-jack"] }),
  ex({ id: "mountain-climber", name: "ปีนเขา", nameEn: "Mountain Climber", muscle: "แกนกลาง · หัวใจ", category: "cardio", equipment: "none", level: "intermediate", mode: "time", defaultSets: 3, defaultReps: 30, defaultRest: 30, secPerRep: 1, tempo: [0, 0, 0], cue: "สะโพกต่ำ ดึงเข่าเข้าหาอกสลับกัน", alternatives: ["slow-climber"] }),
  ex({ id: "slow-climber", name: "ปีนเขาแบบช้า", nameEn: "Slow Mountain Climber", muscle: "แกนกลาง", category: "cardio", equipment: "none", level: "beginner", mode: "time", defaultSets: 3, defaultReps: 30, defaultRest: 30, secPerRep: 1, tempo: [0, 0, 0], cue: "ก้าวเข่าทีละข้างอย่างควบคุม", alternatives: [] }),
  ex({ id: "plank", name: "แพลงก์", nameEn: "Plank", muscle: "แกนกลาง", category: "core", equipment: "none", level: "beginner", mode: "time", defaultSets: 3, defaultReps: 30, defaultRest: 30, secPerRep: 1, tempo: [0, 0, 0], cue: "เกร็งท้อง ก้น และไม่ให้สะโพกตก", alternatives: ["knee-plank"] }),
  ex({ id: "knee-plank", name: "แพลงก์คุกเข่า", nameEn: "Knee Plank", muscle: "แกนกลาง", category: "core", equipment: "none", level: "beginner", mode: "time", defaultSets: 3, defaultReps: 25, defaultRest: 30, secPerRep: 1, tempo: [0, 0, 0], cue: "วางเข่าบนพื้น ลำตัวตรง", alternatives: ["dead-bug"] }),
  ex({ id: "dead-bug", name: "เดดบัก", nameEn: "Dead Bug", muscle: "แกนกลาง", category: "core", equipment: "none", level: "beginner", mode: "reps", defaultSets: 3, defaultReps: 10, defaultRest: 30, secPerRep: 3, tempo: [2, 0, 1], cue: "หลังล่างแนบพื้นตลอด", alternatives: [] }),
  ex({ id: "bicycle-crunch", name: "ปั่นจักรยานอากาศ", nameEn: "Bicycle Crunch", muscle: "หน้าท้อง · ข้างลำตัว", category: "core", equipment: "none", level: "intermediate", mode: "reps", defaultSets: 3, defaultReps: 16, defaultRest: 30, secPerRep: 2, tempo: [1, 0, 1], cue: "ศอกแตะเข่าฝั่งตรงข้าม", alternatives: ["dead-bug"] }),
  ex({ id: "cat-cow", name: "แคท-คาว", nameEn: "Cat-Cow", muscle: "กระดูกสันหลัง", category: "mobility", equipment: "none", level: "beginner", mode: "time", defaultSets: 1, defaultReps: 45, defaultRest: 10, secPerRep: 1, tempo: [0, 0, 0], cue: "หายใจเข้าแอ่น หายใจออกโก่ง", alternatives: [] }),
  ex({ id: "worlds-greatest", name: "เวิลด์เกรตเทสต์สเตรช", nameEn: "World's Greatest Stretch", muscle: "สะโพก · อก", category: "mobility", equipment: "none", level: "beginner", mode: "time", defaultSets: 1, defaultReps: 60, defaultRest: 10, secPerRep: 1, tempo: [0, 0, 0], cue: "ก้าวลันจ์ หมุนลำตัวเปิดแขนขึ้น", alternatives: ["hip-flexor"] }),
  ex({ id: "hip-flexor", name: "ยืดสะโพกด้านหน้า", nameEn: "Hip Flexor Stretch", muscle: "สะโพก", category: "mobility", equipment: "none", level: "beginner", mode: "time", defaultSets: 1, defaultReps: 60, defaultRest: 10, secPerRep: 1, tempo: [0, 0, 0], cue: "คุกเข่าข้างหนึ่ง ดันสะโพกไปข้างหน้า", alternatives: ["childs-pose"] }),
  ex({ id: "childs-pose", name: "ท่าเด็กหมอบ", nameEn: "Child's Pose", muscle: "หลัง · สะโพก", category: "mobility", equipment: "none", level: "beginner", mode: "time", defaultSets: 1, defaultReps: 60, defaultRest: 0, secPerRep: 1, tempo: [0, 0, 0], cue: "หายใจลึกๆ ปล่อยตัวสบาย", alternatives: [] }),
];

const BY_ID = new Map(EXERCISES.map((e) => [e.id, e]));

export function getExercise(id: string): Exercise {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Unknown exercise: ${id}`);
  return found;
}

export function findExercise(id: string): Exercise | undefined {
  return BY_ID.get(id);
}
