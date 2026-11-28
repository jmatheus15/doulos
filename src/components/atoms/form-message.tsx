/** Retorno de um envio: o erro que a API explicou ou a confirmação de sucesso. */
export function FormMessage({ error, success }: { error?: Error | null; success?: string | null }) {
  if (error) {
    return (
      <p role="alert" className="text-sm font-medium text-destructive">
        {error.message}
      </p>
    );
  }
  if (!success) return null;
  return (
    <p role="status" className="text-sm font-medium text-leaf">
      {success}
    </p>
  );
}
