// Tipos compartidos del motor de automatizacion.
// Shared types for the automation engine.

export type TaskStatus = "pendiente" | "completada" | "omitida" | "requiere_usuario";

export interface Task {
  id: string;
  titulo: string;
  plataforma?: string;
  estado: TaskStatus;
  descripcion?: string;
}

export interface ProgressEvent {
  type:
    | "inicio"
    | "plataforma"
    | "paso"
    | "tarea"
    | "temporizador"
    | "redireccion"
    | "final"
    | "error"
    | "info"
    | "pendiente_usuario";
  mensaje: string;
  datos?: any;
  timestamp: number;
}

export interface RunResult {
  exito: boolean;
  plataforma: string;
  urlFinal?: string;
  tareasCompletadas: Task[];
  tareasPendientes: Task[];
  pasos: number;
  error?: string;
  historial: { url: string; status: number }[];
}

export interface RunContext {
  urlInicial: string;
  urlActual: string;
  plataforma: string;
  tareas: Task[];
  historial: { url: string; status: number }[];
  pasos: number;
  redirectCount: number;
  startedAt: number;
  aborted: boolean;
  emit: (e: ProgressEvent) => void;
  checkLimits: () => void;
  navigate: (url: string) => Promise<{ url: string; status: number; html: string }>;
  abort: (reason: string) => void;
}

export interface PlatformAdapter {
  name: string;
  detect(url: string): boolean;
  run(ctx: RunContext): Promise<void>;
}
