// Pide todas las páginas de un listado del backend (que devuelve de a 100 como mucho).
// `pedir(pagina)` devuelve la respuesta de una página, con su `paginacion`.
export async function pedirTodasLasPaginas(pedir) {
  const primera = await pedir(1);
  const restantes = await Promise.all(
    Array.from({ length: Math.max(primera.paginacion.totalPaginas - 1, 0) }, (_, i) => pedir(i + 2)),
  );
  return [primera, ...restantes];
}
