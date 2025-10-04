import { create } from "zustand";
export type CameraMode = "orbit" | "first" | "third";
export type TimeMode = "morning" | "golden" | "night";
export type Quality = "low" | "medium" | "ultra";
type State = {
  ready: boolean;
  error: string;
  entered: boolean;
  mode: CameraMode;
  time: TimeMode;
  quality: Quality;
  panel: "settings" | "help" | null;
  locked: boolean;
  hud: boolean;
  prompt: string;
  location: string;
  seated: boolean;
  fps: number;
  calls: number;
  triangles: number;
  frameMs: number;
  heading: number;
  dpr: number;
  set: (state: Partial<Omit<State, "set">>) => void;
};
export const useExperience = create<State>((set) => ({
  ready: false,
  error: "",
  entered: false,
  mode: "orbit",
  time: "morning",
  quality: "medium",
  panel: null,
  locked: false,
  hud: true,
  prompt: "",
  location: "The island",
  seated: false,
  fps: 0,
  calls: 0,
  triangles: 0,
  frameMs: 0,
  heading: 0,
  dpr: 1,
  set,
}));
