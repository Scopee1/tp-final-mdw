import { z } from "zod";

// Mensajes por defecto de Zod en español (los propios de cada schema siguen teniendo prioridad).
z.config(z.locales.es());
