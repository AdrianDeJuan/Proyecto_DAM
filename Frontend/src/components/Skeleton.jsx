export default function Skeleton({
  variant = 'line',
  count = 1,
  width = '100%',
  height
}) {
  const items = Array.from({ length: Math.max(1, count) }, (_, index) => index);

  return (
    <div
      className={`skeleton-group skeleton-group-${variant}`}
      aria-label="Cargando contenido"
      aria-busy="true">
      {items.map((item) => (
        <div

          className={`skeleton skeleton-${variant}`}
          key={item}
          style={{
            width,
            ...(height ? { height } : {})
          }}
        />
      ))}
    </div>
  );
}
