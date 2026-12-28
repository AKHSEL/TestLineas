/**
 * Tipo global generado por Next.js en .next/types/ durante el build.
 * Lo declaramos aquí para que `tsc --noEmit` funcione sin necesidad de correr `next build`.
 *
 * RouteContext<T> extrae los segmentos dinámicos [param] de la ruta T
 * y los expone como { params: Promise<{ param: string }> }.
 */

// Extrae el nombre de un segmento dinámico: "[id]" → "id"
type _ExtractSegment<S extends string> =
  S extends `[${infer Param}]` ? Param : never;

// Divide la ruta por "/" y extrae todos los segmentos dinámicos
type _ExtractParams<Path extends string> =
  Path extends `${infer _Head}/${infer Tail}`
    ? _ExtractSegment<_Head> | _ExtractParams<Tail>
    : _ExtractSegment<Path>;

// Convierte la unión de nombres en un objeto { name: string }
type _ParamsRecord<Path extends string> = {
  [K in _ExtractParams<Path>]: string;
};

// El tipo global que usan los route handlers
declare type RouteContext<Path extends string> = {
  params: Promise<_ParamsRecord<Path>>;
};
