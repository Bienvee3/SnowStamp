import {
  DomainError,
  InvalidEmailError,
  InvalidLoginCodeError,
  LoginCodeRejectedError,
  LoginRateLimitedError,
  ProviderFailureError,
} from "@snowstamp/domain";

/** The one place that turns an error into words for the screen. Never blames the user; always says what to try. */
export function errorMessage(error: unknown): string {
  if (error instanceof InvalidEmailError) {
    return "Ese correo no parece completo. Revísalo, por ejemplo nombre@correo.com.";
  }
  if (error instanceof InvalidLoginCodeError) {
    return "El código son los 6 números del correo. Revísalo y vuelve a probar.";
  }
  if (error instanceof LoginCodeRejectedError) {
    return "Ese código no vale o ha caducado. Pide uno nuevo y usa el último que te llegue.";
  }
  if (error instanceof LoginRateLimitedError) {
    return "Has pedido varios códigos seguidos. Espera un minuto y vuelve a probar.";
  }
  if (error instanceof ProviderFailureError) {
    return "No hemos podido conectar. Comprueba tu conexión e inténtalo de nuevo.";
  }
  if (error instanceof DomainError) {
    return "Esta página no existe. Vuelve atrás y elige otra opción.";
  }
  return "Algo ha fallado por nuestra parte. Inténtalo de nuevo en unos minutos.";
}
