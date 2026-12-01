export default function ClosetLoading() {
  return <div className="loading loading-cards" role="status" aria-label="Cargando armario">{Array.from({ length: 8 }, (_, index) => <div className="skeleton skeleton-card" key={index} />)}</div>;
}
