// Lector de Server-Sent Events sobre fetch. No se usa EventSource (la API nativa de SSE) porque
// solo hace GET y aca hay que mandar el mensaje en el body de un POST.
//
// Formato que llega del backend (cada evento termina en una linea en blanco):
//   event: token
//   data: {"type":"token","text":"Hola"}
export interface SSEEvent {
  event: string;
  data: unknown;
}

export async function readSSE(
  response: Response,
  onEvent: (event: SSEEvent) => void,
): Promise<void> {
  if (!response.body) throw new Error("La respuesta no tiene contenido");

  // TextDecoderStream: un caracter UTF-8 partido entre dos pedazos (ej. la "ñ") no se rompe.
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) return;

    // Un pedazo de la red no es un evento: puede traer medio evento o varios juntos.
    // Se procesa solo lo que ya tiene su "\n\n" de cierre; el resto queda para la proxima vuelta.
    buffer += value;
    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";

    for (const part of parts) {
      let event = "message";
      let data = "";
      for (const line of part.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data += line.slice(5).trim();
      }
      if (data) onEvent({ event, data: JSON.parse(data) });
    }
  }
}
