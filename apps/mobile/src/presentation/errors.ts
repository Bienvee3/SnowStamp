import { DomainError, ProviderFailureError } from "@snowstamp/domain";

/** The one place that turns an error into words for the screen. Never blames the user; always says what to try. */
export function errorMessage(error: unknown): string {
  if (error instanceof ProviderFailureError) {
    return "No hemos podido cargar las estaciones. Comprueba tu conexión e inténtalo de nuevo.";
  }
  if (error instanceof DomainError) {
    return "Esta página no existe. Vuelve atrás y elige otra opción.";
  }
  return "Algo ha fallado por nuestra parte. Inténtalo de nuevo en unos minutos.";
}
