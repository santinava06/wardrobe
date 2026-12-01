export default function DiscoverLoading() {
  return <div className="loading loading-discover" role="status" aria-label="Cargando sugerencias"><div className="skeleton skeleton-weather" />{Array.from({ length: 2 }, (_, index) => <div className="skeleton skeleton-recommendation" key={index} />)}</div>;
}
